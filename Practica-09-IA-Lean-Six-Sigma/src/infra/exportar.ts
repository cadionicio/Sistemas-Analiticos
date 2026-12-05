// Exportación de resultados: Excel 07 (globales) y Excel 08 (por etapa y herramienta), desde el MISMO corte que la pantalla.
import ExcelJS from 'exceljs';
import { HERRAMIENTAS, ETAPAS, ESTADOS } from '../dominio/catalogo';
import type { Corte, Resultado } from '../dominio/motor';
import type { ResultadoTC } from './red';

const AZUL = 'FF1F3B63';
const est = (e: string) => ESTADOS.find(x => x.id === e)?.nombre ?? e;
function titulo(ws: ExcelJS.Worksheet, t: string, sub: string) {
  ws.addRow([t]).font = { bold: true, size: 14, color: { argb: AZUL } }; ws.addRow([sub]).font = { italic: true, color: { argb: 'FF5B6475' } }; ws.addRow([]);
}
function encabezado(ws: ExcelJS.Worksheet, cols: string[]) {
  const r = ws.addRow(cols); r.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  r.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; c.alignment = { wrapText: true, vertical: 'middle' }; });
  return r.number;
}
const pie = (c: Corte) => `Proyecto ${c.proyecto.codigo} · Corte: lote #${c.lote.id} (${c.lote.archivo}) confirmado ${c.lote.confirmado_en} · Generado ${new Date().toISOString()}`;

