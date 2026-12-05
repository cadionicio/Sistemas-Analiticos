// Asistente de IA generativa (Claude, API de Anthropic). La clave se descifra solo en memoria al momento de consultar.
// Se envía únicamente el resumen de la herramienta (sin datos personales). Sin clave o sin conexión, el sistema sigue operando.
export interface RespuestaIA { texto: string; modelo: string; tokens?: { entrada: number; salida: number } }
const URL_API = 'https://api.anthropic.com/v1/messages';
export const SISTEMA = 'Eres un asesor experto en Lean Six Sigma integrado en el sistema IA LEAN SIX SIGMA. Respondes en español, de forma breve (máximo 180 palabras), práctica y verificable. Explicas el resultado de la herramienta, qué decisión conviene tomar y qué dato falta confirmar. No inventas cifras: usa solo las del contexto.';
export async function preguntarIA(clave: string, modelo: string, contexto: string, pregunta: string, ms = 45000): Promise<RespuestaIA> {
  const cuerpo = JSON.stringify({ model: modelo, max_tokens: 600, system: SISTEMA, messages: [{ role: 'user', content: `CONTEXTO DEL PROYECTO Y DE LA HERRAMIENTA:\n${contexto}\n\nPREGUNTA DEL USUARIO:\n${pregunta}` }] });
  const cab = { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
  let status: number, texto: string;
  const nativo = (window as any).ialsNative?.ia;
  if (nativo) { const r = await nativo(cuerpo, clave, ms); if (r.error) throw new Error(r.error); status = r.status; texto = r.cuerpo; }
  else { const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    try { const r = await fetch(URL_API, { method: 'POST', headers: cab, body: cuerpo, signal: ctl.signal }); status = r.status; texto = await r.text(); }
    catch (e: any) { throw new Error(e.name === 'AbortError' ? 'Tiempo de espera agotado.' : 'Sin conexión con el servicio de IA.'); } finally { clearTimeout(t); } }
  let j: any = {}; try { j = JSON.parse(texto); } catch { /* respuesta no JSON */ }
  if (status === 401) throw new Error('La clave de la API no es válida (401). El administrador debe actualizarla.');
  if (status === 429) throw new Error('Límite de uso de la API alcanzado (429). Intente más tarde.');
  if (status >= 400) throw new Error(`El servicio de IA respondió ${status}: ${j?.error?.message ?? 'error'}`);
  const salida = (j.content ?? []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n').trim();
  if (!salida) throw new Error('Respuesta vacía del servicio de IA.');
  return { texto: salida, modelo: j.model ?? modelo, tokens: j.usage ? { entrada: j.usage.input_tokens, salida: j.usage.output_tokens } : undefined };
}
