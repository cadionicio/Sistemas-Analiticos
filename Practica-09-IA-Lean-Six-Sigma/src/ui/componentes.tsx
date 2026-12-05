import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import katex from 'katex';
import { Chart, registerables, type ChartConfiguration } from 'chart.js';
import zoomPlugin from 'chartjs-plugin-zoom';
import type { Herramienta } from '../dominio/catalogo';
import type { Semaforo } from '../dominio/motor';
Chart.register(...registerables, zoomPlugin);
Chart.defaults.font.family = '"Segoe UI", Arial, sans-serif';
Chart.defaults.color = '#475467';
Chart.defaults.plugins.legend.labels.boxWidth = 14;

// ── Paleta: neutra + semáforo (el color solo comunica estado) ──
// Paleta de gráficos (accesible, distinguible en daltonismo común): azul, violeta, naranja, turquesa; el rojo y el ámbar solo marcan señales.
export const COL = { tinta: '#1d2939', serie: '#2563eb', serieSuave: '#bfdbfe', central: '#7c3aed', limite: '#f97316', antes: '#94a3b8', despues: '#0d9488', guia: '#98a2b3', bien: '#16a34a', atencion: '#d97706', critico: '#dc2626', marca: '#1e3a5f' };
export const SEM: Record<Semaforo, { txt: string; ico: string }> = {
  bien: { txt: 'Bien', ico: '●' }, atencion: { txt: 'Atención', ico: '▲' }, critico: { txt: 'Crítico', ico: '■' }, sin_datos: { txt: 'Sin datos', ico: '○' },
};

export function Tex({ tex, bloque = false }: { tex: string; bloque?: boolean }) {
  const html = katex.renderToString(tex, { output: 'mathml', throwOnError: false, displayMode: bloque });
  return <span class={bloque ? 'tex tex-bloque' : 'tex'} title={tex} dangerouslySetInnerHTML={{ __html: html }} />;
}
export const fmt = (x: number | null | undefined, d = 2) => x === null || x === undefined || !Number.isFinite(x) ? '—' : x.toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (x: number | null | undefined, d = 2) => x === null || x === undefined ? '—' : fmt(x * 100, d) + ' %';

/** Etiqueta de semáforo: color + icono + texto (nunca solo color). */
export function Sem({ s, txt }: { s: Semaforo; txt?: string }) { return <span class={`sem s-${s}`}><i>{SEM[s].ico}</i>{txt ?? SEM[s].txt}</span>; }
export function Punto({ s }: { s: Semaforo }) { return <span class={`punto s-${s}`} title={SEM[s].txt} aria-label={SEM[s].txt} />; }

/** Cifra grande + una línea de contexto; el semáforo va en el borde superior. */
export function Kpi({ titulo, valor, sub, s, simbolo }: { titulo: string; valor: string; sub?: string; s?: Semaforo; simbolo?: string }) {
  return <div class={`kpi ${s ? 'k-' + s : ''}`}><div class="kpi-t">{titulo}{simbolo && <span class="kpi-sim"> <Tex tex={simbolo} /></span>}</div><div class="kpi-v">{valor}</div>{sub && <div class="kpi-s">{sub}</div>}{s && <div class="kpi-sem"><Sem s={s} /></div>}</div>;
}

export function Plegable({ titulo, children, abierto = false, cuenta }: { titulo: string; children: ComponentChildren; abierto?: boolean; cuenta?: number }) {
  return <details class="plegable" open={abierto}><summary>{titulo}{cuenta !== undefined && <span class="cuenta">{cuenta}</span>}</summary><div class="plegable-c">{children}</div></details>;
}