export async function excel07(c: Corte, R: Record<string, Resultado>, tc: ResultadoTC | null): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook(); wb.creator = 'IA LEAN SIX SIGMA'; const P = c.proyecto;
  const ws = wb.addWorksheet('Resumen'); ws.columns = [{ width: 44 }, { width: 22 }, { width: 16 }, { width: 70 }];
  titulo(ws, '07 — Resultados del aplicativo IA LEAN SIX SIGMA', pie(c));
  encabezado(ws, ['Indicador', 'Valor', 'Unidad', 'Cálculo / naturaleza']);
  const add = (a: string, v: any, u: string, d: string, fmt?: string) => { const r = ws.addRow([a, v, u, d]); if (fmt) r.getCell(2).numFmt = fmt; r.getCell(4).alignment = { wrapText: true }; return r.number; };
  add('Organización', P.organizacion, '', ''); add('Proceso', P.proceso, '', ''); add('Indicador Y', P.y_nombre, String(P.y_unidad), String(P.sentido));
  const d1 = R.D1?.datos, i2 = R.I2?.datos, c2 = R.C2?.datos;
  const rY0 = add('Línea base Y₀ (fase I)', d1?.Y0 ?? null, String(P.y_unidad), `Mediciones fase I · ${P.naturaleza_datos}`, '0.00');
  const rMeta = add('Meta Y*', d1?.meta ?? null, String(P.y_unidad), 'Hoja Proyecto', '0.00');
  ws.addRow(['Brecha Δ = Y* − Y₀', { formula: `B${rMeta}-B${rY0}` }, P.y_tipo === 'proporcion' ? 'pp' : String(P.y_unidad), 'Fórmula Excel']).getCell(2).numFmt = '0.00';
  if (c2) { const r2 = add('Y después de la mejora (fase II)', c2.Y2, String(P.y_unidad), `Mediciones fase II · ${P.naturaleza_fase2 ?? ''}`, '0.00'); ws.addRow(['Cambio δ = Y_II − Y_I', { formula: `B${r2}-B${rY0}` }, 'pp', 'Fórmula Excel']).getCell(2).numFmt = '0.00'; }
  if (i2 && !('ok' in i2)) {
    ws.addRow([]); encabezado(ws, ['Evaluación económica', `Valor (${P.moneda})`, 'Unidad', 'Cálculo / naturaleza']);
    const rCB = add('Costo anual base C_B', i2.CB, `${P.moneda}/año`, 'Σ costos operativos base · PROYECTADO', '#,##0.00');
    const rCP = add('Costo anual propuesto C_P', i2.CP, `${P.moneda}/año`, 'Σ costos operativos propuestos · PROYECTADO', '#,##0.00');
    const rCN = add('Costos recurrentes nuevos C_N', i2.CN, `${P.moneda}/año`, 'Σ costos nuevos', '#,##0.00');
    const rA = ws.addRow(['Ahorro anual A = C_B − C_P − C_N', { formula: `B${rCB}-B${rCP}-B${rCN}`, result: i2.A }, `${P.moneda}/año`, 'Fórmula Excel']).number; ws.getCell(`B${rA}`).numFmt = '#,##0.00';
    ws.addRow(['Ahorro relativo A / C_B', { formula: `B${rA}/B${rCB}`, result: i2.Apct / 100 }, '%', 'Fórmula Excel']).getCell(2).numFmt = '0.00%';
    const rI = add('Inversión I₀', i2.I0, P.moneda as string, 'Hoja Economia (Inversión)', '#,##0.00');
    const rh = add('Horizonte h', i2.h, 'meses', 'Hoja Proyecto', '0');
    add('Tasa de descuento r', i2.r, '%', 'Hoja Proyecto', '0.00%');
    add('Valor actual neto VAN', i2.VAN, P.moneda as string, '−I₀ + Σ A/(1+r)^t', '#,##0.00');
    ws.addRow(['ROI = (A·h/12 − I₀)/I₀', { formula: `(B${rA}*B${rh}/12-B${rI})/B${rI}`, result: (i2.ROI ?? 0) / 100 }, '%', 'Fórmula Excel']).getCell(2).numFmt = '0.00%';
    ws.addRow(['Periodo de recuperación PB = I₀/(A/12)', { formula: `B${rI}/(B${rA}/12)`, result: i2.PB }, 'meses', 'Fórmula Excel']).getCell(2).numFmt = '0.0';
    if (tc?.vigente) {
      const rTC = add('Tipo de cambio TC', tc.vigente.pen, 'PEN por USD', `${tc.vigente.tipo} · ${tc.vigente.fuente} · dato ${tc.vigente.fechaDato} · consultado ${tc.consultado}`, '0.0000');
      ws.addRow(['Ahorro anual en USD = A / TC', { formula: `B${rA}/B${rTC}`, result: i2.A / tc.vigente.pen }, 'USD/año', 'Fórmula Excel']).getCell(2).numFmt = '#,##0.00';
    } else add('Tipo de cambio', 'No consultado', '', 'Sin conexión al generar el reporte; el ahorro se informa en la moneda del proyecto.');
  }
  ws.addRow([]); encabezado(ws, ['Herramienta', 'Etapa', 'Estado', 'Resultado']);
  for (const h of HERRAMIENTAS) { const r = R[h.id]; const row = ws.addRow([`${h.id} · ${h.nombre}`, ETAPAS.find(e => e.id === h.etapa)!.nombre, est(r?.estado ?? 'pendiente'), r?.resumen ?? '']); row.getCell(4).alignment = { wrapText: true }; }
  // Hoja de estados por etapa
  const we = wb.addWorksheet('Avance_DMAIC'); we.columns = [{ width: 14 }, { width: 12 }, { width: 12 }, { width: 18 }, { width: 14 }];
  titulo(we, 'Avance por etapa', pie(c)); const h0 = encabezado(we, ['Etapa', 'Herramientas', 'Listas', 'Requiere revisión', 'Por completar']);
  for (const e of ETAPAS) { const hs = HERRAMIENTAS.filter(h => h.etapa === e.id); const n = (s: string) => hs.filter(h => R[h.id]?.estado === s).length; we.addRow([e.nombre, hs.length, n('listo'), n('revision'), n('pendiente') + n('error')]); }
  we.addRow(['Total', { formula: `SUM(B${h0 + 1}:B${h0 + 5})` }, { formula: `SUM(C${h0 + 1}:C${h0 + 5})` }, { formula: `SUM(D${h0 + 1}:D${h0 + 5})` }, { formula: `SUM(E${h0 + 1}:E${h0 + 5})` }]).font = { bold: true };
  return await wb.xlsx.writeBuffer() as ArrayBuffer;
}

