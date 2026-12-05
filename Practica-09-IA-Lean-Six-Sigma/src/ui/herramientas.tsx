import type { ComponentChildren } from 'preact';
import type { Herramienta } from '../dominio/catalogo';
import type { Corte, Resultado, Semaforo } from '../dominio/motor';
import type { ResultadoTC } from '../infra/red';
import { ishikawaSVG, ESTADOS_CAUSA } from './ishikawa';
import { COL, FormulasPlegadas, Grafico, Kpi, Plegable, Sem, Tabla, Tex, fmt, pct } from './componentes';

interface Partes { kpis?: ComponentChildren; visual?: ComponentChildren }

/** Una herramienta = una pantalla: veredicto (semáforo) → cifras clave → gráfico → detalle plegado. */
export function VistaHerramienta({ h, r, corte, tc, pie, ia }: { h: Herramienta; r: Resultado | undefined; corte: Corte; tc: ResultadoTC | null; pie: ComponentChildren; ia?: ComponentChildren }) {
  const s: Semaforo = r?.semaforo ?? 'sin_datos'; const p = r?.datos ? partes(h.id, r.datos, corte, tc) : {};
  return <article class="herr">
    <header class="herr-cab"><div><h2>{h.nombre}</h2><p class="sub">{h.pregunta}</p></div></header>
    <section class={`veredicto v-${s}`}>
      <div class="v-sem"><Sem s={s} txt={r?.veredicto ?? 'Sin datos'} /></div>
      <div class="v-txt"><p class="v-res">{r?.resumen ?? 'Sin resultado.'}</p>{r?.decision[0] && <p class="v-dec"><b>Qué hacer:</b> {r.decision[0]}</p>}
        {r && r.decision.length > 1 && <details class="mas"><summary>Ver {r.decision.length - 1} recomendación(es) más</summary><ul>{r.decision.slice(1).map(d => <li>{d}</li>)}</ul></details>}</div>
    </section>
    {p.kpis && <div class="kpis">{p.kpis}</div>}
    {p.visual}
    <div class="pliegues">
      <FormulasPlegadas h={h} />
      <Plegable titulo="Datos que usa esta herramienta"><p>Hojas del Excel 05: <b>{h.hojas.join(', ')}</b>.</p><p class="tenue">{h.condiciones}</p><p class="tenue">Salida: {h.salida}</p></Plegable>
    </div>
    {ia}
    <footer class="herr-pie">{pie}</footer>
  </article>;
}