export interface Col<T> { titulo: string; simbolo?: string; significado?: string; unidad?: string; valor: (f: T) => ComponentChildren; num?: boolean }
/** Tabla con lo justo: muestra `limite` filas y el resto detrás de «Ver N más». Leyenda de columnas plegada. */
export function Tabla<T>({ cols, filas, limite = 8, marca }: { cols: Col<T>[]; filas: T[]; limite?: number; marca?: (f: T) => Semaforo | undefined }) {
  const [todo, setTodo] = useState(false); const vis = todo ? filas : filas.slice(0, limite); const resto = filas.length - vis.length;
  const ley = cols.filter(c => c.significado);
  if (!filas.length) return <p class="vacio">Sin registros.</p>;
  return <div class="tabla">
    <div class="tabla-scroll"><table><thead><tr>{marca && <th class="col-sem" />}{cols.map(c => <th class={c.num ? 'num' : ''} title={c.significado ? `${c.titulo}: ${c.significado}${c.unidad ? ' [' + c.unidad + ']' : ''}` : undefined}>
      {c.simbolo ? <><Tex tex={c.simbolo} /><span class="th-n">{c.titulo}</span></> : c.titulo}</th>)}</tr></thead>
      <tbody>{vis.map(f => { const m = marca?.(f); return <tr class={m ? `f-${m}` : ''}>{marca && <td class="col-sem">{m && <Punto s={m} />}</td>}{cols.map(c => <td class={c.num ? 'num' : ''}>{c.valor(f)}</td>)}</tr>; })}</tbody></table></div>
    <div class="tabla-pie">{resto > 0 && <button class="enlace" onClick={() => setTodo(true)}>Ver {resto} más</button>}{todo && filas.length > limite && <button class="enlace" onClick={() => setTodo(false)}>Ver menos</button>}
      {ley.length > 0 && <details class="ley-cols"><summary>¿Qué significa cada columna?</summary><dl>{ley.map(c => <><dt>{c.simbolo ? <Tex tex={c.simbolo} /> : c.titulo}</dt><dd><b>{c.titulo}.</b> {c.significado}{c.unidad && <span class="tenue"> Unidad: {c.unidad}.</span>}</dd></>)}</dl></details>}</div>
  </div>;
}

/** Gráfico interactivo: leyenda en chips (pasar = resaltar, clic = ver solo esa serie), clic en un punto = detalle, arrastrar = ampliar.
 *  Las series sin nombre (label '') se agrupan con la serie anterior (p. ej., límite superior e inferior). */
export function Grafico({ config, alto = 300, nota, tabla, formato }: { config: ChartConfiguration; alto?: number; nota?: ComponentChildren; tabla?: ComponentChildren; formato?: (v: number) => string }) {
  const ref = useRef<HTMLCanvasElement>(null); const ch = useRef<Chart | null>(null);
  const [solo, setSolo] = useState<number | null>(null); const [sel, setSel] = useState<number | null>(null); const [zoom, setZoom] = useState(false);
  const ds = (config.data.datasets as any[]); const grupo = ds.map((_, i) => { let g = i; while (g > 0 && !ds[g].label) g--; return g; });
  const series = ds.map((d, i) => ({ i, label: d.label as string, color: (Array.isArray(d.borderColor) ? d.borderColor[0] : d.borderColor) ?? (Array.isArray(d.backgroundColor) ? d.backgroundColor[0] : d.backgroundColor) })).filter(x => x.label);
  const f = formato ?? ((v: number) => v.toLocaleString('es-PE', { maximumFractionDigits: 2 }));
  useEffect(() => {
    const c = new Chart(ref.current!, { ...config, data: JSON.parse(JSON.stringify(config.data)), options: { animation: false, maintainAspectRatio: false, responsive: true, interaction: { mode: 'index', intersect: false }, ...config.options,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: '#101828', padding: 10, callbacks: { label: (t: any) => t.dataset.label ? ` ${t.dataset.label}: ${f(t.parsed.y ?? t.parsed.x)}` : '' }, filter: (t: any) => !!t.dataset.label },
        zoom: { zoom: { drag: { enabled: true, backgroundColor: 'rgba(37,99,235,.12)', borderColor: '#2563eb', borderWidth: 1 }, mode: (config.options as any)?.indexAxis === 'y' ? 'y' : 'x', onZoomComplete: () => setZoom(true) } },
        ...(config.options as any)?.plugins, legend: { display: false } }, scales: ajustarEjes((config.options as any)?.scales) } as any });
    ch.current = c; setSolo(null); setSel(null); setZoom(false); return () => { c.destroy(); ch.current = null; };
  }, [JSON.stringify(config.data), JSON.stringify(config.options ?? {})]);
  const aplicar = (s: number | null, hover: number | null) => { const c = ch.current; if (!c) return;
    ds.forEach((d, i) => { c.setDatasetVisibility(i, s === null || grupo[i] === s); const m = c.getDatasetMeta(i); (m as any)._apagado = hover !== null && grupo[i] !== hover;
      const base = (c.data.datasets[i] as any); const fade = (x: any) => typeof x === 'string' ? tenue(x) : Array.isArray(x) ? x.map(tenue) : x;
      for (const k of ['borderColor', 'backgroundColor', 'pointBackgroundColor', 'pointBorderColor']) { base['_' + k] ??= base[k]; if (base['_' + k] !== undefined) base[k] = (m as any)._apagado ? fade(base['_' + k]) : base['_' + k]; } });
    c.update('none'); };
  const isolar = (i: number) => { const n = solo === i ? null : i; setSolo(n); aplicar(n, null); };
  const etiquetas = config.data.labels as any[];
  return <figure class="grafico">
    {series.length > 1 && <div class="g-series" role="group" aria-label="Series del gráfico">{series.map(s => <button class={`g-chip ${solo === s.i ? 'on' : solo !== null ? 'off' : ''}`} onMouseEnter={() => solo === null && aplicar(null, s.i)} onMouseLeave={() => solo === null && aplicar(null, null)} onClick={() => isolar(s.i)} title={solo === s.i ? 'Clic para ver todas' : 'Clic para ver solo esta serie'}>
      <i style={{ background: s.color }} />{s.label}</button>)}{solo !== null && <button class="enlace peq" onClick={() => { setSolo(null); aplicar(null, null); }}>Ver todas</button>}
      {zoom && <button class="enlace peq" onClick={() => { ch.current?.resetZoom(); setZoom(false); }}>Restablecer ampliación</button>}</div>}
    <div style={{ height: `${alto}px`, position: 'relative' }}><canvas ref={ref} role="img" aria-label="Gráfico" onClick={(e: any) => { const c = ch.current; if (!c) return; const el = c.getElementsAtEventForMode(e, 'index', { intersect: false }, true); if (el.length) setSel(el[0].index); }} /></div>
    {sel !== null && <div class="g-detalle"><b>{String(etiquetas?.[sel] ?? '')}</b>{ds.map((d, i) => d.label && ch.current?.isDatasetVisible(i) && d.data[sel] !== null && d.data[sel] !== undefined ? <span><i style={{ background: series.find(x => x.i === i)?.color }} />{d.label}: <b>{f(Number(d.data[sel]))}</b></span> : null)}<button class="enlace peq" onClick={() => setSel(null)}>Cerrar</button></div>}
    <figcaption>{nota}{nota ? ' ' : ''}<span class="g-ayuda">Pase el mouse para ver valores · clic en un punto para su detalle · clic en una serie para verla sola · arrastre para ampliar.</span></figcaption>
    {tabla && <details class="ver-tabla"><summary>Ver tabla de datos</summary>{tabla}</details>}</figure>;
}
const tenue = (c: string) => /^#[0-9a-f]{6}$/i.test(c) ? c + '30' : c;
function ajustarEjes(s: any) {
  if (!s) return undefined; const r: any = {};
  for (const [k, v] of Object.entries<any>(s)) r[k] = { grid: { color: '#eef0f3' }, ...v, ticks: { autoSkip: true, maxRotation: 0, autoSkipPadding: 12, ...(v?.ticks ?? {}) } };
  return r;
}