/** Excel 08: una hoja por herramienta con pregunta, estado, decisión, variables, fórmulas (LaTeX) y datos calculados. */
export async function excel08(c: Corte, R: Record<string, Resultado>): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook(); wb.creator = 'IA LEAN SIX SIGMA';
  const idx = wb.addWorksheet('Indice'); idx.columns = [{ width: 8 }, { width: 12 }, { width: 50 }, { width: 18 }, { width: 90 }];
  titulo(idx, '08 — Resultados por etapa y herramienta Lean Six Sigma', pie(c)); encabezado(idx, ['Id', 'Etapa', 'Herramienta', 'Estado', 'Resultado']);
  for (const h of HERRAMIENTAS) idx.addRow([h.id, ETAPAS.find(e => e.id === h.etapa)!.nombre, h.nombre, est(R[h.id]?.estado ?? 'pendiente'), R[h.id]?.resumen ?? '']);
  for (const h of HERRAMIENTAS) {
    const r = R[h.id]; const ws = wb.addWorksheet(`${h.id}`); ws.columns = [{ width: 30 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }];
    titulo(ws, `${h.id} · ${h.nombre} (${ETAPAS.find(e => e.id === h.etapa)!.nombre})`, pie(c));
    const kv = (k: string, v: string) => { const x = ws.addRow([k, v]); x.getCell(1).font = { bold: true }; ws.mergeCells(x.number, 2, x.number, 8); x.getCell(2).alignment = { wrapText: true }; };
    kv('Pregunta', h.pregunta); kv('Datos requeridos', `${h.hojas.join(', ')} — ${h.condiciones}`); kv('Estado', est(r?.estado ?? 'pendiente')); kv('Resultado', r?.resumen ?? ''); (r?.decision ?? []).forEach((d, i) => kv(i ? '' : 'Para decidir', d));
    ws.addRow([]); encabezado(ws, ['Símbolo (LaTeX)', 'Nombre', 'Significado', '', '', 'Unidad']);
    for (const v of h.variables) { const x = ws.addRow([v.simbolo, v.nombre, v.significado, '', '', v.unidad]); ws.mergeCells(x.number, 3, x.number, 5); x.getCell(3).alignment = { wrapText: true }; }
    ws.addRow([]); encabezado(ws, ['Fórmula', 'Expresión LaTeX', '', '', '', 'Lectura']);
    for (const f of h.formulas) { const x = ws.addRow([f.nombre, f.tex, '', '', '', f.lectura]); ws.mergeCells(x.number, 2, x.number, 5); x.getCell(2).font = { name: 'Consolas', size: 9 }; x.getCell(6).alignment = { wrapText: true }; }
    ws.addRow([]); tablaDatos(ws, h.id, r);
  }
  return await wb.xlsx.writeBuffer() as ArrayBuffer;
}