const ejeX = (t: string) => ({ title: { display: true, text: t } });
function partes(id: string, d: any, corte: Corte, tc: ResultadoTC | null): Partes {
  const P = corte.proyecto; const u = String(P.y_unidad ?? ''); const mon = String(P.moneda ?? 'PEN'); const esP = P.y_tipo === 'proporcion';
  switch (id) {
    case 'D1': return {
      kpis: <><Kpi titulo="Línea base" simbolo="Y_0" valor={`${fmt(d.Y0)} ${u}`} sub={`Medido · ${P.naturaleza_datos}`} />
        <Kpi titulo="Meta" simbolo="Y^{*}" valor={`${fmt(d.meta)} ${u}`} sub={`Brecha ${d.brecha >= 0 ? '+' : ''}${fmt(d.brecha)} ${esP ? 'pp' : u}`} />
        <Kpi titulo="Beneficio anual" simbolo="B" valor={`${mon} ${fmt(d.B, 0)}`} sub={`Inversión ${mon} ${fmt(d.I0, 0)}`} />
        <Kpi titulo="Recuperación" simbolo="PB" valor={`${fmt(d.PB, 1)} meses`} sub="Inversión ÷ beneficio mensual" /></>,
      visual: <section class="bloque"><h3>Acta del proyecto</h3><dl class="ficha">{[['Problema', P.problema], ['Objetivo', P.objetivo], ['Alcance', `${P.alcance_inicio ?? '—'} → ${P.alcance_fin ?? '—'}`], ['Indicador Y', `${P.y_nombre} (${u})`]].map(([k, v]) => <><dt>{k}</dt><dd>{v ?? '—'}</dd></>)}</dl>
        <details class="mas"><summary>Ver equipo y responsables</summary><dl class="ficha">{[['Organización', P.organizacion], ['Responsable', P.responsable], ['Patrocinador', P.patrocinador], ['Equipo', P.equipo], ['Fuente de datos', P.fuente_datos], ['Completitud del acta', `${fmt(d.comp, 0)} % (${d.llenos} de ${d.campos.length} campos)`]].map(([k, v]) => <><dt>{k}</dt><dd>{v ?? '—'}</dd></>)}</dl></details></section> };
    case 'D2': { const cols = ['Proveedor', 'Entrada', 'Proceso', 'Salida', 'Cliente']; const L = ['S', 'I', 'P', 'O', 'C'];
      return { visual: <section class="bloque"><div class="sipoc">{cols.map((c, i) => <div class={`sipoc-col ${c === 'Proceso' ? 'central' : ''}`}><div class="sipoc-h"><b>{L[i]}</b>{c}</div>{d[c].map((x: string, k: number) => <div class="sipoc-i">{c === 'Proceso' && <span class="n">{k + 1}</span>}{x}</div>)}</div>)}</div></section> }; }
    case 'D3': return { visual: <section class="bloque"><h3>De la voz del cliente a lo que se mide</h3>
      <div class="ctq">{d.filas.map((f: any) => <div class="ctq-fila"><div class="ctq-voz">“{f.voz_cliente}”</div><div class="flecha">→</div><div class="ctq-c"><b>{f.ctq}</b><span class="tenue">{f.especificacion} · {f.unidad}</span></div><div><span class="kano">{f.kano ?? '—'}</span></div></div>)}</div>
      <details class="mas"><summary>Ver necesidad e indicador de cada CTQ</summary><Tabla filas={d.filas} cols={[{ titulo: 'Necesidad', valor: (f: any) => f.necesidad }, { titulo: 'CTQ', valor: (f: any) => f.ctq }, { titulo: 'Cómo se mide', valor: (f: any) => f.indicador }]} /></details></section> };
    case 'M1': return cartaPartes(d, u);
    case 'M2': if (d.dpmo !== undefined) { const ok = P.sentido !== 'menor_es_mejor' ? d.yPct >= Number(P.meta) : d.yPct <= Number(P.meta);
      return { kpis: <><Kpi titulo="Línea base" simbolo="Y_0" valor={`${fmt(d.yPct)} %`} sub={`Meta ${P.meta} %`} s={ok ? 'bien' : 'critico'} />
        <Kpi titulo="Defectos por millón" simbolo="DPMO" valor={fmt(d.dpmo, 0)} sub={`${fmt(d.defectos, 0)} de ${fmt(d.N, 0)} unidades`} />
        <Kpi titulo="Nivel sigma" simbolo="Z_{CP}" valor={d.zCorto === null ? 'n. f.' : `${fmt(d.zCorto)} σ`} sub="Corto plazo (+1.5σ)" s={d.zCorto === null ? undefined : d.zCorto >= 3 ? 'bien' : d.zCorto >= 2 ? 'atencion' : 'critico'} />
        <Kpi titulo="Rendimiento" simbolo="Y_{rend}" valor={pct(d.rendimiento, 1)} sub="Oportunidades sin defecto" /></>,
        visual: <Grafico alto={110} nota={`Defecto = ${P.caso_es === 'conforme' ? 'unidad sin' : 'unidad con'} «${P.caracteristica}».`} config={{ type: 'bar', data: { labels: [String(P.y_nombre)], datasets: [{ label: 'Línea base', data: [d.yPct], backgroundColor: ok ? COL.bien : COL.critico }, { label: 'Meta', data: [Number(P.meta)], backgroundColor: COL.guia }] }, options: { indexAxis: 'y', scales: { x: { min: 0, max: 100, ...ejeX('%') }, y: { display: false } } } }} /> }; }
      else return { kpis: <><Kpi titulo="Media" simbolo="\mu" valor={`${fmt(d.mu)} ${u}`} sub={`σ dentro ${fmt(d.sigmaDentro)}`} />
        <Kpi titulo="Capacidad real" simbolo="C_{pk}" valor={fmt(d.cpk)} sub={`Lado limitante: ${d.ladoLimitante}`} s={(d.cpk ?? 0) >= 1.33 ? 'bien' : (d.cpk ?? 0) >= 1 ? 'atencion' : 'critico'} />
        <Kpi titulo="Capacidad potencial" simbolo="C_p" valor={fmt(d.cp)} /><Kpi titulo="Fuera de especificación" simbolo="PPM" valor={fmt(d.ppmFuera, 0)} sub="Partes por millón" /></>,
        visual: d.nota.length ? <p class="tenue">{d.nota.join(' ')}</p> : undefined };
    case 'M3': if (!(Array.isArray(d) && d[0]?.p !== undefined)) return { visual: <Tabla filas={d} cols={[{ titulo: 'Estrato', valor: (f: any) => f.estrato }, { titulo: 'n', num: true, valor: (f: any) => f.n }, { titulo: 'Media', num: true, valor: (f: any) => fmt(f.media) }, { titulo: 'Desviación', num: true, valor: (f: any) => fmt(f.desv) }]} /> };
      return { visual: <Grafico alto={Math.max(160, d.length * 46)} nota={`Meta: ${P.meta} %.`} config={{ type: 'bar', data: { labels: d.map((e: any) => e.estrato), datasets: [{ label: 'Proporción del estrato (%)', data: d.map((e: any) => e.p * 100), backgroundColor: COL.serie, borderRadius: 4 }] },
        options: { indexAxis: 'y', scales: { x: { min: 0, suggestedMax: Number(P.meta), ...ejeX(`${P.y_nombre} (%)`) } } } }}
        tabla={<Tabla filas={d} cols={[{ titulo: 'Estrato', valor: (f: any) => f.estrato }, { titulo: 'Unidades', simbolo: 'N_e', significado: 'Unidades observadas en el estrato.', num: true, valor: (f: any) => fmt(f.N, 0) }, { titulo: 'Proporción', simbolo: 'p_e', significado: 'Casos del estrato entre sus unidades.', unidad: '%', num: true, valor: (f: any) => pct(f.p) }, { titulo: 'Peso', simbolo: 'w_e', significado: 'Participación del estrato en el total.', unidad: '%', num: true, valor: (f: any) => pct(f.participacion, 1) }]} />} /> };
    case 'A1': return { visual: <Ishikawa d={d} /> };
    case 'A2': { const v = d.filas.filter((x: any) => x.vital);
      return { kpis: <><Kpi titulo="Causas vitales" valor={`${v.length} de ${d.filas.length}`} sub={`Explican el ${fmt(v[v.length - 1].acum, 1)} %`} /><Kpi titulo="Causa principal" valor={`${fmt(d.filas[0].pct, 1)} %`} sub={d.filas[0].causa} /></>,
        visual: <Grafico alto={300} nota="Barras azul intenso = causas vitales; azul claro = resto." config={{ type: 'bar', data: { labels: d.filas.map((x: any) => corto(x.causa, 26)), datasets: [
          { label: 'Frecuencia', data: d.filas.map((x: any) => x.frecuencia), backgroundColor: d.filas.map((x: any) => x.vital ? COL.serie : COL.serieSuave), borderColor: COL.serie, yAxisID: 'y' },
          { label: '% acumulado', data: d.filas.map((x: any) => x.acum), type: 'line', borderColor: COL.central, backgroundColor: COL.central, borderWidth: 2.5, pointRadius: 4, yAxisID: 'y2' } as any,
          { label: 'Criterio 80 %', data: d.filas.map(() => 80), type: 'line', borderColor: COL.limite, borderDash: [5, 4], pointRadius: 0, yAxisID: 'y2' } as any] },
          options: { scales: { y: ejeX('Frecuencia (casos)'), y2: { position: 'right', min: 0, max: 100, ...ejeX('% acumulado'), grid: { drawOnChartArea: false } } } } }}
          tabla={<Tabla filas={d.filas} marca={(f: any) => f.vital ? 'critico' : undefined} cols={[{ titulo: 'Causa', valor: (f: any) => f.causa }, { titulo: 'Frecuencia', simbolo: 'f_k', significado: 'Veces que se reportó la causa.', num: true, valor: (f: any) => f.frecuencia }, { titulo: 'Participación', simbolo: '\\%_k', significado: 'f_k sobre el total.', num: true, valor: (f: any) => `${fmt(f.pct, 1)} %` }, { titulo: 'Acumulado', simbolo: 'A_k', significado: 'Suma de participaciones hasta esta causa.', num: true, valor: (f: any) => `${fmt(f.acum, 1)} %` }]} />} /> }; }
    case 'A3': { const c = d.filter((x: any) => x.critico);
      return { kpis: <><Kpi titulo="Modos críticos" valor={`${c.length} de ${d.length}`} sub="NPR ≥ 200 o severidad ≥ 9" s={c.length ? 'critico' : 'bien'} /><Kpi titulo="Mayor riesgo" simbolo="NPR" valor={String(d[0].npr)} sub={d[0].modo_falla} /></>,
        visual: <section class="bloque"><h3>Modos de falla por prioridad</h3><Tabla filas={d} limite={5} marca={(f: any) => f.critico ? 'critico' : f.npr >= 100 ? 'atencion' : 'bien'} cols={[{ titulo: 'Modo de falla', valor: (f: any) => <><b>{f.modo_falla}</b><div class="tenue">{f.efecto}</div></> },
          { titulo: 'Severidad', simbolo: 'S', significado: 'Gravedad del efecto (1 leve – 10 muy grave).', num: true, valor: (f: any) => f.s }, { titulo: 'Ocurrencia', simbolo: 'O', significado: 'Frecuencia de la causa (1 remota – 10 casi segura).', num: true, valor: (f: any) => f.o },
          { titulo: 'Detección', simbolo: 'D', significado: 'Dificultad de detectarla (1 segura – 10 indetectable).', num: true, valor: (f: any) => f.d }, { titulo: 'Prioridad', simbolo: 'NPR', significado: 'S × O × D (1 a 1000).', num: true, valor: (f: any) => <b>{f.npr}</b> }, { titulo: 'Acción', valor: (f: any) => f.accion ?? '—' }]} /></section> }; }
    case 'I1': { const g = d.filas[0];
      return { kpis: <><Kpi titulo="Recomendada" valor={`${fmt(g.P)} / 5`} sub={g.alternativa} s="bien" /><Kpi titulo="Alternativas evaluadas" valor={String(d.filas.length)} sub={`Pesos ${d.w.impacto}/${d.w.factibilidad}/${d.w.costo}/${d.w.riesgo} %`} /></>,
        visual: <Grafico alto={Math.max(170, d.filas.length * 40)} nota="Puntaje ponderado de 1 (peor) a 5 (mejor). Verde = recomendada." config={{ type: 'bar', data: { labels: d.filas.map((x: any) => corto(x.alternativa, 40)), datasets: [{ label: 'Puntaje ponderado', data: d.filas.map((x: any) => x.P), backgroundColor: d.filas.map((_: any, i: number) => i === 0 ? COL.bien : COL.serie), borderRadius: 4 }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { min: 1, max: 5, ...ejeX('Puntaje (1–5)') } } } }}
          tabla={<Tabla filas={d.filas} cols={[{ titulo: 'Alternativa', valor: (f: any) => f.alternativa }, { titulo: 'Impacto', significado: '5 = alto impacto sobre Y.', num: true, valor: (f: any) => f.impacto }, { titulo: 'Factibilidad', significado: '5 = fácil de implantar.', num: true, valor: (f: any) => f.factibilidad }, { titulo: 'Costo', significado: '5 = bajo costo.', num: true, valor: (f: any) => f.costo }, { titulo: 'Riesgo', significado: '5 = bajo riesgo.', num: true, valor: (f: any) => f.riesgo }, { titulo: 'Puntaje', simbolo: 'P_a', significado: 'Promedio ponderado por los pesos.', num: true, valor: (f: any) => <b>{fmt(f.P)}</b> }]} />} /> }; }
    case 'I2': { const tcv = tc?.vigente?.pen;
      return { kpis: <><Kpi titulo="Ahorro anual" simbolo="A" valor={`${mon} ${fmt(d.A, 0)}`} sub={`${fmt(d.Apct, 1)} % del costo actual`} s={d.A > 0 ? 'bien' : 'critico'} />
        <Kpi titulo="En dólares" simbolo="A_{USD}" valor={tcv ? `US$ ${fmt(d.A / tcv, 0)}` : '—'} sub={tcv ? `TC ${fmt(tcv, 3)} · ${tc!.vigente!.fechaDato}` : 'Sin conexión'} />
        <Kpi titulo="Valor actual neto" simbolo="VAN" valor={`${mon} ${fmt(d.VAN, 0)}`} sub={`Tasa ${fmt(d.r * 100, 0)} % · ${d.n} año(s)`} s={d.VAN > 0 ? 'bien' : 'critico'} />
        <Kpi titulo="Recuperación" simbolo="PB" valor={`${fmt(d.PB, 1)} meses`} sub={`Inversión ${mon} ${fmt(d.I0, 0)}`} /></>,
        visual: <Grafico alto={200} nota={d.escenario && d.Y0 !== null ? `${P.y_nombre}: ${fmt(d.Y0)} → ${fmt(d.escenario.Y)} ${u} (${d.escenario.fuente}).` : undefined}
          config={{ type: 'bar', data: { labels: ['Costo anual'], datasets: [{ label: 'Costo actual', data: [d.CB], backgroundColor: COL.antes }, { label: 'Costo con la mejora', data: [d.CP + d.CN], backgroundColor: COL.despues }] }, options: { indexAxis: 'y', scales: { x: ejeX(mon), y: { display: false } } } }}
          tabla={<Tabla filas={d.eco} cols={[{ titulo: 'Concepto', valor: (f: any) => f.concepto }, { titulo: 'Actual', simbolo: 'C_B', significado: 'Importe anual en la línea base.', num: true, valor: (f: any) => fmt(f.monto_base) }, { titulo: 'Propuesto', simbolo: 'C_P', significado: 'Importe anual propuesto o inversión.', num: true, valor: (f: any) => fmt(f.monto_propuesto) }, { titulo: 'Naturaleza', valor: (f: any) => <span class="nat">{f.naturaleza}</span> }]} />} /> }; }
    case 'I3': return {
      kpis: <><Kpi titulo="Ahorro probable (P50)" simbolo="P_{50}" valor={`${mon} ${fmt(d.A.p50, 0)}`} sub={`Rango P5–P95: ${fmt(d.A.p5, 0)} – ${fmt(d.A.p95, 0)}`} />
        <Kpi titulo="Probabilidad de crear valor" simbolo="\Pr(VAN>0)" valor={pct(d.probVAN, 1)} sub={`VAN P5 ${fmt(d.VAN.p5, 0)} · P95 ${fmt(d.VAN.p95, 0)}`} s={d.probVAN >= 0.9 ? 'bien' : d.probVAN >= 0.6 ? 'atencion' : 'critico'} />
        {d.pMeta !== null && <Kpi titulo="Probabilidad de cumplir la meta" simbolo="\Pr(p \geq Y^{*})" valor={pct(d.pMeta, 1)} sub="Con los conteos de la fase II" s={d.pMeta >= 0.9 ? 'bien' : d.pMeta >= 0.6 ? 'atencion' : 'critico'} />}
        <Kpi titulo="Iteraciones" valor={fmt(d.n, 0)} sub={`Semilla ${d.semilla} · reproducible`} /></>,
      visual: <Grafico alto={260} formato={(v: number) => fmt(v, 0)} nota="Distribución del ahorro anual simulado (número de iteraciones por tramo)."
        config={{ type: 'bar', data: { labels: d.histograma.map((h: any) => fmt((h.desde + h.hasta) / 2 / 1000, 1) + ' k'), datasets: [{ label: 'Iteraciones', data: d.histograma.map((h: any) => h.frec), backgroundColor: d.histograma.map((h: any) => (h.desde + h.hasta) / 2 < d.A.p5 || (h.desde + h.hasta) / 2 > d.A.p95 ? COL.serieSuave : COL.serie), borderRadius: 3 }] },
          options: { scales: { x: ejeX(`Ahorro anual (miles de ${mon})`), y: ejeX('Iteraciones') } } }}
        tabla={<Tabla filas={[{ k: 'Ahorro anual A', ...d.A }, { k: 'Valor actual neto', ...d.VAN }]} cols={[{ titulo: 'Indicador', valor: (f: any) => f.k }, { titulo: 'P5', simbolo: 'P_5', significado: 'El 5 % de las iteraciones queda por debajo.', num: true, valor: (f: any) => fmt(f.p5, 0) }, { titulo: 'Mediana', simbolo: 'P_{50}', significado: 'Valor central.', num: true, valor: (f: any) => fmt(f.p50, 0) }, { titulo: 'P95', simbolo: 'P_{95}', significado: 'El 95 % de las iteraciones queda por debajo.', num: true, valor: (f: any) => fmt(f.p95, 0) }, { titulo: 'Media', num: true, valor: (f: any) => fmt(f.media, 0) }]} />} /> };
    case 'C1': return { kpis: <Kpi titulo="Plan completo" valor={`${fmt(d.completitud, 0)} %`} sub={`${d.filas.length} controles`} s={d.completitud === 100 ? 'bien' : 'atencion'} />,
      visual: <section class="bloque"><div class="controles">{d.filas.map((f: any) => <div class="control"><div class="c-ind">{f.indicador}</div><div class="c-meta">Meta <b>{f.meta}</b> · {f.frecuencia}</div>
        <div class="c-alerta"><Sem s="atencion" txt="Alerta" /> {f.umbral_alerta}</div><div class="tenue">→ {f.reaccion}</div><div class="tenue peq">Responsable: {f.responsable}</div></div>)}</div></section> };
    case 'C2': return faseIIPartes(d, u, P);
    case 'C3': return { kpis: <><Kpi titulo="Riesgo total antes" simbolo="NPR_0" valor={String(d.t0)} s="critico" /><Kpi titulo="Riesgo total después" simbolo="NPR_1" valor={String(d.t1)} sub={`−${fmt((d.t0 - d.t1) / d.t0 * 100, 1)} %`} s="bien" /></>,
      visual: <Grafico alto={Math.max(160, d.filas.length * 52)} config={{ type: 'bar', data: { labels: d.filas.map((x: any) => corto(x.modo_falla, 36)), datasets: [{ label: 'Antes', data: d.filas.map((x: any) => x.npr), backgroundColor: COL.critico }, { label: 'Después', data: d.filas.map((x: any) => x.npr1), backgroundColor: COL.bien }] }, options: { indexAxis: 'y', scales: { x: ejeX('NPR = S × O × D') } } }}
        tabla={<Tabla filas={d.filas} cols={[{ titulo: 'Modo de falla', valor: (f: any) => f.modo_falla }, { titulo: 'Antes', simbolo: 'NPR_0', significado: 'S × O × D antes.', num: true, valor: (f: any) => f.npr }, { titulo: 'Después', simbolo: 'NPR_1', significado: 'S₁ × O₁ × D₁ después.', num: true, valor: (f: any) => f.npr1 }, { titulo: 'Reducción', simbolo: 'R_{\\%}', significado: '(NPR₀ − NPR₁)/NPR₀.', num: true, valor: (f: any) => `${fmt(f.reduccion, 1)} %` }]} />} /> };
  }
  return {};
}
const corto = (s: string, n: number) => s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n) + '…' : s;

