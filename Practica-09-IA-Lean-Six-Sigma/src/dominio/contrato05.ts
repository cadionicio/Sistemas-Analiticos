// Contrato del Excel 05 (versión 1). Un libro = un proyecto DMAIC de cualquier organización.
// Se lee por NOMBRE de hoja y de columna (no por posición). Las reglas se declaran aquí y las aplica validar05().

export type TipoDato = 'texto' | 'entero' | 'decimal' | 'fecha' | 'lista';
export type Etapa = 'D' | 'M' | 'A' | 'I' | 'C';
export interface Columna {
  clave: string; tipo: TipoDato; obligatorio: boolean | ((ctx: Contexto) => boolean);
  min?: number; max?: number; opciones?: string[]; descripcion: string; unidad?: string;
}
export interface Hoja {
  nombre: string; descripcion: string; obligatoria: boolean; etapas: Etapa[];
  forma: 'clave_valor' | 'tabla'; columnas: Columna[]; claveUnica?: string[];
}
export interface Contexto { yTipo?: 'proporcion' | 'continuo' }

const esProp = (c: Contexto) => c.yTipo === 'proporcion';
const esCont = (c: Contexto) => c.yTipo === 'continuo';
const CATEG_6M = ['Personas', 'Métodos', 'Máquinas', 'Materiales', 'Medición', 'Medio ambiente'];