function tablaDatos(ws: ExcelJS.Worksheet, id: string, r: Resultado | undefined) {
  const d = r?.datos; if (!d) { ws.addRow(['Sin datos calculados.']); return; }
  const tabla = (cols: string[], filas: any[][], fmts: (string | undefined)[] = []) => {
    const h = encabezado(ws, cols); filas.forEach(f => { const x = ws.addRow(f); fmts.forEach((m, i) => { if (m) x.getCell(i + 1).numFmt = m; }); }); return h;
  };
  const pct = '0.0000%';
  switch (id) {
    case 'D1': tabla(['Concepto', 'Valor'], [['Completitud del acta (%)', d.comp / 100], ['Línea base Y₀', d.Y0], ['Meta Y*', d.meta], ['Brecha Δ', d.brecha], ['Beneficio anual B', d.B], ['Inversión I₀', d.I0], ['Horizonte h (meses)', d.h], ['Beneficio neto BN', d.BN], ['Payback PB (meses)', d.PB]]); break;
    case 'D2': tabla(['Proveedor (S)', 'Entrada (I)', 'Proceso (P)', 'Salida (O)', 'Cliente (C)'], Array.from({ length: Math.max(...Object.values(d).map((v: any) => v.length)) }, (_, i) => [d.Proveedor[i], d.Entrada[i], d.Proceso[i] ? `${i + 1}. ${d.Proceso[i]}` : '', d.Salida[i], d.Cliente[i]])); break;
    case 'D3': tabla(['VOC', 'Necesidad', 'CTQ', 'Indicador', 'Unidad', 'Especificación', 'Kano'], d.filas.map((x: any) => [x.voz_cliente, x.necesidad, x.ctq, x.indicador, x.unidad, x.especificacion, x.kano])); break;
    case 'M1': case 'C2': {
      const k = id === 'M1' ? d : d.fase1;
      if (k.tipo === 'P') tabla(['Subgrupo', 'n_i', 'd_i', 'p_i', 'LIC_i', 'LC (p̄)', 'LSC_i', 'Señal'], k.puntos.map((p: any) => [p.etiqueta, p.n, p.d, p.valor, p.lic, p.lc, p.lsc, p.fuera ? 'Fuera de límites' : p.racha ? 'Racha (R2)' : 'Dentro']), [, , , pct, pct, pct, pct]);
      else { tabla(['Subgrupo', 'Valor', 'LIC', 'LC', 'LSC', 'Señal'], k.puntos.map((p: any) => [p.etiqueta, p.valor, p.lic, p.lc, p.lsc, p.fuera ? 'Fuera' : p.racha ? 'Racha' : 'Dentro'])); if (k.secundaria) { ws.addRow([]); ws.addRow([k.secundaria.titulo]).font = { bold: true }; tabla(['Subgrupo', 'Valor', 'LIC', 'LC', 'LSC', 'Señal'], k.secundaria.puntos.map((p: any) => [p.etiqueta, p.valor, p.lic, p.lc, p.lsc, p.fuera ? 'Fuera' : 'Dentro'])); } }
      if (id === 'C2') { ws.addRow([]); ws.addRow(['Fase II comparada con límites de la fase I']).font = { bold: true }; tabla(['Subgrupo', 'Valor', 'LIC_I', 'LC_I', 'LSC_I', 'Señal'], d.fase2.map((p: any) => [p.etiqueta, p.valor, p.lic, p.lc, p.lsc, p.fuera ? 'Señal de cambio' : 'Dentro']), k.tipo === 'P' ? [, pct, pct, pct, pct] : []); }
      ws.addRow([]); tabla(['Parámetro', 'Valor'], Object.entries(k.extra).map(([a, b]) => [a, b])); break; }
    case 'M2': tabla(['Parámetro', 'Valor'], Object.entries(d).filter(([, v]) => typeof v === 'number' || v === null).map(([a, b]) => [a, b])); break;
    case 'M3': tabla(Object.keys(d[0]), d.map((x: any) => Object.values(x))); break;
    case 'A1': tabla(['Familia (6M)', 'Causa', 'Frecuencia f_k', 'F_g familia', '% familia'], d.familias.flatMap((g: any) => g.causas.length ? g.causas.map((x: any, i: number) => [g.familia, x.causa, x.frecuencia, i ? null : g.F, i ? null : g.pct / 100]) : [[g.familia, '(sin causas)', 0, 0, 0]]), [, , , , '0.0%']); break;
    case 'A2': tabla(['Rango', 'Causa', 'Familia', 'f_k', '%_k', 'Acumulado A_k', 'Vital'], d.filas.map((x: any) => [x.rango, x.causa, x.categoria, x.frecuencia, x.pct / 100, x.acum / 100, x.vital ? 'Sí' : 'No']), [, , , , '0.0%', '0.0%']); break;
    case 'A3': tabla(['Función', 'Modo de falla', 'Efecto', 'Causa', 'S', 'O', 'D', 'NPR', 'Crítico'], d.map((x: any) => [x.funcion, x.modo_falla, x.efecto, x.causa, x.s, x.o, x.d, x.npr, x.critico ? 'Sí' : 'No'])); break;
    case 'C3': tabla(['Modo de falla', 'NPR₀', 'S₁', 'O₁', 'D₁', 'NPR₁', 'Reducción R%'], d.filas.map((x: any) => [x.modo_falla, x.npr, x.s_post, x.o_post, x.d_post, x.npr1, x.reduccion / 100]), [, , , , , , '0.0%']); break;
    case 'I1': tabla(['Rango', 'Alternativa', 'Causa atacada', 'Impacto', 'Factibilidad', 'Costo', 'Riesgo', 'P_a', 'P%_a'], d.filas.map((x: any) => [x.rango, x.alternativa, x.causa_atacada, x.impacto, x.factibilidad, x.costo, x.riesgo, x.P, x.Pn / 100]), [, , , , , , , '0.00', '0.0%']); ws.addRow([]); tabla(['Peso', 'w_j (%)'], Object.entries(d.w)); break;
    case 'I2': tabla(['Concepto', 'Categoría', 'Base', 'Propuesto', 'Naturaleza', 'Sustento'], d.eco.map((x: any) => [x.concepto, x.categoria, x.monto_base, x.monto_propuesto, x.naturaleza, x.sustento]), [, , '#,##0.00', '#,##0.00']); ws.addRow([]); tabla(['Año t', 'Flujo A', 'Descontado A/(1+r)^t'], d.flujos.map((f: any) => [f.t, f.flujo, f.descontado]), [, '#,##0.00', '#,##0.00']); break;
    case 'I3': tabla(['Indicador', 'P5', 'P50', 'P95', 'Media'], [['Ahorro anual A', d.A.p5, d.A.p50, d.A.p95, d.A.media], ['VAN', d.VAN.p5, d.VAN.p50, d.VAN.p95, d.VAN.media]], [, '#,##0', '#,##0', '#,##0', '#,##0']); ws.addRow([]); tabla(['Parámetro', 'Valor'], [['Iteraciones', d.n], ['Semilla', d.semilla], ['Pr(VAN>0)', d.probVAN], ['Pr(ahorro>0)', d.probAhorro], ['Pr(cumplir meta)', d.pMeta ?? 'No aplica']]); ws.addRow([]); tabla(['Desde', 'Hasta', 'Iteraciones'], d.histograma.map((h: any) => [h.desde, h.hasta, h.frec]), ['#,##0', '#,##0']); break;
    case 'C1': tabla(['Indicador', 'Fórmula', 'Frecuencia', 'Responsable', 'Meta', 'Umbral', 'Reacción', 'Completo'], d.filas.map((x: any) => [x.indicador, x.formula, x.frecuencia, x.responsable, x.meta, x.umbral_alerta, x.reaccion, x.completo ? 'Sí' : 'No'])); break;
  }
}
