// Motor DMAIC: a partir del corte confirmado calcula cada herramienta, su estado y la interpretación para decidir.
import type { Registro } from './contrato05';
import { cartaP, cartaXR, cartaIMR, desempenoProporcion, capacidad, estratificar, estratificarCont, type Carta, type NoCalculable } from './medir';
import { pareto, ishikawa, amef, priorizar, economia, planControl, PESOS_DEFECTO, type CausaIn, type AmefIn, type AltIn, type EcoIn, type ControlIn } from './analizar_mejorar';
import { media } from './estadistica';
import { simular } from './montecarlo';

export type Estado = 'listo' | 'revision' | 'pendiente' | 'error' | 'noaplica';
export type Semaforo = 'bien' | 'atencion' | 'critico' | 'sin_datos';
export interface Resultado { id: string; estado: Estado; resumen: string; decision: string[]; datos: any; semaforo?: Semaforo; veredicto?: string }
export interface Corte { proyecto: Registro; tablas: Record<string, Registro[]>; lote: { id: number; archivo: string; confirmado_en: string } }

const num = (v: unknown) => (typeof v === 'number' ? v : null);
const f2 = (x: number, d = 2) => x.toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d });
const pend = (id: string, hoja: string): Resultado => ({ id, estado: 'pendiente', resumen: `Falta la hoja "${hoja}" o no tiene filas válidas.`, decision: [`Complete la hoja ${hoja} del Excel 05 y vuelva a cargarlo.`], datos: null });
const err = (id: string, m: NoCalculable | { ok: false; motivo: string }): Resultado => ({ id, estado: 'error', resumen: m.motivo, decision: ['Corrija los datos indicados y vuelva a cargar.'], datos: null });

