import ExcelJS from 'exceljs';
import type { HojaCruda } from '../dominio/contrato05';
function valor(c: ExcelJS.CellValue): unknown {
  if (c instanceof Date) return c.toISOString().slice(0, 10);
  if (c && typeof c === 'object') {
    if ('result' in c) return (c as any).result;            // fórmula → valor calculado guardado
    if ('richText' in c) return (c as any).richText.map((t: any) => t.text).join('');
    if ('text' in c) return (c as any).text;                 // hipervínculo
    if ('error' in c) return null;
  }
  return c;
}
/** Lee todas las hojas: fila 1 = encabezados; omite filas totalmente vacías. */
export async function leerLibro(buf: ArrayBuffer): Promise<HojaCruda[]> {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
  return wb.worksheets.map(ws => {
    const enc = ((ws.getRow(1).values as ExcelJS.CellValue[]) ?? []).slice(1).map(v => String(valor(v) ?? ''));
    const filas: unknown[][] = [];
    for (let r = 2; r <= ws.rowCount; r++) {
      const vals = ((ws.getRow(r).values as ExcelJS.CellValue[]) ?? []).slice(1).map(valor);
      if (vals.every(v => v === null || v === undefined || v === '')) continue;
      while (vals.length < enc.length) vals.push(null); filas.push(vals);
    }
    return { nombre: ws.name, encabezados: enc, filas };
  });
}
export function descargar(nombre: string, datos: ArrayBuffer | Uint8Array, tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
  const url = URL.createObjectURL(new Blob([datos], { type: tipo })); const a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