export const VERSION_CONTRATO = '05-v1.1';
export const HOJAS: Hoja[] = [
  { nombre: 'Proyecto', forma: 'clave_valor', obligatoria: true, etapas: ['D'], descripcion: 'Configuración del proyecto y del proceso: organización, indicador Y, especificaciones, meta y datos económicos.',
    columnas: [
      { clave: 'codigo', tipo: 'texto', obligatorio: true, descripcion: 'Identificador único del proyecto (p. ej., LSS-UAP-01).' },
      { clave: 'nombre', tipo: 'texto', obligatorio: true, descripcion: 'Título del proyecto, centrado en el proceso y el resultado.' },
      { clave: 'organizacion', tipo: 'texto', obligatorio: true, descripcion: 'Organización que ejecuta la mejora.' },
      { clave: 'sector', tipo: 'texto', obligatorio: false, descripcion: 'Sector o tipo de organización (servicios, manufactura, salud…).' },
      { clave: 'proceso', tipo: 'texto', obligatorio: true, descripcion: 'Proceso a mejorar.' },
      { clave: 'responsable', tipo: 'texto', obligatorio: true, descripcion: 'Líder del proyecto (Belt).' },
      { clave: 'patrocinador', tipo: 'texto', obligatorio: false, descripcion: 'Patrocinador (Sponsor) que facilita recursos.' },
      { clave: 'equipo', tipo: 'texto', obligatorio: false, descripcion: 'Integrantes y roles.' },
      { clave: 'problema', tipo: 'texto', obligatorio: true, descripcion: 'Brecha observable, proceso afectado, periodo e impacto.' },
      { clave: 'objetivo', tipo: 'texto', obligatorio: true, descripcion: 'Resultado que se pretende lograr y plazo.' },
      { clave: 'alcance_inicio', tipo: 'texto', obligatorio: false, descripcion: 'Evento con el que inicia el proceso dentro del alcance.' },
      { clave: 'alcance_fin', tipo: 'texto', obligatorio: false, descripcion: 'Evento con el que termina el proceso dentro del alcance.' },
      { clave: 'y_nombre', tipo: 'texto', obligatorio: true, descripcion: 'Nombre del indicador Y (resultado del proceso).' },
      { clave: 'y_unidad', tipo: 'texto', obligatorio: true, descripcion: 'Unidad del indicador Y (%, min, S/, kg…).' },
      { clave: 'y_tipo', tipo: 'lista', obligatorio: true, opciones: ['proporcion', 'continuo'], descripcion: 'proporcion: conteos (casos/unidades). continuo: mediciones numéricas.' },
      { clave: 'caso_es', tipo: 'lista', obligatorio: esProp, opciones: ['conforme', 'no_conforme'], descripcion: 'Si y_tipo=proporcion: los "casos" contados son resultados conformes (deseados) o no conformes (defectos).' },
      { clave: 'caracteristica', tipo: 'texto', obligatorio: esProp, descripcion: 'Qué se cuenta como "caso" (p. ej., matrícula realizada por web).' },
      { clave: 'sentido', tipo: 'lista', obligatorio: true, opciones: ['mayor_es_mejor', 'menor_es_mejor', 'nominal'], descripcion: 'Dirección deseada del cambio de Y.' },
      { clave: 'meta', tipo: 'decimal', obligatorio: true, descripcion: 'Meta de Y en su unidad. Para proporción se expresa en % (0–100).' },
      { clave: 'lie', tipo: 'decimal', obligatorio: false, descripcion: 'Límite inferior de especificación (LIE), si existe.' },
      { clave: 'lse', tipo: 'decimal', obligatorio: false, descripcion: 'Límite superior de especificación (LSE), si existe.' },
      { clave: 'valor_objetivo', tipo: 'decimal', obligatorio: false, descripcion: 'Valor objetivo T (nominal) para Cpm, si existe.' },
      { clave: 'moneda', tipo: 'lista', obligatorio: true, opciones: ['PEN', 'USD'], descripcion: 'Moneda de los importes.' },
      { clave: 'beneficio_anual_estimado', tipo: 'decimal', obligatorio: false, min: 0, descripcion: 'Beneficio económico anual estimado en Definir (proyección).', unidad: 'moneda/año' },
      { clave: 'inversion', tipo: 'decimal', obligatorio: false, min: 0, descripcion: 'Inversión para implantar la mejora.', unidad: 'moneda' },
      { clave: 'horizonte_meses', tipo: 'entero', obligatorio: false, min: 1, max: 120, descripcion: 'Horizonte de evaluación económica.', unidad: 'meses' },
      { clave: 'peso_impacto', tipo: 'decimal', obligatorio: false, min: 0, max: 100, descripcion: 'Peso (%) del criterio impacto en la matriz de priorización (por defecto 40).', unidad: '%' },
      { clave: 'peso_factibilidad', tipo: 'decimal', obligatorio: false, min: 0, max: 100, descripcion: 'Peso (%) del criterio factibilidad (por defecto 25).', unidad: '%' },
      { clave: 'peso_costo', tipo: 'decimal', obligatorio: false, min: 0, max: 100, descripcion: 'Peso (%) del criterio costo (por defecto 20).', unidad: '%' },
      { clave: 'peso_riesgo', tipo: 'decimal', obligatorio: false, min: 0, max: 100, descripcion: 'Peso (%) del criterio riesgo (por defecto 15).', unidad: '%' },
      { clave: 'tasa_descuento', tipo: 'decimal', obligatorio: false, min: 0, max: 100, descripcion: 'Tasa de descuento anual (%) para el VAN (por defecto 10).', unidad: '%' },
      { clave: 'fecha_inicio', tipo: 'fecha', obligatorio: false, descripcion: 'Fecha de inicio del proyecto.' },
      { clave: 'naturaleza_datos', tipo: 'lista', obligatorio: true, opciones: ['OBSERVADO', 'SINTETICO', 'SIMULADO'], descripcion: 'Origen de las mediciones del libro.' },
      { clave: 'naturaleza_fase2', tipo: 'lista', obligatorio: false, opciones: ['OBSERVADO', 'SINTETICO', 'SIMULADO'], descripcion: 'Origen de las mediciones de fase II (después de la mejora).' },
      { clave: 'fuente_datos', tipo: 'texto', obligatorio: false, descripcion: 'Fuente y periodo de los datos.' },
    ] },
  { nombre: 'Mediciones', forma: 'tabla', obligatoria: true, etapas: ['M', 'C'], claveUnica: ['orden'], descripcion: 'Observaciones del indicador Y en orden temporal. Proporción: unidades y casos por subgrupo. Continuo: un valor por fila (filas con el mismo subgrupo forman un subgrupo racional).',
    columnas: [
      { clave: 'orden', tipo: 'entero', obligatorio: true, min: 1, descripcion: 'Secuencia temporal de la observación (1, 2, 3…).' },
      { clave: 'subgrupo', tipo: 'texto', obligatorio: true, descripcion: 'Etiqueta del subgrupo o periodo (p. ej., 2015-I S1).' },
      { clave: 'estrato', tipo: 'texto', obligatorio: false, descripcion: 'Criterio de estratificación (canal, turno, periodo, sede…).' },
      { clave: 'fecha', tipo: 'fecha', obligatorio: false, descripcion: 'Fecha de la observación.' },
      { clave: 'unidades', tipo: 'entero', obligatorio: esProp, min: 1, descripcion: 'n: unidades observadas en el subgrupo.', unidad: 'unidades' },
      { clave: 'casos', tipo: 'entero', obligatorio: esProp, min: 0, descripcion: 'd: unidades del subgrupo con la característica contada (≤ n).', unidad: 'unidades' },
      { clave: 'valor', tipo: 'decimal', obligatorio: esCont, descripcion: 'x: valor medido (en la unidad de Y).' },
      { clave: 'fase', tipo: 'lista', obligatorio: false, opciones: ['I', 'II'], descripcion: 'I = línea base (establece límites); II = datos posteriores a la mejora (se comparan con los límites de la fase I). Vacío = I.' },
    ] },
  { nombre: 'SIPOC', forma: 'tabla', obligatoria: false, etapas: ['D'], descripcion: 'Proveedores, entradas, pasos del proceso, salidas y clientes.',
    columnas: [
      { clave: 'elemento', tipo: 'lista', obligatorio: true, opciones: ['Proveedor', 'Entrada', 'Proceso', 'Salida', 'Cliente'], descripcion: 'Columna del SIPOC.' },
      { clave: 'orden', tipo: 'entero', obligatorio: true, min: 1, descripcion: 'Orden dentro del elemento (en Proceso, la secuencia de pasos).' },
      { clave: 'descripcion', tipo: 'texto', obligatorio: true, descripcion: 'Descripción del elemento.' },
    ], claveUnica: ['elemento', 'orden'] },
  { nombre: 'VOC_CTQ', forma: 'tabla', obligatoria: false, etapas: ['D'], descripcion: 'Voz del cliente traducida a características críticas para la calidad (CTQ) medibles.',
    columnas: [
      { clave: 'voz_cliente', tipo: 'texto', obligatorio: true, descripcion: 'Lo que dice el cliente (literal o resumido).' },
      { clave: 'necesidad', tipo: 'texto', obligatorio: true, descripcion: 'Necesidad subyacente.' },
      { clave: 'ctq', tipo: 'texto', obligatorio: true, descripcion: 'Característica crítica medible.' },
      { clave: 'indicador', tipo: 'texto', obligatorio: true, descripcion: 'Cómo se mide (fórmula operativa).' },
      { clave: 'unidad', tipo: 'texto', obligatorio: true, descripcion: 'Unidad de medida.' },
      { clave: 'especificacion', tipo: 'texto', obligatorio: true, descripcion: 'Límite o meta aceptable.' },
      { clave: 'kano', tipo: 'lista', obligatorio: false, opciones: ['Básica', 'Desempeño', 'Atractiva'], descripcion: 'Clasificación Kano de la necesidad.' },
    ] },
  { nombre: 'Causas', forma: 'tabla', obligatoria: false, etapas: ['A'], descripcion: 'Causas potenciales (Ishikawa 6M) con frecuencia observada para Pareto.',
    columnas: [
      { clave: 'categoria', tipo: 'lista', obligatorio: true, opciones: CATEG_6M, descripcion: 'Familia 6M del diagrama de Ishikawa.' },
      { clave: 'causa', tipo: 'texto', obligatorio: true, descripcion: 'Causa potencial (hipótesis X).' },
      { clave: 'frecuencia', tipo: 'entero', obligatorio: true, min: 0, descripcion: 'Veces observada o reportada (base del Pareto).', unidad: 'casos' },
      { clave: 'evidencia', tipo: 'texto', obligatorio: false, descripcion: 'Fuente que respalda la frecuencia.' },
      { clave: 'estado', tipo: 'lista', obligatorio: false, opciones: ['Hipótesis', 'Respaldada', 'Descartada'], descripcion: 'Situación de la causa: Hipótesis (por validar), Respaldada (con evidencia) o Descartada. Vacío = Hipótesis.' },
      { clave: 'mecanismo', tipo: 'texto', obligatorio: false, descripcion: 'Cómo la causa produce el efecto.' },
      { clave: 'pendiente', tipo: 'texto', obligatorio: false, descripcion: 'Dato o prueba que falta para confirmar o descartar la causa.' },
    ] },
  { nombre: 'AMEF', forma: 'tabla', obligatoria: false, etapas: ['A', 'I'], descripcion: 'Análisis de modo y efecto de falla con severidad (S), ocurrencia (O) y detección (D) en escala 1–10; post-acción opcional.',
    columnas: [
      { clave: 'funcion', tipo: 'texto', obligatorio: true, descripcion: 'Paso o función del proceso.' },
      { clave: 'modo_falla', tipo: 'texto', obligatorio: true, descripcion: 'Cómo puede fallar.' },
      { clave: 'efecto', tipo: 'texto', obligatorio: true, descripcion: 'Consecuencia para el cliente o el proceso.' },
      { clave: 'causa', tipo: 'texto', obligatorio: true, descripcion: 'Causa del modo de falla.' },
      { clave: 's', tipo: 'entero', obligatorio: true, min: 1, max: 10, descripcion: 'Severidad (10 = más grave).' },
      { clave: 'o', tipo: 'entero', obligatorio: true, min: 1, max: 10, descripcion: 'Ocurrencia (10 = más frecuente).' },
      { clave: 'd', tipo: 'entero', obligatorio: true, min: 1, max: 10, descripcion: 'Detección (10 = más difícil de detectar).' },
      { clave: 'accion', tipo: 'texto', obligatorio: false, descripcion: 'Acción recomendada.' },
      { clave: 'responsable', tipo: 'texto', obligatorio: false, descripcion: 'Responsable de la acción.' },
      { clave: 's_post', tipo: 'entero', obligatorio: false, min: 1, max: 10, descripcion: 'Severidad tras la acción.' },
      { clave: 'o_post', tipo: 'entero', obligatorio: false, min: 1, max: 10, descripcion: 'Ocurrencia tras la acción.' },
      { clave: 'd_post', tipo: 'entero', obligatorio: false, min: 1, max: 10, descripcion: 'Detección tras la acción.' },
    ] },
  { nombre: 'Alternativas', forma: 'tabla', obligatoria: false, etapas: ['I'], descripcion: 'Alternativas de mejora puntuadas de 1 a 5 (5 = más favorable) en cuatro criterios.',
    columnas: [
      { clave: 'alternativa', tipo: 'texto', obligatorio: true, descripcion: 'Propuesta de mejora.' },
      { clave: 'causa_atacada', tipo: 'texto', obligatorio: false, descripcion: 'Causa X sobre la que actúa.' },
      { clave: 'impacto', tipo: 'entero', obligatorio: true, min: 1, max: 5, descripcion: 'Impacto esperado sobre Y (5 = alto).' },
      { clave: 'factibilidad', tipo: 'entero', obligatorio: true, min: 1, max: 5, descripcion: 'Facilidad de implantación (5 = fácil).' },
      { clave: 'costo', tipo: 'entero', obligatorio: true, min: 1, max: 5, descripcion: 'Costo relativo (5 = bajo costo).' },
      { clave: 'riesgo', tipo: 'entero', obligatorio: true, min: 1, max: 5, descripcion: 'Riesgo de implantación (5 = bajo riesgo).' },
    ] },
  { nombre: 'Economia', forma: 'tabla', obligatoria: false, etapas: ['I', 'C'], descripcion: 'Costos anuales del escenario base y propuesto, inversión y costos nuevos.',
    columnas: [
      { clave: 'concepto', tipo: 'texto', obligatorio: true, descripcion: 'Rubro de costo.' },
      { clave: 'categoria', tipo: 'lista', obligatorio: true, opciones: ['Costo operativo', 'Inversión', 'Costo recurrente nuevo'], descripcion: 'Tipo de importe.' },
      { clave: 'monto_base', tipo: 'decimal', obligatorio: false, min: 0, descripcion: 'Importe anual en la línea base.', unidad: 'moneda/año' },
      { clave: 'monto_propuesto', tipo: 'decimal', obligatorio: false, min: 0, descripcion: 'Importe anual en el escenario propuesto (o monto de inversión).', unidad: 'moneda' },
      { clave: 'naturaleza', tipo: 'lista', obligatorio: true, opciones: ['OBSERVADO', 'PROYECTADO', 'SUPUESTO'], descripcion: 'Carácter del importe.' },
      { clave: 'sustento', tipo: 'texto', obligatorio: false, descripcion: 'Cálculo o fuente que respalda el importe.' },
    ] },
  { nombre: 'Control', forma: 'tabla', obligatoria: false, etapas: ['C'], descripcion: 'Plan de control: indicador, frecuencia, responsable, umbral y reacción.',
    columnas: [
      { clave: 'indicador', tipo: 'texto', obligatorio: true, descripcion: 'Variable a vigilar (Y o X).' },
      { clave: 'formula', tipo: 'texto', obligatorio: true, descripcion: 'Definición operativa.' },
      { clave: 'frecuencia', tipo: 'texto', obligatorio: true, descripcion: 'Periodicidad de medición.' },
      { clave: 'responsable', tipo: 'texto', obligatorio: true, descripcion: 'Dueño del control.' },
      { clave: 'meta', tipo: 'texto', obligatorio: true, descripcion: 'Valor esperado.' },
      { clave: 'umbral_alerta', tipo: 'texto', obligatorio: true, descripcion: 'Condición que dispara la reacción.' },
      { clave: 'reaccion', tipo: 'texto', obligatorio: true, descripcion: 'Acción ante la desviación.' },
    ] },
];

