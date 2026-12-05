// Diagrama causa-efecto (Ishikawa) con líneas rectas — basado en el componente de diseño aportado por el estudiante.
// Espina roja con flecha al recuadro PROBLEMA; 6 ramas (3 arriba, 3 abajo) con etiqueta y contador;
// cada causa: línea horizontal + punto por estado + texto en hasta 3 líneas; crece con los datos; detalle al pasar el cursor.

export interface CausaIsh { categoria: string; causa: string; estado?: string | null; mecanismo?: string | null; evidencia?: string | null; pendiente?: string | null; frecuencia?: number | null }
export const ESTADOS_CAUSA: Record<string, string> = { 'Hipótesis': '#d97706', 'Respaldada': '#16a34a', 'Descartada': '#98a2b3' };

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const lleno = (x: unknown) => String(x ?? '').trim().length > 0 && String(x).trim() !== '—';
function partir(t: string, max: number, tope?: number) {
  const p = String(t ?? '').split(/\s+/), L: string[] = []; let l = '';
  for (const w of p) { if ((l + ' ' + w).trim().length > max && l) { L.push(l); l = w; } else l = (l + ' ' + w).trim(); }
  if (l) L.push(l);
  if (tope && L.length > tope) { L.length = tope; L[tope - 1] = L[tope - 1].replace(/\s*\S*$/, '') + '…'; }
  return L;
}

export function ishikawaSVG(efecto: string, causas: CausaIsh[], arriba = ['Personas', 'Métodos', 'Máquinas'], abajo = ['Materiales', 'Medición', 'Medio ambiente']) {
  const C = causas.filter(r => lleno(r.causa)); const col = ESTADOS_CAUSA; const colDef = col['Hipótesis'];
  const LH = 16, ESP = 14;
  const prep = (cat: string) => C.filter(r => r.categoria === cat).map(r => ({ r, lin: partir(r.causa, 31, 3) }));
  const alto = (L: { lin: string[] }[]) => L.reduce((t, x) => t + x.lin.length * LH + ESP, 0);
  const A = arriba.map(prep), B = abajo.map(prep);
  const spanA = Math.max(230, ...A.map(alto)) + 30, spanB = Math.max(230, ...B.map(alto)) + 30;
  const PEND = 0.45, dx = Math.max(spanA, spanB) * PEND, PASO = 275, L0 = 250;
  const fin = [0, 1, 2].map(k => L0 + dx + k * PASO);
  const espFin = fin[2] + 40, W = espFin + 300, ys = 58 + spanA, H = ys + spanB + 58;
  let s = `<svg class="ish-svg" viewBox="0 0 ${W} ${H}" style="min-width:${Math.round(W * 0.82)}px" role="img" aria-label="Diagrama causa-efecto">
    <defs><marker id="ish-flecha" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#dc2626"/></marker></defs>
    <line x1="10" y1="${ys}" x2="${espFin}" y2="${ys}" class="if-espina" marker-end="url(#ish-flecha)"/>`;
  const rama = (cat: string, L: ReturnType<typeof prep>, k: number, sup: boolean) => {
    const xE = fin[k], span = sup ? spanA : spanB, dd = span * PEND, x0 = xE - dd, yIni = sup ? ys - span : ys + span;
    const xEn = (y: number) => xE - dd * Math.abs(ys - y) / span;
    let o = `<line x1="${x0}" y1="${yIni}" x2="${xE}" y2="${ys}" class="if-rama"/>
      <rect x="${x0 - 85}" y="${sup ? yIni - 40 : yIni + 6}" width="170" height="32" rx="16" class="if-cat"/>
      <text x="${x0}" y="${sup ? yIni - 19 : yIni + 27}" text-anchor="middle" class="if-cat-t">${esc(cat)}${L.length ? ` · ${L.length}` : ''}</text>`;
    if (!L.length) return o + `<text x="${xEn((yIni + ys) / 2) - 14}" y="${(yIni + ys) / 2}" text-anchor="end" class="if-vacio">Sin causas registradas</text>`;
    const hueco = (span - 30 - alto(L)) / (L.length + 1); let y = (sup ? yIni : ys) + 15 + hueco;
    L.forEach(({ r, lin }) => {
      y += lin.length * LH;
      const x = xEn(y), top = y - 7 - (lin.length - 1) * LH, xt = (sup ? xEn(top - 12) : x) - 12; const est = r.estado || 'Hipótesis';
      o += `<g class="if-g"><title>${esc(r.causa)}${r.frecuencia != null ? `\nFrecuencia: ${r.frecuencia}` : ''}${lleno(r.mecanismo) ? '\nMecanismo: ' + esc(r.mecanismo) : ''}${lleno(r.evidencia) ? '\nEvidencia: ' + esc(r.evidencia) : ''}\nEstado: ${esc(est)}${lleno(r.pendiente) ? '\nDato pendiente: ' + esc(r.pendiente) : ''}</title>
        <line x1="${x - 258}" y1="${y}" x2="${x}" y2="${y}" class="if-sub"/><circle cx="${x - 258}" cy="${y}" r="6" fill="${col[est] || colDef}"/>
        ${lin.map((l, j) => `<text x="${xt}" y="${top + j * LH}" text-anchor="end" class="if-causa${est === 'Descartada' ? ' if-desc' : ''}">${esc(l)}</text>`).join('')}</g>`;
      y += ESP + hueco;
    });
    return o;
  };
  A.forEach((L, k) => s += rama(arriba[k], L, k, true)); B.forEach((L, k) => s += rama(abajo[k], L, k, false));
  const ef = partir(efecto || 'Efecto sin definir', 24, 6), ex = espFin + 12;
  s += `<rect x="${ex}" y="${ys - 30 - ef.length * 12}" width="275" height="${60 + ef.length * 24}" rx="14" class="if-efecto"/>
    <text x="${ex + 137}" y="${ys - 8 - ef.length * 12}" text-anchor="middle" class="if-ef-k">PROBLEMA</text>
    ${ef.map((l, j) => `<text x="${ex + 137}" y="${ys + 18 - ef.length * 12 + j * 24}" text-anchor="middle" class="if-ef-t">${esc(l)}</text>`).join('')}</svg>`;
  const cuenta = Object.keys(col).map(k => ({ k, n: C.filter(r => (r.estado || 'Hipótesis') === k).length }));
  return { svg: s, total: C.length, categorias: new Set(C.map(r => r.categoria)).size, cuenta };
}
