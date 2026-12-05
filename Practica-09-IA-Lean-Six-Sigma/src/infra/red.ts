// Tipo de cambio USD→PEN. Fuente oficial: BCRP, serie PD04640PD (TC Sistema bancario SBS, venta; referencia usada por SUNAT).
// Referencia de mercado: open.er-api.com (actualización diaria). Se muestran ambas con su fecha; la oficial es la que valoriza ahorros.
export interface Cotizacion { fuente: string; tipo: 'Oficial SBS (venta)' | 'Mercado (referencia)'; pen: number; fechaDato: string }
export interface ResultadoTC { cotizaciones: Cotizacion[]; fallas: string[]; consultado: string; vigente: Cotizacion | null }


async function obtenerJSON(url: string, ms: number): Promise<any> {
  if ((window as any).ialsNative?.red) {            // EXE: la consulta la hace el proceso principal (sin restricción CORS, lista blanca de hosts)
    const r = await (window as any).ialsNative.red(url, ms);
    if (r.error) throw new Error(r.error);
    if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
    return JSON.parse(r.cuerpo);
  }
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); }
  catch (e: any) { throw new Error(e.name === 'AbortError' ? 'tiempo de espera agotado' : (e.message === 'Failed to fetch' ? 'sin conexión o bloqueado por el navegador (CORS)' : e.message)); }
  finally { clearTimeout(t); }
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
const MES: Record<string, string> = { Ene: '01', Feb: '02', Mar: '03', Abr: '04', May: '05', Jun: '06', Jul: '07', Ago: '08', Set: '09', Sep: '09', Oct: '10', Nov: '11', Dic: '12' };
export function leerBCRP(j: any): Cotizacion {
  const per = (j?.periods ?? []).filter((p: any) => Number.isFinite(parseFloat(p.values?.[0])));
  if (!per.length) throw new Error('el BCRP no devolvió valores en el rango consultado');
  const u = per[per.length - 1]; const m = /^(\d{2})\.(\w{3})\.(\d{2})$/.exec(u.name);
  const fecha = m ? `20${m[3]}-${MES[m[2]] ?? '??'}-${m[1]}` : u.name;
  return { fuente: 'BCRP / SBS', tipo: 'Oficial SBS (venta)', pen: parseFloat(u.values[0]), fechaDato: fecha };
}
export async function tipoCambio(ms = 8000): Promise<ResultadoTC> {
  const hoy = new Date(); const desde = new Date(hoy.getTime() - 15 * 864e5);
  const fuentes: [string, string, (j: any) => Cotizacion][] = [
    ['BCRP / SBS', `https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PD04640PD/json/${iso(desde)}/${iso(hoy)}`, leerBCRP],
    ['open.er-api.com', 'https://open.er-api.com/v6/latest/USD', j => { if (!(j?.rates?.PEN > 0)) throw new Error('sin tasa PEN'); return { fuente: 'open.er-api.com', tipo: 'Mercado (referencia)', pen: j.rates.PEN, fechaDato: new Date(j.time_last_update_unix * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' }; }],
  ];
  const res = await Promise.allSettled(fuentes.map(async ([, url, leer]) => leer(await obtenerJSON(url, ms))));
  const cotizaciones: Cotizacion[] = []; const fallas: string[] = [];
  res.forEach((r, i) => r.status === 'fulfilled' ? cotizaciones.push(r.value) : fallas.push(`${fuentes[i][0]}: ${(r as PromiseRejectedResult).reason?.message}`));
  const vigente = cotizaciones.find(c => c.tipo.startsWith('Oficial')) ?? cotizaciones[0] ?? null;
  return { cotizaciones, fallas, consultado: new Date().toISOString(), vigente };
}