// ───────── Validación ─────────
export interface ErrorCarga { hoja: string; fila: number | null; columna: string | null; motivo: string; bloqueante: boolean }
export type Registro = Record<string, string | number | null>;
export interface HojaCruda { nombre: string; encabezados: string[]; filas: unknown[][] }
export interface ResumenHoja { hoja: string; presente: boolean; leidas: number; validas: number; rechazadas: number }
export interface Resultado05 { proyecto: Registro | null; tablas: Record<string, Registro[]>; errores: ErrorCarga[]; resumen: ResumenHoja[]; bloqueado: boolean }

const norm = (s: unknown) => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_');

function convertir(v: unknown, c: Columna): { ok: true; v: string | number | null } | { ok: false; motivo: string } {
  if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) return { ok: true, v: null };
  switch (c.tipo) {
    case 'texto': return { ok: true, v: String(v).trim() };
    case 'lista': {
      const s = String(v).trim(); const op = c.opciones!.find(o => norm(o) === norm(s));
      return op ? { ok: true, v: op } : { ok: false, motivo: `Valor "${s}" no permitido. Opciones: ${c.opciones!.join(', ')}.` };
    }
    case 'fecha': {
      if (v instanceof Date) return { ok: true, v: v.toISOString().slice(0, 10) };
      if (typeof v === 'number') return { ok: true, v: new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) };
      const s = String(v).trim(); const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) || /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
      if (!m) return { ok: false, motivo: `Fecha inválida "${s}" (use AAAA-MM-DD o DD/MM/AAAA).` };
      return { ok: true, v: m[1].length === 4 ? s : `${m[3]}-${m[2]}-${m[1]}` };
    }
    default: {
      const n = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.'));
      if (!Number.isFinite(n)) return { ok: false, motivo: `Valor no numérico "${v}".` };
      if (c.tipo === 'entero' && !Number.isInteger(n)) return { ok: false, motivo: `Debe ser entero (recibido ${n}).` };
      if (c.min !== undefined && n < c.min) return { ok: false, motivo: `Menor que el mínimo ${c.min} (recibido ${n}).` };
      if (c.max !== undefined && n > c.max) return { ok: false, motivo: `Mayor que el máximo ${c.max} (recibido ${n}).` };
      return { ok: true, v: n };
    }
  }
}
const obligatorio = (c: Columna, ctx: Contexto) => typeof c.obligatorio === 'function' ? c.obligatorio(ctx) : c.obligatorio;

