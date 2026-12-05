// Herramientas de MEDIR (y base de CONTROLAR): cartas de control, desempeño y capacidad, estratificación.
import { CONST_SPC, desvEst, media, phi, phiInv } from './estadistica';

export interface NoCalculable { ok: false; motivo: string }
export interface Punto { etiqueta: string; valor: number; lic: number; lc: number; lsc: number; fuera: boolean; racha: boolean; n?: number; d?: number }
export interface Carta { ok: true; tipo: 'P' | 'X̄–R' | 'I–MR'; titulo: string; unidad: string; puntos: Punto[]; secundaria?: { titulo: string; puntos: Punto[] };
  fuera: number; rachas: number; estable: boolean; extra: Record<string, number> }

/** Regla 2 (Western Electric): 8 puntos consecutivos del mismo lado de la línea central. Marca el 8.º y siguientes. */
function marcarRachas(p: Punto[]) {
  let lado = 0, cuenta = 0;
  for (const x of p) {
    const s = Math.sign(x.valor - x.lc); if (s === 0) { lado = 0; cuenta = 0; continue; }
    if (s === lado) cuenta++; else { lado = s; cuenta = 1; }
    x.racha = cuenta >= 8;
  }
}
const resumen = (p: Punto[]) => ({ fuera: p.filter(x => x.fuera).length, rachas: p.filter(x => x.racha).length });

// ───── Carta P ─────
export interface Subgrupo { etiqueta: string; n: number; d: number }
export function cartaP(sub: Subgrupo[]): Carta | NoCalculable {
  if (sub.length < 2) return { ok: false, motivo: 'Se requieren al menos 2 subgrupos con unidades y casos.' };
  for (const s of sub) if (!Number.isInteger(s.n) || !Number.isInteger(s.d) || s.n <= 0 || s.d < 0 || s.d > s.n)
    return { ok: false, motivo: `Subgrupo ${s.etiqueta}: conteos inválidos (n=${s.n}, d=${s.d}).` };
  const N = sub.reduce((a, s) => a + s.n, 0), Dt = sub.reduce((a, s) => a + s.d, 0), pb = Dt / N;
  const puntos: Punto[] = sub.map(s => {
    const sg = Math.sqrt(pb * (1 - pb) / s.n), lic = Math.max(0, pb - 3 * sg), lsc = Math.min(1, pb + 3 * sg), p = s.d / s.n;
    return { etiqueta: s.etiqueta, valor: p, lic, lc: pb, lsc, fuera: p < lic || p > lsc, racha: false, n: s.n, d: s.d };
  });
  marcarRachas(puntos); const r = resumen(puntos);
  return { ok: true, tipo: 'P', titulo: 'Carta P — proporción de casos por subgrupo', unidad: 'proporción', puntos, ...r, estable: r.fuera + r.rachas === 0,
    extra: { pBar: pb, mediaSimple: sub.reduce((a, s) => a + s.d / s.n, 0) / sub.length, N, D: Dt, k: sub.length } };
}

// ───── Carta X̄–R (subgrupos racionales de tamaño constante 2..10) ─────
export function cartaXR(grupos: { etiqueta: string; x: number[] }[]): Carta | NoCalculable {
  if (grupos.length < 2) return { ok: false, motivo: 'Se requieren al menos 2 subgrupos.' };
  const n = grupos[0].x.length;
  if (grupos.some(g => g.x.length !== n)) return { ok: false, motivo: 'Los subgrupos deben tener el mismo tamaño para X̄–R.' };
  const k = CONST_SPC[n]; if (!k) return { ok: false, motivo: `Tamaño de subgrupo n=${n} fuera del rango tabulado (2–10).` };
  const xb = grupos.map(g => media(g.x)), R = grupos.map(g => Math.max(...g.x) - Math.min(...g.x));
  const xbb = media(xb), Rb = media(R);
  const pX: Punto[] = grupos.map((g, i) => { const lic = xbb - k.A2 * Rb, lsc = xbb + k.A2 * Rb; return { etiqueta: g.etiqueta, valor: xb[i], lic, lc: xbb, lsc, fuera: xb[i] < lic || xb[i] > lsc, racha: false, n }; });
  const pR: Punto[] = grupos.map((g, i) => { const lic = k.D3 * Rb, lsc = k.D4 * Rb; return { etiqueta: g.etiqueta, valor: R[i], lic, lc: Rb, lsc, fuera: R[i] < lic || R[i] > lsc, racha: false, n }; });
  marcarRachas(pX); const r1 = resumen(pX), r2 = resumen(pR);
  return { ok: true, tipo: 'X̄–R', titulo: 'Carta X̄ — media del subgrupo', unidad: 'unidad de Y', puntos: pX, secundaria: { titulo: 'Carta R — rango del subgrupo', puntos: pR },
    fuera: r1.fuera + r2.fuera, rachas: r1.rachas, estable: r1.fuera + r2.fuera + r1.rachas === 0,
    extra: { n, xbb, Rb, A2: k.A2, D3: k.D3, D4: k.D4, d2: k.d2, sigmaDentro: Rb / k.d2, k: grupos.length } };
}