// ── Avisos temporales (abajo al centro, desaparecen solos) ──
type Aviso = { id: number; txt: string; s: Semaforo };
let emitir: ((a: Aviso) => void) | null = null; let sec = 0;
export function avisar(txt: string, s: Semaforo = 'bien') { emitir?.({ id: ++sec, txt, s }); }
export function Avisos() {
  const [l, setL] = useState<Aviso[]>([]);
  useEffect(() => { emitir = a => { setL([a]); setTimeout(() => setL(x => x.filter(y => y.id !== a.id)), 2600); }; return () => { emitir = null; }; }, []);
  return <div class="avisos" role="status" aria-live="polite">{l.map(a => <div class={`aviso s-${a.s}`}><Sem s={a.s} txt="" />{a.txt}</div>)}</div>;
}

export function FormulasPlegadas({ h }: { h: Herramienta }) {
  return <Plegable titulo="Fórmulas y variables" cuenta={h.formulas.length}>
    <div class="formulas">{h.formulas.map(f => <div class="formula"><div class="f-nom">{f.nombre}</div><Tex tex={f.tex} bloque />{f.lectura && <div class="tenue">{f.lectura}</div>}</div>)}</div>
    <table class="t-vars"><thead><tr><th>Símbolo</th><th>Variable</th><th>Significado</th><th>Unidad</th></tr></thead>
      <tbody>{h.variables.map(v => <tr><td><Tex tex={v.simbolo} /></td><td>{v.nombre}</td><td>{v.significado}</td><td class="tenue">{v.unidad}</td></tr>)}</tbody></table>
    <details class="latex-src"><summary>Ver código LaTeX</summary>{h.formulas.map(f => <code>{f.tex}</code>)}</details>
  </Plegable>;
}