export function validar05(hojas: HojaCruda[]): Resultado05 {
  const errores: ErrorCarga[] = []; const tablas: Record<string, Registro[]> = {}; const resumen: ResumenHoja[] = [];
  const buscar = (n: string) => hojas.find(h => norm(h.nombre) === norm(n));
  const ctx: Contexto = {};
  let proyecto: Registro | null = null;

  // 1) Proyecto (clave–valor): columnas "campo" y "valor".
  const hp = buscar('Proyecto'); const defP = HOJAS[0];
  if (!hp) { errores.push({ hoja: 'Proyecto', fila: null, columna: null, motivo: 'Falta la hoja obligatoria "Proyecto".', bloqueante: true }); resumen.push({ hoja: 'Proyecto', presente: false, leidas: 0, validas: 0, rechazadas: 0 }); }
  else {
    const ic = hp.encabezados.map(norm).indexOf('campo'), iv = hp.encabezados.map(norm).indexOf('valor');
    if (ic < 0 || iv < 0) errores.push({ hoja: hp.nombre, fila: 1, columna: ic < 0 ? 'campo' : 'valor', motivo: 'La hoja Proyecto debe tener las columnas "campo" y "valor".', bloqueante: true });
    else {
      const crudo = new Map<string, { v: unknown; fila: number }>();
      hp.filas.forEach((f, k) => { const c = norm(f[ic]); if (c) crudo.set(c, { v: f[iv], fila: k + 2 }); });
      const tipo = crudo.get('y_tipo'); if (tipo) { const t = norm(tipo.v); if (t === 'proporcion' || t === 'continuo') ctx.yTipo = t; }
      proyecto = {}; let malos = 0;
      for (const c of defP.columnas) {
        const e = crudo.get(c.clave); const r = convertir(e?.v, c);
        if (!r.ok) { errores.push({ hoja: hp.nombre, fila: e?.fila ?? null, columna: c.clave, motivo: r.motivo, bloqueante: true }); malos++; continue; }
        if (r.v === null && obligatorio(c, ctx)) { errores.push({ hoja: hp.nombre, fila: e?.fila ?? null, columna: c.clave, motivo: `Campo obligatorio "${c.clave}" vacío o ausente. ${c.descripcion}`, bloqueante: true }); malos++; continue; }
        proyecto[c.clave] = r.v;
      }
      if (proyecto.y_tipo === 'proporcion' && typeof proyecto.meta === 'number' && (proyecto.meta < 0 || proyecto.meta > 100))
        { errores.push({ hoja: hp.nombre, fila: crudo.get('meta')?.fila ?? null, columna: 'meta', motivo: 'Para proporción la meta va en % entre 0 y 100.', bloqueante: true }); malos++; }
      if (typeof proyecto.lie === 'number' && typeof proyecto.lse === 'number' && proyecto.lie >= proyecto.lse)
        { errores.push({ hoja: hp.nombre, fila: crudo.get('lie')?.fila ?? null, columna: 'lie/lse', motivo: `LIE (${proyecto.lie}) debe ser menor que LSE (${proyecto.lse}).`, bloqueante: true }); malos++; }
      const desconocidos = [...crudo.keys()].filter(k => !defP.columnas.some(c => c.clave === k));
      if (desconocidos.length) errores.push({ hoja: hp.nombre, fila: null, columna: null, motivo: `Campos no reconocidos (se ignoran): ${desconocidos.join(', ')}.`, bloqueante: false });
      resumen.push({ hoja: 'Proyecto', presente: true, leidas: crudo.size, validas: defP.columnas.length - malos, rechazadas: malos });
    }
  }

  // 2) Hojas tabulares.
  for (const def of HOJAS.filter(h => h.forma === 'tabla')) {
    const h = buscar(def.nombre);
    if (!h) {
      errores.push({ hoja: def.nombre, fila: null, columna: null, bloqueante: def.obligatoria,
        motivo: def.obligatoria ? `Falta la hoja obligatoria "${def.nombre}".` : `Hoja opcional "${def.nombre}" ausente: las herramientas que la usan quedarán "Por completar".` });
      resumen.push({ hoja: def.nombre, presente: false, leidas: 0, validas: 0, rechazadas: 0 }); continue;
    }
    const enc = h.encabezados.map(norm); const idx: Record<string, number> = {}; let falta = false;
    for (const c of def.columnas) {
      idx[c.clave] = enc.indexOf(c.clave);
      if (idx[c.clave] < 0 && obligatorio(c, ctx)) { errores.push({ hoja: h.nombre, fila: 1, columna: c.clave, motivo: `Falta la columna obligatoria "${c.clave}". ${c.descripcion}`, bloqueante: true }); falta = true; }
    }
    if (falta) { resumen.push({ hoja: def.nombre, presente: true, leidas: h.filas.length, validas: 0, rechazadas: h.filas.length }); continue; }
    const validas: Registro[] = []; const claves = new Set<string>(); let rech = 0;
    h.filas.forEach((f, k) => {
      const fila = k + 2; const reg: Registro = {}; const errF: ErrorCarga[] = [];
      for (const c of def.columnas) {
        const r = convertir(idx[c.clave] >= 0 ? f[idx[c.clave]] : null, c);
        if (!r.ok) { errF.push({ hoja: h.nombre, fila, columna: c.clave, motivo: r.motivo, bloqueante: true }); continue; }
        if (r.v === null && obligatorio(c, ctx)) { errF.push({ hoja: h.nombre, fila, columna: c.clave, motivo: `Valor obligatorio vacío. ${c.descripcion}`, bloqueante: true }); continue; }
        reg[c.clave] = r.v;
      }
      if (!errF.length && def.nombre === 'Mediciones' && ctx.yTipo === 'proporcion' && (reg.casos as number) > (reg.unidades as number))
        errF.push({ hoja: h.nombre, fila, columna: 'casos', motivo: `Casos (${reg.casos}) no puede superar unidades (${reg.unidades}).`, bloqueante: true });
      if (!errF.length && def.claveUnica) {
        const kk = def.claveUnica.map(c => reg[c]).join('|');
        if (claves.has(kk)) errF.push({ hoja: h.nombre, fila, columna: def.claveUnica.join('+'), motivo: `Clave duplicada (${def.claveUnica.map(c => reg[c]).join(', ')}).`, bloqueante: true });
        else claves.add(kk);
      }
      if (errF.length) { rech++; errores.push(...errF); } else validas.push(reg);
    });
    if (def.obligatoria && h.filas.length === 0) errores.push({ hoja: h.nombre, fila: null, columna: null, motivo: 'La hoja no contiene filas de datos.', bloqueante: true });
    tablas[def.nombre] = validas.sort((a, b) => (Number(a.orden ?? 0) - Number(b.orden ?? 0)));
    resumen.push({ hoja: def.nombre, presente: true, leidas: h.filas.length, validas: validas.length, rechazadas: rech });
  }
  return { proyecto, tablas, errores, resumen, bloqueado: errores.some(e => e.bloqueante) };
}