export function calcular(c: Corte): Record<string, Resultado> {
  const P = c.proyecto, T = c.tablas, R: Record<string, Resultado> = {};
  const esProp = P.y_tipo === 'proporcion'; const unidad = String(P.y_unidad ?? '');
  const med = T.Mediciones ?? []; const f1 = med.filter(m => (m.fase ?? 'I') === 'I'), f2m = med.filter(m => m.fase === 'II');
  const mayor = P.sentido !== 'menor_es_mejor';

  // ── Línea base Y0 (fase I)
  let Y0: number | null = null, Y2: number | null = null;
  if (esProp && f1.length) Y0 = f1.reduce((a, m) => a + (m.casos as number), 0) / f1.reduce((a, m) => a + (m.unidades as number), 0) * 100;
  if (!esProp && f1.length) Y0 = media(f1.map(m => m.valor as number));
  if (esProp && f2m.length) Y2 = f2m.reduce((a, m) => a + (m.casos as number), 0) / f2m.reduce((a, m) => a + (m.unidades as number), 0) * 100;
  if (!esProp && f2m.length) Y2 = media(f2m.map(m => m.valor as number));
  const meta = num(P.meta);

  // ── D1 Acta
  {
    const campos = ['codigo', 'nombre', 'responsable', 'patrocinador', 'equipo', 'problema', 'alcance_inicio', 'y_nombre', 'objetivo', 'meta', 'beneficio_anual_estimado', 'inversion', 'fecha_inicio', 'proceso', 'organizacion', 'horizonte_meses'];
    const llenos = campos.filter(k => P[k] !== null && P[k] !== undefined && P[k] !== '').length; const comp = llenos / campos.length * 100;
    const brecha = Y0 !== null && meta !== null ? meta - Y0 : null;
    const B = num(P.beneficio_anual_estimado), I0 = num(P.inversion), h = num(P.horizonte_meses) ?? 12;
    const BN = B !== null && I0 !== null ? B * h / 12 - I0 : null, PB = B && I0 !== null ? I0 / (B / 12) : null;
    const decision = [];
    if (brecha !== null) decision.push(`La meta exige mover Y de ${f2(Y0!)} a ${f2(meta!)} ${unidad} (brecha ${brecha >= 0 ? '+' : ''}${f2(brecha)} ${esProp ? 'pp' : unidad}).`);
    if (comp < 100) decision.push(`Acta al ${f2(comp, 0)} %: complete ${campos.filter(k => !P[k]).join(', ')} para cerrar Definir.`);
    if (PB !== null) decision.push(`Con el beneficio estimado, la inversión se recupera en ${f2(PB, 1)} meses.`);
    R.D1 = { id: 'D1', estado: comp === 100 && brecha !== null ? 'listo' : 'revision', resumen: `Acta ${f2(comp, 0)} % completa · Y₀ = ${Y0 === null ? 's/d' : f2(Y0)} ${unidad} · meta ${meta ?? 's/d'} ${unidad}`, decision, datos: { comp, campos, llenos, Y0, meta, brecha, B, I0, h, BN, PB } };
  }
  // ── D2 SIPOC
  {
    const s = T.SIPOC ?? []; if (!s.length) R.D2 = pend('D2', 'SIPOC'); else {
      const col = (e: string) => s.filter(x => x.elemento === e).sort((a, b) => (a.orden as number) - (b.orden as number)).map(x => String(x.descripcion));
      const g = { Proveedor: col('Proveedor'), Entrada: col('Entrada'), Proceso: col('Proceso'), Salida: col('Salida'), Cliente: col('Cliente') };
      const vacios = Object.entries(g).filter(([, v]) => !v.length).map(([k]) => k); const nP = g.Proceso.length;
      const ok = !vacios.length && nP >= 4 && nP <= 7;
      R.D2 = { id: 'D2', estado: ok ? 'listo' : 'revision', resumen: `${nP} pasos de proceso · ${vacios.length ? 'faltan: ' + vacios.join(', ') : 'las 5 columnas completas'}`,
        decision: [ok ? `El alcance va de "${g.Proceso[0]}" a "${g.Proceso[nP - 1]}"; los puntos de medición de Y deben ubicarse dentro de ese tramo.` : `Revise el SIPOC: ${vacios.length ? 'columnas vacías ' + vacios.join(', ') : ''}${nP < 4 || nP > 7 ? ` (${nP} pasos; se recomiendan 4–7)` : ''}.`], datos: g };
    }
  }
  // ── D3 VOC → CTQ
  {
    const v = T.VOC_CTQ ?? []; if (!v.length) R.D3 = pend('D3', 'VOC_CTQ'); else {
      const kano = ['Básica', 'Desempeño', 'Atractiva'].map(k => ({ k, n: v.filter(x => x.kano === k).length }));
      R.D3 = { id: 'D3', estado: 'listo', resumen: `${v.length} necesidades traducidas a CTQ medibles`, decision: [`Cada CTQ tiene indicador, unidad y especificación; las necesidades "Básica" (${kano[0].n}) deben cumplirse primero porque su ausencia genera insatisfacción.`], datos: { filas: v, kano } };
    }
  }
  // ── M1 Carta de control (fase I)
  let carta: Carta | NoCalculable | null = null;
  if (!f1.length) R.M1 = pend('M1', 'Mediciones');
  else {
    if (esProp) carta = cartaP(f1.map(m => ({ etiqueta: String(m.subgrupo), n: m.unidades as number, d: m.casos as number })));
    else {
      const grupos = new Map<string, number[]>(); for (const m of f1) grupos.set(String(m.subgrupo), [...(grupos.get(String(m.subgrupo)) ?? []), m.valor as number]);
      const g = [...grupos.entries()].map(([etiqueta, x]) => ({ etiqueta, x }));
      carta = g.every(x => x.x.length === 1) ? cartaIMR(g.map(x => ({ etiqueta: x.etiqueta, x: x.x[0] }))) : cartaXR(g);
    }
    if (!carta.ok) R.M1 = err('M1', carta);
    else {
      const k = carta.puntos.length;
      R.M1 = { id: 'M1', estado: carta.estable ? 'listo' : 'revision', resumen: `Carta ${carta.tipo}: ${carta.fuera} punto(s) fuera de límites y ${carta.rachas} en racha de ${k} subgrupos → ${carta.estable ? 'proceso ESTABLE' : (carta.fuera + carta.rachas) / k <= 0.1 ? 'señales aisladas: investigar esos subgrupos' : 'proceso INESTABLE'}`,
        decision: carta.estable ? ['Sin señales de causas especiales: el comportamiento es predecible; se puede evaluar la capacidad (M2).']
          : [`Hay causas especiales (${carta.fuera} fuera de límites${carta.rachas ? `, ${carta.rachas} en racha` : ''}). Antes de interpretar la capacidad como permanente, investigue qué ocurrió en esos subgrupos y regístrelo en Analizar.`,
            ...(carta.tipo === 'P' ? [`La línea central ponderada (${f2(carta.extra.pBar * 100)} %) difiere del promedio simple de subgrupos (${f2(carta.extra.mediaSimple * 100)} %) porque los subgrupos tienen tamaños distintos; para el total del proceso se usa la ponderada.`] : [])],
        datos: carta };
    }
  }
  // ── M2 Desempeño / capacidad
  if (!f1.length) R.M2 = pend('M2', 'Mediciones');
  else if (esProp) {
    const N = f1.reduce((a, m) => a + (m.unidades as number), 0), cs = f1.reduce((a, m) => a + (m.casos as number), 0);
    const d = desempenoProporcion(N, cs, (P.caso_es as any) ?? 'no_conforme');
    if (!d.ok) R.M2 = err('M2', d); else {
      const cumple = meta === null ? null : (mayor ? d.yPct >= meta : d.yPct <= meta);
      R.M2 = { id: 'M2', estado: cumple ? 'listo' : 'revision', resumen: `Y₀ = ${f2(d.yPct)} % · DPMO ${f2(d.dpmo, 0)} · Z corto plazo ${d.zCorto === null ? 'no finito' : f2(d.zCorto)}σ`,
        decision: [cumple === null ? 'Sin meta definida.' : cumple ? 'La línea base ya cumple la meta.' : `La línea base (${f2(d.yPct)} %) no cumple la meta (${meta} %): brecha de ${f2(Math.abs(meta! - d.yPct))} pp. Se justifica pasar a Analizar.`,
          `Defecto = ${P.caso_es === 'conforme' ? `unidad SIN la característica "${P.caracteristica}"` : `unidad CON la característica "${P.caracteristica}"`}. Nivel sigma con la convención de desplazamiento de 1.5σ.`, ...(d.nota ? [d.nota] : [])], datos: d };
    }
  } else {
    const x = f1.map(m => m.valor as number); const sw = carta && carta.ok ? carta.extra.sigmaDentro : null;
    const cap = capacidad(x, sw, num(P.lie), num(P.lse), num(P.valor_objetivo));
    if (!cap.ok) R.M2 = { ...err('M2', cap), estado: 'pendiente' }; else {
      const k = cap.cpk ?? cap.ppk ?? 0;
      R.M2 = { id: 'M2', estado: k >= 1.33 ? 'listo' : 'revision', resumen: `μ = ${f2(cap.mu)} ${unidad} · Cp ${cap.cp === null ? 's/d' : f2(cap.cp)} · Cpk ${cap.cpk === null ? 's/d' : f2(cap.cpk)} · PPM fuera ${f2(cap.ppmFuera ?? 0, 0)}`,
        decision: [k >= 1.33 ? 'Proceso capaz (Cpk ≥ 1.33).' : k >= 1 ? 'Capacidad marginal (1 ≤ Cpk < 1.33): conviene reducir variación o centrar.' : `Proceso no capaz (Cpk < 1): lado limitante ${cap.ladoLimitante}. Priorice reducir variación y centrar la media.`,
          ...(carta && carta.ok && !carta.estable ? ['La carta muestra inestabilidad: estos índices describen el periodo observado, no una capacidad sostenible.'] : []), ...cap.nota], datos: cap };
    }
  }
  // ── M3 Estratificación
  {
    const conE = f1.filter(m => m.estrato); const n = new Set(conE.map(m => m.estrato)).size;
    if (n < 2) R.M3 = { id: 'M3', estado: 'pendiente', resumen: 'Se requieren al menos 2 estratos en la columna "estrato".', decision: ['Agregue la columna estrato (periodo, canal, sede…) en Mediciones.'], datos: null };
    else if (esProp) {
      const e = estratificar(conE.map(m => ({ estrato: String(m.estrato), n: m.unidades as number, d: m.casos as number })));
      const peor = [...e].sort((a, b) => mayor ? a.p - b.p : b.p - a.p)[0], mejor = [...e].sort((a, b) => mayor ? b.p - a.p : a.p - b.p)[0];
      R.M3 = { id: 'M3', estado: 'listo', resumen: `${e.length} estratos · peor: ${peor.estrato} (${f2(peor.p * 100)} %) · mejor: ${mejor.estrato} (${f2(mejor.p * 100)} %)`,
        decision: [`Diferencia de ${f2(Math.abs(mejor.p - peor.p) * 100)} pp entre estratos. Revise qué cambió en ${mejor.estrato} frente a ${peor.estrato} como pista de causa en Analizar.`], datos: e };
    } else {
      const e = estratificarCont(conE.map(m => ({ estrato: String(m.estrato), x: m.valor as number })));
      R.M3 = { id: 'M3', estado: 'listo', resumen: `${e.length} estratos comparados`, decision: ['Compare medias y dispersión entre estratos para orientar el análisis de causas.'], datos: e };
    }
  }
  // ── A1/A2 Causas
  const cz = (T.Causas ?? []) as unknown as CausaIn[];
  if (!cz.length) { R.A1 = pend('A1', 'Causas'); R.A2 = pend('A2', 'Causas'); }
  else {
    const ish = ishikawa(cz);
    const nEst = (e: string) => cz.filter((c: any) => (c.estado ?? 'Hipótesis') === e).length;
    R.A1 = { id: 'A1', estado: 'listo', resumen: `${cz.length} causas en ${ish.familias.filter(f => f.causas.length).length} familias · ${nEst('Respaldada')} respaldadas, ${nEst('Hipótesis')} hipótesis, ${nEst('Descartada')} descartadas · dominante: ${ish.dominante.familia} (${f2(ish.dominante.pct, 1)} %)`,
      decision: [`La familia ${ish.dominante.familia} concentra la mayor frecuencia. Valide con datos las ${nEst('Hipótesis')} causas en hipótesis (punto ámbar) antes de invertir en ellas.`], datos: { ...ish, efecto: `${P.y_nombre} no alcanza la meta` } };
    const pa = pareto(cz);
    if ('ok' in pa) R.A2 = err('A2', pa); else {
      const v = pa.filas.filter(x => x.vital);
      R.A2 = { id: 'A2', estado: 'listo', resumen: `${v.length} de ${pa.filas.length} causas vitales explican el ${f2(v[v.length - 1].acum, 1)} % de las menciones`,
        decision: [`Priorice: ${v.map(x => x.causa).join('; ')}.`, 'El 80/20 es orientativo: confirme cada causa vital con evidencia antes de invertir en la solución.'], datos: pa };
    }
  }
  // ── A3/C3 AMEF
  const am = (T.AMEF ?? []) as unknown as AmefIn[];
  if (!am.length) { R.A3 = pend('A3', 'AMEF'); R.C3 = pend('C3', 'AMEF'); }
  else {
    const a = amef(am); const crit = a.filter(x => x.critico);
    R.A3 = { id: 'A3', estado: crit.length ? 'revision' : 'listo', resumen: `${a.length} modos de falla · ${crit.length} críticos · NPR máximo ${a[0].npr}`,
      decision: crit.length ? [`Atender primero: ${crit.map(x => `${x.modo_falla} (NPR ${x.npr})`).join('; ')}.`] : ['Sin modos críticos con el umbral vigente.'], datos: a };
    const conPost = a.filter(x => x.npr1 !== null);
    if (!conPost.length) R.C3 = { id: 'C3', estado: 'pendiente', resumen: 'Sin S, O, D posteriores a la acción.', decision: ['Registre s_post, o_post y d_post en AMEF tras implantar las acciones.'], datos: null };
    else { const t0 = conPost.reduce((s, x) => s + x.npr, 0), t1 = conPost.reduce((s, x) => s + x.npr1!, 0);
      R.C3 = { id: 'C3', estado: conPost.some(x => x.npr1! >= 200) ? 'revision' : 'listo', resumen: `NPR total ${t0} → ${t1} (−${f2((t0 - t1) / t0 * 100, 1)} %)`,
        decision: ['Las reducciones se basan en S, O y D reevaluados tras las acciones: confírmelas con datos de seguimiento (fase II).'], datos: { filas: conPost, t0, t1 } }; }
  }
  // ── I1 Priorización
  const al = (T.Alternativas ?? []) as unknown as AltIn[];
  if (!al.length) R.I1 = pend('I1', 'Alternativas');
  else {
    const w = { impacto: num(P.peso_impacto) ?? PESOS_DEFECTO.impacto, factibilidad: num(P.peso_factibilidad) ?? PESOS_DEFECTO.factibilidad, costo: num(P.peso_costo) ?? PESOS_DEFECTO.costo, riesgo: num(P.peso_riesgo) ?? PESOS_DEFECTO.riesgo };
    const pr = priorizar(al, w);
    if (!pr.ok) R.I1 = err('I1', pr); else R.I1 = { id: 'I1', estado: pr.empate ? 'revision' : 'listo', resumen: `Recomendada: ${pr.filas[0].alternativa} (${f2(pr.filas[0].P)} / 5)`,
      decision: [pr.empate ? 'Empate en el primer lugar: decida con un criterio adicional o ajuste pesos.' : `Implementar primero "${pr.filas[0].alternativa}"${pr.filas[0].causa_atacada ? `, que actúa sobre "${pr.filas[0].causa_atacada}"` : ''}.`], datos: { ...pr, w } };
  }
  // ── I2 Escenario y costo-beneficio
  {
    const eco = (T.Economia ?? []) as unknown as EcoIn[];
    const e = eco.length ? economia(eco, num(P.horizonte_meses) ?? 12, num(P.tasa_descuento) ?? 10) : null;
    const escenario = Y2 !== null ? { Y: Y2, fuente: `Mediciones fase II (${P.naturaleza_fase2 ?? 'sin naturaleza declarada'})` } : meta !== null ? { Y: meta, fuente: 'Meta del proyecto (PROYECTADO)' } : null;
    if (!e) R.I2 = pend('I2', 'Economia');
    else if ('ok' in e) R.I2 = err('I2', e);
    else R.I2 = { id: 'I2', estado: e.A > 0 ? 'listo' : 'revision', resumen: `Ahorro anual ${P.moneda} ${f2(e.A)} (${f2(e.Apct, 2)} % del costo base) · VAN ${f2(e.VAN)} · ROI ${e.ROI === null ? 's/d' : f2(e.ROI, 1) + ' %'}`,
      decision: [escenario && Y0 !== null ? `Y pasa de ${f2(Y0)} a ${f2(escenario.Y)} ${unidad} (${escenario.fuente}).` : 'Sin escenario de Y posterior.',
        e.VAN > 0 ? `VAN positivo a ${f2(e.r * 100, 0)} %: la propuesta crea valor en ${e.n} año(s); recupera la inversión en ${e.PB === null ? 's/d' : f2(e.PB, 1)} meses.` : 'VAN no positivo: revise costos o alcance antes de aprobar.',
        'Los montos propuestos son estimaciones: se confirman con los costos reales del primer año (Controlar).'], datos: { ...e, Y0, escenario, moneda: P.moneda, eco } };
  }
  // ── I3 Monte Carlo
  {
    const e = R.I2?.datos; 
    if (!e || 'ok' in e) R.I3 = pend('I3', 'Economia');
    else { const D2 = f2m.reduce((a, m) => a + (Number(m.casos) || 0), 0), N2 = f2m.reduce((a, m) => a + (Number(m.unidades) || 0), 0);
      const mc = simular(e.CB, e.CP, e.CN, e.I0, e.n, e.r, undefined, esProp && N2 > 0 && meta !== null ? { D: D2, N: N2, metaPct: meta, mayor } : null);
      R.I3 = { id: 'I3', estado: mc.probVAN >= 0.9 ? 'listo' : 'revision', resumen: `Ahorro probable entre ${P.moneda} ${f2(mc.A.p5, 0)} y ${f2(mc.A.p95, 0)} (P5–P95) · Pr(VAN > 0) = ${f2(mc.probVAN * 100, 1)} %${mc.pMeta !== null ? ` · Pr(cumplir meta) = ${f2(mc.pMeta * 100, 1)} %` : ''}`,
        decision: [mc.probVAN >= 0.9 ? 'Aun con costos reales distintos a los estimados, la propuesta crea valor en casi todos los escenarios: se recomienda aprobarla.' : mc.probVAN >= 0.6 ? 'La rentabilidad depende de que los costos se cumplan: controle los rubros más variables antes de aprobar.' : 'En la mayoría de escenarios la propuesta no recupera la inversión: replantee costos o alcance.',
          `Simulación de ${mc.n} iteraciones con semilla ${mc.semilla}: el mismo resultado se reproduce en el EXE, el HTML y el Excel 08.`], datos: { ...mc, moneda: P.moneda } }; }
  }
  // ── C1 Plan de control
  {
    const ct = (T.Control ?? []) as unknown as ControlIn[];
    if (!ct.length) R.C1 = pend('C1', 'Control'); else { const pc = planControl(ct);
      R.C1 = { id: 'C1', estado: pc.completitud === 100 ? 'listo' : 'revision', resumen: `${pc.filas.length} controles · ${f2(pc.completitud, 0)} % completos`, decision: [pc.completitud === 100 ? 'Cada indicador tiene responsable, umbral y reacción: el plan es operable.' : 'Complete responsable, umbral y reacción en todos los controles.'], datos: pc }; }
  }
  // ── C2 Fase II
  if (!f2m.length) R.C2 = { id: 'C2', estado: 'pendiente', resumen: 'Sin mediciones de fase II.', decision: ['Cargue mediciones posteriores a la mejora con fase = II.'], datos: null };
  else if (!carta || !carta.ok) R.C2 = { id: 'C2', estado: 'error', resumen: 'La carta de fase I no es calculable.', decision: [], datos: null };
  else {
    let pts: { etiqueta: string; valor: number; fuera: boolean }[] = [];
    if (carta.tipo === 'P') { const pb = carta.extra.pBar; pts = f2m.map(m => { const n = m.unidades as number, p = (m.casos as number) / n, s = Math.sqrt(pb * (1 - pb) / n); return { etiqueta: String(m.subgrupo), valor: p, fuera: p > Math.min(1, pb + 3 * s) || p < Math.max(0, pb - 3 * s), lic: Math.max(0, pb - 3 * s), lsc: Math.min(1, pb + 3 * s), lc: pb }; }); }
    else { const p0 = carta.puntos[0]; pts = f2m.map(m => ({ etiqueta: String(m.subgrupo), valor: m.valor as number, fuera: (m.valor as number) > p0.lsc || (m.valor as number) < p0.lic, lic: p0.lic, lsc: p0.lsc, lc: p0.lc })); }
    const delta = Y2! - Y0!; const favorable = mayor ? delta > 0 : delta < 0; const cumpleMeta = meta === null ? null : mayor ? Y2! >= meta : Y2! <= meta;
    R.C2 = { id: 'C2', estado: favorable && cumpleMeta ? 'listo' : 'revision', resumen: `Y: ${f2(Y0!)} → ${f2(Y2!)} ${unidad} (δ = ${delta >= 0 ? '+' : ''}${f2(delta)} ${esProp ? 'pp' : unidad}) · ${pts.filter(p => p.fuera).length}/${pts.length} puntos fuera de los límites de la fase I`,
      decision: [favorable ? 'El cambio va en la dirección deseada: la mejora se refleja en el indicador.' : 'El cambio no va en la dirección deseada: revise la implantación.',
        cumpleMeta ? 'Se alcanza la meta: establezca nuevos límites con los datos de fase II como nueva línea base.' : 'Aún no se alcanza la meta: mantenga el plan de control y la reacción definida.',
        `Naturaleza de fase II: ${P.naturaleza_fase2 ?? 'no declarada'}${P.naturaleza_fase2 === 'SIMULADO' ? ' — requiere confirmación con datos reales.' : ''}`], datos: { fase1: carta, fase2: pts, Y0, Y2, delta } };
  }
  for (const r of Object.values(R)) Object.assign(r, semaforo(r, P));
  return R;
}