// ───── Carta I–MR (observaciones individuales) ─────
export function cartaIMR(obs: { etiqueta: string; x: number }[]): Carta | NoCalculable {
  if (obs.length < 3) return { ok: false, motivo: 'Se requieren al menos 3 observaciones individuales ordenadas.' };
  const x = obs.map(o => o.x), MR = x.slice(1).map((v, i) => Math.abs(v - x[i]));
  const xb = media(x), MRb = media(MR), E2 = 2.66, D4 = 3.267, d2 = 1.128;
  const pI: Punto[] = obs.map(o => { const lic = xb - E2 * MRb, lsc = xb + E2 * MRb; return { etiqueta: o.etiqueta, valor: o.x, lic, lc: xb, lsc, fuera: o.x < lic || o.x > lsc, racha: false }; });
  const pM: Punto[] = MR.map((m, i) => ({ etiqueta: obs[i + 1].etiqueta, valor: m, lic: 0, lc: MRb, lsc: D4 * MRb, fuera: m > D4 * MRb, racha: false }));
  marcarRachas(pI); const r1 = resumen(pI), r2 = resumen(pM);
  return { ok: true, tipo: 'I–MR', titulo: 'Carta I — valores individuales', unidad: 'unidad de Y', puntos: pI, secundaria: { titulo: 'Carta MR — rango móvil', puntos: pM },
    fuera: r1.fuera + r2.fuera, rachas: r1.rachas, estable: r1.fuera + r2.fuera + r1.rachas === 0, extra: { xb, MRb, E2, D4, d2, sigmaDentro: MRb / d2, k: obs.length } };
}

// ───── Desempeño para datos de proporción (DPU, DPMO, rendimiento, nivel sigma) ─────
export interface DesempenoProp { ok: true; N: number; casos: number; defectos: number; oportunidades: number; dpu: number; dpmo: number; rendimiento: number; zLargo: number | null; zCorto: number | null; yPct: number; nota?: string }
export function desempenoProporcion(N: number, casos: number, casoEs: 'conforme' | 'no_conforme', oportunidadesPorUnidad = 1): DesempenoProp | NoCalculable {
  if (!(N > 0)) return { ok: false, motivo: 'Sin unidades observadas: el desempeño no es calculable.' };
  const defectos = casoEs === 'conforme' ? N - casos : casos; const op = N * oportunidadesPorUnidad;
  const dpo = defectos / op, rend = 1 - dpo;
  const finito = rend > 0 && rend < 1; const zL = finito ? phiInv(rend) : null;
  return { ok: true, N, casos, defectos, oportunidades: op, dpu: defectos / N, dpmo: dpo * 1e6, rendimiento: rend, zLargo: zL, zCorto: zL === null ? null : zL + 1.5,
    yPct: casos / N * 100, nota: finito ? undefined : `Rendimiento observado de ${(rend * 100).toFixed(0)} %: el nivel Z no es finito; se informa el conteo y el tamaño de muestra.` };
}

// ───── Capacidad para datos continuos ─────
export interface Capacidad { ok: true; mu: number; sigmaDentro: number | null; sigmaGlobal: number; lie: number | null; lse: number | null; T: number | null;
  cp: number | null; cpk: number | null; pp: number | null; ppk: number | null; cpm: number | null; cpmk: number | null; ladoLimitante: string | null; ppmFuera: number | null; zBench: number | null; nota: string[] }