function cartaPartes(k: any, u: string): Partes {
  const esP = k.tipo === 'P'; const m = esP ? 100 : 1; const s: Semaforo = k.estable ? 'bien' : (k.fuera + k.rachas) / k.puntos.length <= 0.1 ? 'atencion' : 'critico';
  const conf = (pts: any[], eje: string) => ({ type: 'line' as const, data: { labels: pts.map(p => p.etiqueta), datasets: [
    { label: esP ? 'Proporción del subgrupo' : 'Valor', data: pts.map(p => p.valor * m), borderColor: COL.serie, borderWidth: 2.5, pointHoverRadius: 7, pointBackgroundColor: pts.map(p => p.fuera ? COL.critico : p.racha ? COL.atencion : COL.serie), pointBorderColor: pts.map(p => p.fuera ? COL.critico : p.racha ? COL.atencion : COL.serie), pointRadius: pts.map(p => p.fuera || p.racha ? 5 : 3) },
    { label: 'Línea central (LC)', data: pts.map(p => p.lc * m), borderColor: COL.central, borderDash: [6, 4], borderWidth: 2, pointRadius: 0 },
    { label: 'Límites de control (LSC / LIC)', data: pts.map(p => p.lsc * m), borderColor: COL.limite, borderDash: [4, 3], borderWidth: 1.5, pointRadius: 0, stepped: 'middle' as const },
    { label: '', data: pts.map(p => p.lic * m), borderColor: COL.limite, borderDash: [4, 3], borderWidth: 1.5, pointRadius: 0, stepped: 'middle' as const }] },
    options: { plugins: { legend: { labels: { filter: (i: any) => i.text !== '' } } }, scales: { y: ejeX(eje), x: { ticks: { autoSkip: true } } } } });
  const tabla = <Tabla filas={k.puntos} marca={(p: any) => p.fuera ? 'critico' : p.racha ? 'atencion' : 'bien'} cols={esP ? [
    { titulo: 'Subgrupo', valor: (p: any) => p.etiqueta }, { titulo: 'Unidades', simbolo: 'n_i', significado: 'Unidades observadas en el subgrupo.', num: true, valor: (p: any) => fmt(p.n, 0) },
    { titulo: 'Casos', simbolo: 'd_i', significado: 'Unidades con la característica contada.', num: true, valor: (p: any) => fmt(p.d, 0) }, { titulo: 'Proporción', simbolo: 'p_i', significado: 'd_i ÷ n_i.', unidad: '%', num: true, valor: (p: any) => pct(p.valor) },
    { titulo: 'Límite inf.', simbolo: 'LIC_i', significado: 'Límite inferior de control del subgrupo.', unidad: '%', num: true, valor: (p: any) => pct(p.lic) }, { titulo: 'Límite sup.', simbolo: 'LSC_i', significado: 'Límite superior de control del subgrupo.', unidad: '%', num: true, valor: (p: any) => pct(p.lsc) }] : [
    { titulo: 'Subgrupo', valor: (p: any) => p.etiqueta }, { titulo: 'Valor', num: true, valor: (p: any) => fmt(p.valor) }, { titulo: 'Límite inf.', simbolo: 'LIC', significado: 'Línea central − 3σ.', num: true, valor: (p: any) => fmt(p.lic) }, { titulo: 'Límite sup.', simbolo: 'LSC', significado: 'Línea central + 3σ.', num: true, valor: (p: any) => fmt(p.lsc) }]} />;
  return {
    kpis: <><Kpi titulo="Estabilidad" valor={k.estable ? 'Estable' : 'Inestable'} sub={`${k.fuera + k.rachas} de ${k.puntos.length} subgrupos con señal`} s={s} />
      {esP ? <><Kpi titulo="Línea central" simbolo="\bar{p}" valor={pct(k.extra.pBar)} sub={`Ponderada (promedio simple ${pct(k.extra.mediaSimple)})`} /><Kpi titulo="Unidades observadas" simbolo="N" valor={fmt(k.extra.N, 0)} sub={`${k.extra.k} subgrupos`} /></>
        : <><Kpi titulo="Línea central" valor={`${fmt(k.extra.xbb ?? k.extra.xb)} ${u}`} sub={`Carta ${k.tipo}`} /><Kpi titulo="Desviación dentro" simbolo="\sigma" valor={fmt(k.extra.sigmaDentro)} /></>}</>,
    visual: <><Grafico config={conf(k.puntos, esP ? 'Proporción (%)' : u)} formato={esP ? (v: number) => `${v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %` : undefined} nota={<>Punto rojo = fuera de los límites · punto ámbar = racha de 8 del mismo lado.</>} tabla={tabla} />
      {k.secundaria && <Grafico alto={200} config={conf(k.secundaria.puntos, k.secundaria.titulo)} />}</>,
  };
}

