// Simulación Monte Carlo del escenario de mejora (capacidad estocástico-predictiva).
// Cada costo propuesto varía según una distribución triangular (mín, moda, máx) y la base según otra más estrecha;
// se obtienen percentiles del ahorro y del VAN y la probabilidad de VAN > 0. Semilla fija = resultados reproducibles.
import { rng } from './analizar_mejorar';

export interface ParamMC { iteraciones: number; semilla: number; varPropuesto: number; varBase: number; varInversion: number }
export const MC_DEFECTO: ParamMC = { iteraciones: 5000, semilla: 2026, varPropuesto: 0.15, varBase: 0.05, varInversion: 0.10 };

/** Muestra de una triangular(a, c, b) por transformada inversa. */
export function triangular(u: number, a: number, c: number, b: number) {
  if (b <= a) return c; const f = (c - a) / (b - a);
  return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c));
}
export const percentil = (orden: number[], q: number) => { const i = (orden.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return orden[lo] + (orden[hi] - orden[lo]) * (i - lo); };

export interface ResultadoMC { n: number; semilla: number; A: { p5: number; p50: number; p95: number; media: number }; VAN: { p5: number; p50: number; p95: number; media: number }; probVAN: number; probAhorro: number; histograma: { desde: number; hasta: number; frec: number }[]; pMeta: number | null }

export function simular(CB: number, CP: number, CN: number, I0: number, anios: number, r: number, p: ParamMC = MC_DEFECTO, meta?: { D: number; N: number; metaPct: number; mayor: boolean } | null): ResultadoMC {
  const u = rng(p.semilla); const As: number[] = [], Vs: number[] = [];
  const fd = Array.from({ length: anios }, (_, t) => 1 / (1 + r) ** (t + 1)).reduce((a, b) => a + b, 0); // factor de anualidad
  for (let k = 0; k < p.iteraciones; k++) {
    const cb = triangular(u(), CB * (1 - p.varBase), CB, CB * (1 + p.varBase));
    const cp = triangular(u(), CP * (1 - p.varPropuesto), CP, CP * (1 + p.varPropuesto));
    const cn = triangular(u(), CN * (1 - p.varPropuesto), CN, CN * (1 + p.varPropuesto));
    const i0 = triangular(u(), I0 * (1 - p.varInversion), I0, I0 * (1 + p.varInversion));
    const A = cb - cp - cn; As.push(A); Vs.push(-i0 + A * fd);
  }
  const oa = [...As].sort((a, b) => a - b), ov = [...Vs].sort((a, b) => a - b); const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
  const k = 20, lo = oa[0], hi = oa[oa.length - 1], w = (hi - lo) / k || 1;
  const histograma = Array.from({ length: k }, (_, i) => ({ desde: lo + i * w, hasta: lo + (i + 1) * w, frec: 0 })); for (const a of As) histograma[Math.min(k - 1, Math.floor((a - lo) / w))].frec++;
  // Probabilidad de cumplir la meta con la fase II (proporción): p ~ Beta(D+1, N−D+1) por aproximación normal.
  let pMeta: number | null = null;
  if (meta && meta.N > 0) { const a = meta.D + 1, b = meta.N - meta.D + 1, m = a / (a + b), s = Math.sqrt(a * b / ((a + b) ** 2 * (a + b + 1))); let ok = 0;
    for (let i = 0; i < p.iteraciones; i++) { const z = Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); const pp = (m + s * z) * 100; if (meta.mayor ? pp >= meta.metaPct : pp <= meta.metaPct) ok++; } pMeta = ok / p.iteraciones; }
  return { n: p.iteraciones, semilla: p.semilla, A: { p5: percentil(oa, 0.05), p50: percentil(oa, 0.5), p95: percentil(oa, 0.95), media: media(As) }, VAN: { p5: percentil(ov, 0.05), p50: percentil(ov, 0.5), p95: percentil(ov, 0.95), media: media(Vs) },
    probVAN: Vs.filter(v => v > 0).length / Vs.length, probAhorro: As.filter(a => a > 0).length / As.length, histograma, pMeta };
}