export function capacidad(x: number[], sigmaDentro: number | null, lie: number | null, lse: number | null, T: number | null): Capacidad | NoCalculable {
  if (x.length < 2) return { ok: false, motivo: 'Se requieren al menos 2 observaciones.' };
  if (lie === null && lse === null) return { ok: false, motivo: 'Sin límites de especificación (LIE/LSE) en la hoja Proyecto: la capacidad no es calculable. Configure al menos uno.' };
  if (lie !== null && lse !== null && lie >= lse) return { ok: false, motivo: 'LIE debe ser menor que LSE.' };
  const mu = media(x), sg = desvEst(x); const nota: string[] = [];
  if (!(sg > 0)) return { ok: false, motivo: 'Dispersión nula: los índices no son calculables.' };
  const ind = (s: number | null) => {
    if (s === null || !(s > 0)) return { c: null, ck: null, lado: null as string | null };
    const cpu = lse !== null ? (lse - mu) / (3 * s) : null, cpl = lie !== null ? (mu - lie) / (3 * s) : null;
    const c = lie !== null && lse !== null ? (lse - lie) / (6 * s) : null;
    const ck = Math.min(cpu ?? Infinity, cpl ?? Infinity); const lado = cpu !== null && (cpl === null || cpu <= cpl) ? 'superior (LSE)' : 'inferior (LIE)';
    return { c, ck, lado };
  };
  const w = ind(sigmaDentro), g = ind(sg);
  let cpm: number | null = null, cpmk: number | null = null;
  if (T !== null && lie !== null && lse !== null) { const tau = Math.sqrt((sigmaDentro ?? sg) ** 2 + (mu - T) ** 2); cpm = (lse - lie) / (6 * tau); cpmk = Math.min(lse - mu, mu - lie) / (3 * tau); }
  const pfuera = (lie !== null ? phi((lie - mu) / sg) : 0) + (lse !== null ? 1 - phi((lse - mu) / sg) : 0);
  if ((w.ck ?? g.ck ?? 0) < 0) nota.push('Cpk negativo: la media está fuera del intervalo de especificación.');
  if (sigmaDentro === null) nota.push('Sin σ dentro de subgrupos: Cp/Cpk se reportan con σ global (equivalen a Pp/Ppk).');
  return { ok: true, mu, sigmaDentro, sigmaGlobal: sg, lie, lse, T, cp: w.c ?? (sigmaDentro === null ? g.c : null), cpk: w.ck ?? (sigmaDentro === null ? g.ck : null),
    pp: g.c, ppk: g.ck, cpm, cpmk, ladoLimitante: w.lado ?? g.lado, ppmFuera: pfuera * 1e6, zBench: pfuera > 0 && pfuera < 1 ? phiInv(1 - pfuera) : null, nota };
}

/** Variante paramétrica (μ y σ conocidos) para comprobar fórmulas. */
export function indicesDesdeParametros(mu: number, s: number, lie: number, lse: number, T: number) {
  const tau = Math.sqrt(s * s + (mu - T) ** 2);
  return { cp: (lse - lie) / (6 * s), cpk: Math.min(lse - mu, mu - lie) / (3 * s), cpm: (lse - lie) / (6 * tau), cpmk: Math.min(lse - mu, mu - lie) / (3 * tau) };
}

// ───── Estratificación de una proporción ─────
export interface Estrato { estrato: string; subgrupos: number; N: number; D: number; p: number; participacion: number }
export function estratificar(filas: { estrato: string; n: number; d: number }[]): Estrato[] {
  const m = new Map<string, { k: number; N: number; D: number }>();
  for (const f of filas) { const e = m.get(f.estrato) ?? { k: 0, N: 0, D: 0 }; e.k++; e.N += f.n; e.D += f.d; m.set(f.estrato, e); }
  const NT = [...m.values()].reduce((a, e) => a + e.N, 0);
  return [...m.entries()].map(([estrato, e]) => ({ estrato, subgrupos: e.k, N: e.N, D: e.D, p: e.D / e.N, participacion: e.N / NT }));
}
export interface EstratoCont { estrato: string; n: number; media: number; desv: number; min: number; max: number }
export function estratificarCont(filas: { estrato: string; x: number }[]): EstratoCont[] {
  const m = new Map<string, number[]>(); for (const f of filas) m.set(f.estrato, [...(m.get(f.estrato) ?? []), f.x]);
  return [...m.entries()].map(([estrato, x]) => ({ estrato, n: x.length, media: media(x), desv: x.length > 1 ? desvEst(x) : 0, min: Math.min(...x), max: Math.max(...x) }));
}