function faseIIPartes(d: any, u: string, P: any): Partes {
  const esP = d.fase1.tipo === 'P', m = esP ? 100 : 1; const f1 = d.fase1.puntos, f2 = d.fase2; const lab = [...f1.map((p: any) => p.etiqueta), ...f2.map((p: any) => p.etiqueta)];
  const pad = (a: any[], i: number, f: number) => [...Array(i).fill(null), ...a, ...Array(f).fill(null)];
  const fav = (P.sentido !== 'menor_es_mejor') === d.delta > 0;
  return {
    kpis: <><Kpi titulo="Antes" simbolo="\bar{Y}_{I}" valor={`${fmt(d.Y0)} ${u}`} sub="Fase I · medido" /><Kpi titulo="Después" simbolo="\bar{Y}_{II}" valor={`${fmt(d.Y2)} ${u}`} sub={`Fase II · ${P.naturaleza_fase2 ?? ''}`} s={fav ? 'bien' : 'critico'} />
      <Kpi titulo="Cambio" simbolo="\delta" valor={`${d.delta >= 0 ? '+' : ''}${fmt(d.delta)} ${esP ? 'pp' : u}`} sub={`Meta ${P.meta} ${u}`} s={fav ? 'bien' : 'critico'} /></>,
    visual: <Grafico alto={300} nota="Gris = antes · turquesa = después, comparado con los límites de la fase I · verde punteado = meta."
      config={{ type: 'line', data: { labels: lab, datasets: [
        { label: 'Antes (fase I)', data: pad(f1.map((p: any) => p.valor * m), 0, f2.length), borderColor: COL.antes, backgroundColor: COL.antes, borderWidth: 2, pointRadius: 3 },
        { label: 'Después (fase II)', data: pad(f2.map((p: any) => p.valor * m), f1.length, 0), borderColor: COL.despues, backgroundColor: COL.despues, borderWidth: 3, pointRadius: 4 },
        { label: 'Meta', data: lab.map(() => Number(P.meta)), borderColor: COL.bien, borderWidth: 2, borderDash: [6, 4], pointRadius: 0 },
        { label: 'Límite superior fase I', data: [...f1.map((p: any) => p.lsc * m), ...f2.map((p: any) => p.lsc * m)], borderColor: COL.limite, borderDash: [4, 3], pointRadius: 0, stepped: 'middle' }] },
        options: { scales: { y: ejeX(`${P.y_nombre} (${u})`) } } }} /> };
}

function Ishikawa({ d }: { d: any }) {
  const causas = d.familias.flatMap((g: any) => g.causas); const r = ishikawaSVG(d.efecto, causas);
  return <figure class="grafico"><div class="ish-scroll" dangerouslySetInnerHTML={{ __html: r.svg }} />
    <div class="ish-ley">{r.cuenta.map(c => <span><i style={{ background: ESTADOS_CAUSA[c.k] }} />{c.k} ({c.n})</span>)}<span>{r.total} causas en {r.categorias} categorías</span><span class="ish-ley-n">Pase el cursor sobre una causa para ver su mecanismo, evidencia y dato pendiente.</span></div>
  </figure>;
}
