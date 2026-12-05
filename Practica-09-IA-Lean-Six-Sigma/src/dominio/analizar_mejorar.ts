// Herramientas de ANALIZAR, MEJORAR y CONTROLAR (funciones puras).

export interface CausaIn { categoria: string; causa: string; frecuencia: number; evidencia?: string | null }
export interface FilaPareto extends CausaIn { pct: number; acum: number; vital: boolean; rango: number }
export function pareto(c: CausaIn[]): { filas: FilaPareto[]; total: number } | { ok: false; motivo: string } {
  const total = c.reduce((a, x) => a + x.frecuencia, 0);
  if (!c.length || total <= 0) return { ok: false, motivo: 'Sin causas con frecuencia positiva.' };
  const ord = [...c].sort((a, b) => b.frecuencia - a.frecuencia);
  let acum = 0; const filas = ord.map((x, i) => { const prev = acum; const pct = x.frecuencia / total * 100; acum += pct; return { ...x, pct, acum, vital: prev < 80 - 1e-9, rango: i + 1 }; });
  return { filas, total };
}
export function ishikawa(c: CausaIn[]) {
  const total = c.reduce((a, x) => a + x.frecuencia, 0);
  const fam = ['Personas', 'Métodos', 'Máquinas', 'Materiales', 'Medición', 'Medio ambiente'].map(g => {
    const cs = c.filter(x => x.categoria === g); const F = cs.reduce((a, x) => a + x.frecuencia, 0);
    return { familia: g, causas: cs, F, pct: total > 0 ? F / total * 100 : 0 };
  });
  return { familias: fam, total, dominante: [...fam].sort((a, b) => b.F - a.F)[0] };
}

export interface AmefIn { funcion: string; modo_falla: string; efecto: string; causa: string; s: number; o: number; d: number; accion?: string | null; responsable?: string | null; s_post?: number | null; o_post?: number | null; d_post?: number | null }
export const UMBRAL_NPR = 200;
export function amef(f: AmefIn[]) {
  return f.map(x => {
    const npr = x.s * x.o * x.d; const tienePost = x.s_post != null && x.o_post != null && x.d_post != null;
    const npr1 = tienePost ? x.s_post! * x.o_post! * x.d_post! : null;
    return { ...x, npr, critico: npr >= UMBRAL_NPR || x.s >= 9, npr1, reduccion: npr1 === null ? null : (npr - npr1) / npr * 100 };
  }).sort((a, b) => b.npr - a.npr);
}

export interface AltIn { alternativa: string; causa_atacada?: string | null; impacto: number; factibilidad: number; costo: number; riesgo: number }
export interface Pesos { impacto: number; factibilidad: number; costo: number; riesgo: number }
export const PESOS_DEFECTO: Pesos = { impacto: 40, factibilidad: 25, costo: 20, riesgo: 15 };
export function priorizar(a: AltIn[], w: Pesos) {
  const W = w.impacto + w.factibilidad + w.costo + w.riesgo;
  if (!(W > 0)) return { ok: false as const, motivo: 'La suma de pesos debe ser positiva.' };
  const filas = a.map(x => { const P = (w.impacto * x.impacto + w.factibilidad * x.factibilidad + w.costo * x.costo + w.riesgo * x.riesgo) / W; return { ...x, P, Pn: (P - 1) / 4 * 100 }; })
    .sort((p, q) => q.P - p.P).map((x, i) => ({ ...x, rango: i + 1 }));
  return { ok: true as const, filas, W, empate: filas.length > 1 && Math.abs(filas[0].P - filas[1].P) < 1e-9 };
}

export interface EcoIn { concepto: string; categoria: string; monto_base?: number | null; monto_propuesto?: number | null; naturaleza: string; sustento?: string | null }
export interface Economia { CB: number; CP: number; CN: number; A: number; Apct: number; I0: number; h: number; n: number; r: number; VAN: number; ROI: number | null; PB: number | null; flujos: { t: number; flujo: number; descontado: number }[] }
export function economia(f: EcoIn[], horizonteMeses: number, tasaPct: number): Economia | { ok: false; motivo: string } {
  const op = f.filter(x => x.categoria === 'Costo operativo');
  if (!op.length) return { ok: false, motivo: 'Sin rubros de "Costo operativo" en la hoja Economia.' };
  const CB = op.reduce((a, x) => a + (x.monto_base ?? 0), 0), CP = op.reduce((a, x) => a + (x.monto_propuesto ?? 0), 0);
  const CN = f.filter(x => x.categoria === 'Costo recurrente nuevo').reduce((a, x) => a + (x.monto_propuesto ?? 0), 0);
  const I0 = f.filter(x => x.categoria === 'Inversión').reduce((a, x) => a + (x.monto_propuesto ?? 0), 0);
  const A = CB - CP - CN, r = tasaPct / 100, h = horizonteMeses, n = Math.ceil(h / 12);
  const flujos = Array.from({ length: n }, (_, i) => ({ t: i + 1, flujo: A, descontado: A / (1 + r) ** (i + 1) }));
  const VAN = -I0 + flujos.reduce((s, x) => s + x.descontado, 0);
  return { CB, CP, CN, A, Apct: CB > 0 ? A / CB * 100 : 0, I0, h, n, r, VAN, ROI: I0 > 0 ? (A * h / 12 - I0) / I0 * 100 : null, PB: A > 0 ? I0 / (A / 12) : null, flujos };
}

export interface ControlIn { indicador: string; formula: string; frecuencia: string; responsable: string; meta: string; umbral_alerta: string; reaccion: string }
export function planControl(f: ControlIn[]) {
  const campos: (keyof ControlIn)[] = ['indicador', 'formula', 'frecuencia', 'responsable', 'meta', 'umbral_alerta', 'reaccion'];
  const filas = f.map(x => ({ ...x, completo: campos.every(c => String(x[c] ?? '').trim() !== '') }));
  return { filas, completitud: filas.length ? filas.filter(x => x.completo).length / filas.length * 100 : 0 };
}

/** Generador pseudoaleatorio con semilla (mulberry32) para simulaciones reproducibles. */
export function rng(semilla: number) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