/** Semáforo del HALLAZGO de cada herramienta: verde = bien, amarillo = atención, rojo = crítico, gris = sin datos. */
function semaforo(r: Resultado, P: Registro): { semaforo: Semaforo; veredicto: string } {
  if (r.estado === 'pendiente' || !r.datos) return { semaforo: 'sin_datos', veredicto: 'Falta información' };
  if (r.estado === 'error') return { semaforo: 'critico', veredicto: 'Datos con problemas' };
  const d = r.datos; const mayor = P.sentido !== 'menor_es_mejor';
  switch (r.id) {
    case 'M1': { const k = d.puntos.length, s = d.fuera + d.rachas; return s === 0 ? { semaforo: 'bien', veredicto: 'Proceso estable' } : s / k <= 0.1 ? { semaforo: 'atencion', veredicto: 'Señales aisladas' } : { semaforo: 'critico', veredicto: 'Proceso inestable' }; }
    case 'M2': {
      if (d.dpmo !== undefined) { const m = Number(P.meta); const ok = mayor ? d.yPct >= m : d.yPct <= m; const cerca = Math.abs(m - d.yPct) <= Math.abs(m) * 0.1;
        return ok ? { semaforo: 'bien', veredicto: 'Cumple la meta' } : cerca ? { semaforo: 'atencion', veredicto: 'Cerca de la meta' } : { semaforo: 'critico', veredicto: 'Lejos de la meta' }; }
      const k = d.cpk ?? d.ppk ?? 0; return k >= 1.33 ? { semaforo: 'bien', veredicto: 'Proceso capaz' } : k >= 1 ? { semaforo: 'atencion', veredicto: 'Capacidad marginal' } : { semaforo: 'critico', veredicto: 'Proceso no capaz' }; }
    case 'M3': { if (!Array.isArray(d) || d[0]?.p === undefined) return { semaforo: 'bien', veredicto: 'Estratos comparados' };
      const ps = d.map((e: any) => e.p); const dif = Math.max(...ps) - Math.min(...ps); return dif > 0.05 ? { semaforo: 'atencion', veredicto: 'Estratos muy distintos' } : { semaforo: 'bien', veredicto: 'Estratos similares' }; }
    case 'A3': return d.some((x: any) => x.critico) ? { semaforo: 'critico', veredicto: 'Riesgos críticos' } : { semaforo: 'bien', veredicto: 'Riesgo controlado' };
    case 'I1': return d.empate ? { semaforo: 'atencion', veredicto: 'Empate: decidir' } : { semaforo: 'bien', veredicto: 'Alternativa elegida' };
    case 'I2': return d.A <= 0 || d.VAN <= 0 ? { semaforo: 'critico', veredicto: 'No es rentable' } : { semaforo: 'bien', veredicto: 'Rentable' };
    case 'I3': return d.probVAN >= 0.9 ? { semaforo: 'bien', veredicto: 'Ahorro robusto' } : d.probVAN >= 0.6 ? { semaforo: 'atencion', veredicto: 'Ahorro incierto' } : { semaforo: 'critico', veredicto: 'Ahorro improbable' };
    case 'C1': return d.completitud === 100 ? { semaforo: 'bien', veredicto: 'Plan operable' } : { semaforo: 'atencion', veredicto: 'Plan incompleto' };
    case 'C2': { const fav = mayor ? d.delta > 0 : d.delta < 0; const meta = Number(P.meta); const ok = mayor ? d.Y2 >= meta : d.Y2 <= meta;
      return fav && ok ? { semaforo: 'bien', veredicto: 'Mejora lograda' } : fav ? { semaforo: 'atencion', veredicto: 'Mejora parcial' } : { semaforo: 'critico', veredicto: 'Sin mejora' }; }
    case 'C3': return d.filas.some((x: any) => x.npr1 >= 200) ? { semaforo: 'atencion', veredicto: 'Riesgo residual alto' } : { semaforo: 'bien', veredicto: 'Riesgo reducido' };
    case 'D1': return r.estado === 'listo' ? { semaforo: 'bien', veredicto: 'Acta completa' } : { semaforo: 'atencion', veredicto: 'Acta incompleta' };
    default: return r.estado === 'listo' ? { semaforo: 'bien', veredicto: 'Completo' } : { semaforo: 'atencion', veredicto: 'Revisar' };
  }
}
