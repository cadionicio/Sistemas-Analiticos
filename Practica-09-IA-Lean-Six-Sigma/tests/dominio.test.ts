import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { cartaP, cartaXR, cartaIMR, desempenoProporcion, indicesDesdeParametros, capacidad } from '../src/dominio/medir';
import { phi, phiInv } from '../src/dominio/estadistica';
import { pareto, amef, priorizar, economia, PESOS_DEFECTO } from '../src/dominio/analizar_mejorar';
import { validar05 } from '../src/dominio/contrato05';
import { leerLibro } from '../src/infra/excel';
import { calcular } from '../src/dominio/motor';
import { leerBCRP } from '../src/infra/red';

describe('Estadística base', () => {
  it('Φ y Φ⁻¹ (referencias de tabla normal)', () => { expect(phi(1.96)).toBeCloseTo(0.975002, 5); expect(phiInv(0.975)).toBeCloseTo(1.959964, 5); expect(phiInv(0.95)).toBeCloseTo(1.644854, 5); });
});
describe('M1 Carta P', () => {
  const r: any = cartaP([{ etiqueta: 'A', n: 100, d: 2 }, { etiqueta: 'B', n: 200, d: 8 }]);
  it('caso sintético: centro 3,3333 %, LSC 8,7185 % y 7,1412 %, LIC 0', () => {
    expect(r.extra.pBar * 100).toBeCloseTo(3.3333, 4); expect(r.puntos[0].lsc * 100).toBeCloseTo(8.7185, 4); expect(r.puntos[1].lsc * 100).toBeCloseTo(7.1412, 4); expect(r.puntos[0].lic).toBe(0);
  });
  it('rechaza d > n y menos de 2 subgrupos', () => { expect(cartaP([{ etiqueta: 'x', n: 10, d: 11 }, { etiqueta: 'y', n: 5, d: 1 }]).ok).toBe(false); expect(cartaP([{ etiqueta: 'x', n: 10, d: 1 }]).ok).toBe(false); });
});
describe('M1 Cartas X̄–R e I–MR', () => {
  it('X̄–R n=2: límites con A2=1,880 y D4=3,267', () => {
    const r: any = cartaXR([{ etiqueta: '1', x: [10, 12] }, { etiqueta: '2', x: [11, 13] }, { etiqueta: '3', x: [9, 11] }]);
    expect(r.extra.xbb).toBeCloseTo(11, 9); expect(r.extra.Rb).toBeCloseTo(2, 9); expect(r.puntos[0].lsc).toBeCloseTo(11 + 1.88 * 2, 9); expect(r.secundaria.puntos[0].lsc).toBeCloseTo(3.267 * 2, 9);
  });
  it('I–MR: LSC = x̄ + 2,66·MR̄', () => { const r: any = cartaIMR([10, 12, 11, 13, 12].map((x, i) => ({ etiqueta: String(i), x }))); expect(r.extra.MRb).toBeCloseTo(1.5, 9); expect(r.puntos[0].lsc).toBeCloseTo(11.6 + 2.66 * 1.5, 9); });
  it('subgrupos de distinto tamaño se rechazan', () => expect(cartaXR([{ etiqueta: 'a', x: [1, 2] }, { etiqueta: 'b', x: [1, 2, 3] }]).ok).toBe(false));
});
describe('M2 Desempeño y capacidad', () => {
  it('80 unidades, 3 oportunidades, 12 defectos → DPMO 50.000, Z 1,6449 / 3,1449', () => { const d: any = desempenoProporcion(80, 12, 'no_conforme', 3); expect(d.dpmo).toBeCloseTo(50000, 6); expect(d.zLargo).toBeCloseTo(1.6449, 4); expect(d.zCorto).toBeCloseTo(3.1449, 4); });
  it('rendimiento 61,02 % (72/118) → 1,78 σ con desplazamiento', () => { const d: any = desempenoProporcion(118, 72, 'conforme'); expect(d.zCorto).toBeCloseTo(1.78, 2); });
  it('rendimiento 100 % → Z no finito con nota', () => { const d: any = desempenoProporcion(50, 0, 'no_conforme'); expect(d.zLargo).toBeNull(); expect(d.nota).toBeTruthy(); });
  it('LIE 90, LSE 110, μ 102, σ 2, T 100 → Cp 1,6667, Cpk 1,3333, Cpm 1,1785, Cpmk 0,9428', () => { const c = indicesDesdeParametros(102, 2, 90, 110, 100); expect(c.cp).toBeCloseTo(1.6667, 4); expect(c.cpk).toBeCloseTo(1.3333, 4); expect(c.cpm).toBeCloseTo(1.1785, 4); expect(c.cpmk).toBeCloseTo(0.9428, 4); });
  it('sin especificaciones: no calculable', () => expect(capacidad([1, 2, 3], 1, null, null, null).ok).toBe(false));
});
describe('Analizar y Mejorar', () => {
  it('Pareto: orden, acumulado y grupo vital', () => { const p: any = pareto([{ categoria: 'Métodos', causa: 'a', frecuencia: 50 }, { categoria: 'Métodos', causa: 'b', frecuencia: 30 }, { categoria: 'Métodos', causa: 'c', frecuencia: 20 }]);
    expect(p.filas.map((x: any) => x.acum)).toEqual([50, 80, 100]); expect(p.filas.map((x: any) => x.vital)).toEqual([true, true, false]); });
  it('AMEF: NPR = S·O·D, crítico si ≥ 200 o S ≥ 9, reducción', () => { const a = amef([{ funcion: 'f', modo_falla: 'm', efecto: 'e', causa: 'c', s: 9, o: 9, d: 9, s_post: 9, o_post: 3, d_post: 1 }]); expect(a[0].npr).toBe(729); expect(a[0].critico).toBe(true); expect(a[0].npr1).toBe(27); expect(a[0].reduccion).toBeCloseTo(96.296, 3); });
  it('Priorización ponderada 40/25/20/15', () => { const p: any = priorizar([{ alternativa: 'x', impacto: 5, factibilidad: 5, costo: 4, riesgo: 5 }, { alternativa: 'y', impacto: 3, factibilidad: 3, costo: 3, riesgo: 3 }], PESOS_DEFECTO); expect(p.filas[0].P).toBeCloseTo(4.8, 9); expect(p.filas[0].Pn).toBeCloseTo(95, 9); });
  it('Economía: ahorro, VAN y payback', () => { const e: any = economia([{ concepto: 'a', categoria: 'Costo operativo', monto_base: 1000, monto_propuesto: 400, naturaleza: 'PROYECTADO' }, { concepto: 'i', categoria: 'Inversión', monto_propuesto: 300, naturaleza: 'PROYECTADO' }], 24, 10);
    expect(e.A).toBe(600); expect(e.VAN).toBeCloseTo(-300 + 600 / 1.1 + 600 / 1.21, 6); expect(e.PB).toBeCloseTo(6, 9); expect(e.ROI).toBeCloseTo(300, 9); });
});
describe('Contrato Excel 05 y motor con la demostración UAP', async () => {
  const buf = readFileSync('src/recursos/05_Datos_de_Carga_para_Pruebas.xlsx'); const hojas = await leerLibro(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const v = validar05(hojas);
  it('el Excel 05 de demostración es válido (sin errores bloqueantes)', () => { expect(v.errores.filter(e => e.bloqueante)).toEqual([]); expect(v.tablas.Mediciones.length).toBe(24); });
  const R = calcular({ proyecto: v.proyecto!, tablas: v.tablas, lote: { id: 1, archivo: 'x', confirmado_en: '' } });
  it('línea base 9,00 % (1.905 / 21.175) con 12 subgrupos fuera de control', () => { expect(R.D1.datos.Y0).toBeCloseTo(1905 / 21175 * 100, 9); expect(R.M1.datos.fuera).toBe(12); expect(R.M1.estado).toBe('revision'); });
  it('ahorro anual S/ 111.084,44 = 48,23 % de S/ 230.310,18; inversión 37.070,40', () => { const e = R.I2.datos; expect(e.CB).toBeCloseTo(230310.18, 2); expect(e.A).toBeCloseTo(111084.44, 2); expect(e.Apct).toBeCloseTo(48.23, 2); expect(e.I0).toBeCloseTo(37070.4, 2); });
  it('AMEF: tres modos críticos con NPR 729; reducción a 27, 81 y 27', () => { expect(R.A3.datos.filter((x: any) => x.npr === 729).length).toBe(3); expect(R.C3.datos.t1).toBe(135); });
  it('Pareto: primera causa "inducción" (29) y todas las herramientas calculadas', () => { expect(R.A2.datos.filas[0].frecuencia).toBe(29); for (const id of ['D1','D2','D3','M1','M2','M3','A1','A2','A3','I1','I2','C1','C2','C3']) expect(['listo','revision']).toContain(R[id].estado); });
  it('Mediciones fuera de reglas se rechazan con fila y columna', () => {
    const h2 = hojas.map(h => h.nombre !== 'Mediciones' ? h : { ...h, filas: [...h.filas, [99, 'X', null, null, 10, 11, null, 'I'], [1, 'dup', null, null, 5, 1, null, 'I'], [30, 'Y', null, null, -1, 0, null, 'III']] });
    const v2 = validar05(h2); const e = v2.errores.filter(x => x.hoja === 'Mediciones');
    expect(v2.bloqueado).toBe(true); expect(e.map(x => x.columna)).toEqual(expect.arrayContaining(['casos', 'orden', 'unidades', 'fase']));
  });
  it('falta hoja obligatoria y LIE ≥ LSE', () => {
    const sinMed = validar05(hojas.filter(h => h.nombre !== 'Mediciones')); expect(sinMed.errores.some(e => e.motivo.includes('Mediciones') && e.bloqueante)).toBe(true);
    const h3 = hojas.map(h => h.nombre !== 'Proyecto' ? h : { ...h, filas: h.filas.map(f => f[0] === 'lie' ? ['lie', 10, ''] : f[0] === 'lse' ? ['lse', 5, ''] : f) });
    expect(validar05(h3).errores.some(e => e.columna === 'lie/lse')).toBe(true);
  });
});
describe('Tipo de cambio BCRP', () => {
  it('toma el último valor numérico e ignora n.d.', () => { const c = leerBCRP({ periods: [{ name: '27.Nov.26', values: ['3.482'] }, { name: '30.Nov.26', values: ['3.497'] }, { name: '01.Dic.26', values: ['n.d.'] }] }); expect(c.pen).toBe(3.497); expect(c.fechaDato).toBe('2026-11-30'); });
});
describe('Caso 2 — LAVACLIN (continuo, X̄–R) y corte 2', async () => {
  const leer = async (f: string) => { const b = readFileSync(f); return validar05(await leerLibro(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); };
  const v = await leer('src/recursos/05_Demo2_Lavanderia_LAVACLIN.xlsx');
  const R = calcular({ proyecto: v.proyecto!, tablas: v.tablas, lote: { id: 2, archivo: 'x', confirmado_en: '' } });
  it('valida sin errores bloqueantes (160 pesajes)', () => { expect(v.bloqueado).toBe(false); expect(v.tablas.Mediciones.length).toBe(160); });
  it('X̄–R con n = 8: LC 2 605,69, R̄ 1 819,96, límites 1 926,84 / 3 284,53, LSC_R 3 392,40', () => {
    const k = R.M1.datos; expect(k.tipo).toBe('X̄–R'); expect(k.extra.xbb).toBeCloseTo(2605.6875, 3); expect(k.extra.Rb).toBeCloseTo(1819.956, 3);
    expect(k.puntos[0].lic).toBeCloseTo(1926.8439, 3); expect(k.puntos[0].lsc).toBeCloseTo(3284.5311, 3); expect(k.secundaria.puntos[0].lsc).toBeCloseTo(3392.40, 1);
  });
  it('S2 = 1 683,96 queda bajo el LIC (única señal en X̄)', () => { const f = R.M1.datos.puntos.filter((p: any) => p.fuera); expect(f.map((p: any) => p.etiqueta)).toEqual(['S2']); expect(f[0].valor).toBeCloseTo(1683.96, 2); });
  it('σ dentro = R̄ / d₂ ≈ 639,25 y capacidad unilateral calculada', () => { expect(R.M2.datos.sigmaDentro).toBeCloseTo(639.25, 1); expect(R.M2.datos.cpk).not.toBeNull(); });
  it('herramientas sin hoja quedan en gris (AMEF y fase II)', () => { expect(R.A3.semaforo).toBe('sin_datos'); expect(R.C2.semaforo).toBe('sin_datos'); });
  it('corte 2 de la demostración UAP es válido y agrega 4 semanas', async () => { const c = await leer('src/recursos/05_Demo1_corte2_datos_nuevos.xlsx'); expect(c.bloqueado).toBe(false); expect(c.tablas.Mediciones.length).toBe(28); });
  it('archivo con errores: exactamente 4 bloqueantes', async () => { const e = await leer('src/recursos/05_PRUEBA_con_errores.xlsx'); expect(e.errores.filter(x => x.bloqueante).length).toBe(4); });
});
import { simular, triangular } from '../src/dominio/montecarlo';
describe('I3 Monte Carlo', () => {
  it('triangular respeta los extremos y la moda', () => { expect(triangular(0, 1, 2, 4)).toBe(1); expect(triangular(1, 1, 2, 4)).toBe(4); expect(triangular(1 / 3, 1, 2, 4)).toBeCloseTo(2, 9); });
  it('reproducible con la misma semilla y centrado en el ahorro estimado', () => {
    const a = simular(230310.18, 119225.74, 0, 37070.4, 1, 0.1), b = simular(230310.18, 119225.74, 0, 37070.4, 1, 0.1);
    expect(a.A.p50).toBe(b.A.p50); expect(a.A.p50).toBeGreaterThan(105000); expect(a.A.p50).toBeLessThan(117000); expect(a.probVAN).toBe(1);
    expect(a.histograma.reduce((s, h) => s + h.frec, 0)).toBe(5000);
  });
});
