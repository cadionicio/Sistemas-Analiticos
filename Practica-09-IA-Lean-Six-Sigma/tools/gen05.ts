// Genera: 05_Datos_de_Carga_para_Pruebas.xlsx (demostración matrícula UAP) y Plantilla_Excel05_en_blanco.xlsx
import ExcelJS from 'exceljs';
import { HOJAS, VERSION_CONTRATO } from '../src/dominio/contrato05.ts';
import { rng } from '../src/dominio/analizar_mejorar.ts';
import { readFileSync } from 'fs';
const out = process.argv[2] ?? '.';

const proyecto: Record<string, string | number> = {
  codigo: 'LSS-UAP-01', nombre: 'Incremento de la matrícula por canal web', organizacion: 'Universidad privada (caso de demostración: matrícula UAP)',
  sector: 'Educación superior — servicios', proceso: 'Registro de matrícula de estudiantes', responsable: 'Dionicio Achachagua, César Alonso (Green Belt — demostración)',
  patrocinador: 'Vicerrectorado Académico', equipo: 'Atención al Estudiante, Registros Académicos, Cuentas Corrientes, Informática, Marketing',
  problema: 'En 2015-I a 2016-II el 91 % de las matrículas se realizó en el canal presencial: colas, demoras (~21 min por registro presencial), visitas para regularizar requisitos, mayor carga operativa e insatisfacción.',
  objetivo: 'Elevar la participación de la matrícula web al 60 % y reducir el tiempo de atención presencial, en el siguiente ciclo académico.',
  alcance_inicio: 'Solicitud o inicio del trámite de matrícula', alcance_fin: 'Confirmación del registro y entrega de la ficha de matrícula',
  y_nombre: 'Participación de la matrícula web', y_unidad: '%', y_tipo: 'proporcion', caso_es: 'conforme', caracteristica: 'matrícula registrada por el canal web',
  sentido: 'mayor_es_mejor', meta: 60, moneda: 'PEN', beneficio_anual_estimado: 111084.44, inversion: 37070.40, horizonte_meses: 12,
  peso_impacto: 40, peso_factibilidad: 25, peso_costo: 20, peso_riesgo: 15, tasa_descuento: 10, fecha_inicio: '2016-03-01',
  naturaleza_datos: 'OBSERVADO', naturaleza_fase2: 'SIMULADO',
  fuente_datos: 'Fase I: conteos semanales presencial/web 2015-I a 2016-II (caso de mejora de matrícula UAP, 2016). Fase II: simulación con media 62 % y desviación 6,5 pp, semilla 2026.',
};
const t: [string, number[][]][] = [['2015-I', [[399, 96], [418, 92], [807, 162], [1457, 209]]], ['2015-II', [[1041, 101], [780, 21], [1199, 116], [2178, 148]]], ['2016-I', [[869, 14], [676, 39], [925, 144], [1668, 70]]], ['2016-II', [[1418, 102], [909, 82], [1935, 281], [2591, 228]]]];
const med: any[] = []; let o = 1;
for (const [per, s] of t) s.forEach(([pre, web], i) => med.push({ orden: o++, subgrupo: `${per} S${i + 1}`, estrato: per, unidades: pre + web, casos: web, fase: 'I' }));
const r = rng(2026); const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
for (const per of ['2017-I', '2017-II']) for (let i = 1; i <= 4; i++) { const n = Math.round(1200 + 1400 * r()); const p = Math.min(0.95, Math.max(0.3, 0.62 + 0.065 * normal())); med.push({ orden: o++, subgrupo: `${per} S${i}`, estrato: per, unidades: n, casos: Math.round(p * n), fase: 'II' }); }

const sipoc = [
  ...['Estudiante', 'Cuentas Corrientes', 'Registros Académicos', 'Áreas académicas (horarios y cupos)', 'Informática'].map((d, i) => ['Proveedor', i + 1, d]),
  ...['Solicitud de matrícula', 'Pago de matrícula y primera cuota', 'Récord académico y prerrequisitos', 'Oferta de cursos, horarios y secciones', 'Estado de deudas'].map((d, i) => ['Entrada', i + 1, d]),
  ...['Iniciar el trámite', 'Pagar matrícula y primera cuota', 'Validar deudas y prerrequisitos', 'Regularizar pendientes', 'Seleccionar tipo de matrícula', 'Elegir cursos, horarios y secciones', 'Registrar y emitir la ficha'].map((d, i) => ['Proceso', i + 1, d]),
  ...['Ficha de matrícula', 'Horario del estudiante', 'Registro académico actualizado'].map((d, i) => ['Salida', i + 1, d]),
  ...['Estudiante', 'Registros Académicos', 'Docentes y áreas académicas'].map((d, i) => ['Cliente', i + 1, d]),
];
const voc = [
  ['Pierdo mucho tiempo haciendo cola para matricularme', 'Rapidez del registro', 'Tiempo de registro presencial', 'Fin del registro − inicio del registro', 'min', '≤ 10 min por estudiante', 'Desempeño'],
  ['No sabía que podía matricularme por la web', 'Acceso a un canal sin colas', 'Participación de la matrícula web', 'Matrículas web ÷ matrículas totales × 100', '%', '≥ 60 %', 'Básica'],
  ['La web es confusa y no sé cómo pagar en línea', 'Claridad del proceso web', 'Satisfacción con el canal web', 'Puntaje obtenido ÷ 25 × 100 (5 ítems de 1 a 5)', '%', '≥ 90 %', 'Básica'],
  ['Quiero elegir mi docente y horario sin ir a la oficina', 'Flexibilidad en la elección', 'Matrículas web con elección de horario y docente', 'Matrículas con elección ÷ matrículas web × 100', '%', '≥ 80 %', 'Atractiva'],
  ['Me hacen volver por requisitos pendientes', 'Matrícula en una sola gestión', 'Matrículas sin visita de regularización', 'Matrículas sin regularización ÷ total × 100', '%', '≥ 95 %', 'Básica'],
];
const ev = 'Encuesta de causas a 30 estudiantes (muestra intencional)';
const causas = [['Métodos', 'Falta de inducción formal sobre la matrícula web', 29, ev, 'Respaldada', 'El ingresante no conoce el canal web y acude por defecto al presencial', null],
  ['Métodos', 'Reglas de negocio restrictivas (requisitos extracurriculares pendientes)', 28, ev, 'Respaldada', 'Un requisito pendiente bloquea la web y obliga a regularizar en ventanilla', null],
  ['Medio ambiente', 'Difusión insuficiente de la matrícula web', 28, ev, 'Respaldada', 'Sin campaña, el estudiante no sabe que puede matricularse en línea', null],
  ['Máquinas', 'La web no permite elegir docentes, horarios y cursos', 24, ev, 'Hipótesis', 'El estudiante prefiere el canal presencial para negociar horario', 'Comparar tasa web de quienes cambian horario frente a quienes no'],
  ['Máquinas', 'Formato de la plataforma web poco amigable', 20, ev, 'Hipótesis', 'Abandono del trámite web a mitad del proceso', 'Registro de abandonos por paso del formulario'],
  ['Materiales', 'Falta de información sobre pagos por web', 20, ev, 'Hipótesis', 'Sin instructivo, el pago se hace en caja', 'Pagos web frente a pagos en caja por semana'],
  ['Personas', 'Desconfianza del estudiante en el registro web', 0, 'Mencionada en el diagrama causa-efecto, no medida en la encuesta', 'Descartada', null, 'No se reportó en la encuesta de 30 estudiantes']];
const amef = [
  ['Inducción a ingresantes', 'El estudiante desconoce el proceso web', 'Acude al canal presencial: colas y demora', 'Falta de inducción formal', 9, 9, 9, 'Programa de inducción obligatorio con tutorial', 'Atención al Estudiante', 9, 3, 1],
  ['Validación de requisitos', 'Bloqueo por reglas de negocio restrictivas', 'Matrícula presencial obligatoria para regularizar', 'Reglas extracurriculares y de deuda restrictivas', 9, 9, 9, 'Revisar reglas y habilitar regularización en línea', 'Cuentas Corrientes y Gerencia', 9, 3, 3],
  ['Planificación académica', 'Horarios y secciones no publicados a tiempo', 'Cambios de horario presenciales', 'Ausencia de un procedimiento de planificación', 9, 9, 9, 'Procedimiento de planificación previo a la apertura', 'Áreas académicas', 9, 3, 1],
];
const alts = [['Programa de inducción y tutorial de matrícula web', 'Falta de inducción formal', 5, 5, 4, 5], ['Revisar reglas de negocio y regularización en línea', 'Reglas de negocio restrictivas', 5, 3, 4, 3],
  ['Campaña de difusión del canal web', 'Difusión insuficiente', 4, 5, 4, 5], ['Planificación académica previa (horarios, cupos, docentes)', 'Ausencia de procedimiento de planificación', 4, 3, 4, 4],
  ['Automatizar pagos en línea', 'Falta de información sobre pagos', 4, 3, 2, 3]];
const eco = [['Personal de Atención al Estudiante', 'Costo operativo', 200893.68, 100446.84, 'PROYECTADO', 'Sueldos y beneficios: 6 → 3 puestos'],
  ['Materiales de oficina', 'Costo operativo', 17725.60, 7088.00, 'PROYECTADO', 'Formatos y fichas impresos sustituidos por registro web'],
  ['Suministros y otros gastos', 'Costo operativo', 11690.90, 11690.90, 'PROYECTADO', 'Diferencia entre la base anual (230 310,18) y los rubros detallados; se mantiene'],
  ['Formación y herramientas', 'Inversión', null, 37070.40, 'PROYECTADO', 'Suma de rubros detallados del presupuesto de implementación']];
const control = [
  ['Participación de la matrícula web', 'Matrículas web ÷ total × 100 por semana', 'Semanal en periodo de matrícula', 'Registros Académicos', '≥ 60 %', 'Punto bajo el LIC de la carta P o < 55 %', 'Revisar accesibilidad, reglas y difusión; reforzar inducción'],
  ['Tiempo de registro presencial', 'Fin − inicio del registro (min)', 'Diaria en periodo de matrícula', 'Atención al Estudiante', '≤ 10 min', 'Promedio diario > 13 min', 'Localizar la cola y el tipo de trámite; reasignar puestos'],
  ['Satisfacción con el canal web', 'Puntaje ÷ 25 × 100', 'Al cierre de cada ciclo', 'Calidad Académica', '≥ 90 %', '< 85 %', 'Revisar el ítem con menor puntaje y registrar una acción verificable'],
  ['Matrículas con regularización presencial', 'Casos con visita ÷ total × 100', 'Semanal', 'Cuentas Corrientes', '≤ 5 %', '> 10 %', 'Revisar reglas de deuda y requisitos pendientes'],
];

const azul = 'FF1F3B63';
function cabecera(ws: ExcelJS.Worksheet) { const r = ws.getRow(1); r.font = { bold: true, color: { argb: 'FFFFFFFF' } }; r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: azul } }; ws.views = [{ state: 'frozen', ySplit: 1 }]; }
function hojaTabla(wb: ExcelJS.Workbook, nombre: string, filas: any[][]) {
  const def = HOJAS.find(h => h.nombre === nombre)!; const ws = wb.addWorksheet(nombre);
  ws.addRow(def.columnas.map(c => c.clave)); filas.forEach(f => ws.addRow(f)); cabecera(ws);
  def.columnas.forEach((c, i) => { ws.getColumn(i + 1).width = Math.max(12, Math.min(48, c.clave.length + 6, ...filas.map(f => String(f[i] ?? '').length + 2))); ws.getCell(1, i + 1).note = `${c.descripcion}${c.unidad ? ' Unidad: ' + c.unidad + '.' : ''} ${c.opciones ? 'Opciones: ' + c.opciones.join(', ') + '.' : ''} ${typeof c.obligatorio === 'boolean' ? (c.obligatorio ? 'Obligatorio.' : 'Opcional.') : 'Obligatorio según y_tipo.'}`; });
  return ws;
}
function hojaProyecto(wb: ExcelJS.Workbook, datos: Record<string, any>) {
  const ws = wb.addWorksheet('Proyecto'); ws.addRow(['campo', 'valor', 'descripción']); cabecera(ws);
  HOJAS[0].columnas.forEach(c => ws.addRow([c.clave, datos[c.clave] ?? null, `${c.descripcion}${c.opciones ? ' Opciones: ' + c.opciones.join(', ') + '.' : ''}`]));
  ws.getColumn(1).width = 26; ws.getColumn(2).width = 60; ws.getColumn(3).width = 80; ws.getColumn(2).alignment = { wrapText: true, vertical: 'top' };
}
function leeme(wb: ExcelJS.Workbook, demo: boolean) {
  const ws = wb.addWorksheet('Leeme', { properties: { tabColor: { argb: 'FFFFD166' } } });
  const lineas = [
    ['IA LEAN SIX SIGMA — Excel 05: datos de carga', ''], ['Versión del contrato', VERSION_CONTRATO],
    ['Uso', 'Un libro = un proyecto DMAIC de cualquier organización. El sistema lee las hojas y columnas por su NOMBRE (no por posición).'],
    ['Hojas obligatorias', 'Proyecto (campo/valor) y Mediciones.'], ['Hojas opcionales', 'SIPOC, VOC_CTQ, Causas, AMEF, Alternativas, Economia, Control. Si faltan, sus herramientas quedan "Por completar".'],
    ['Errores', 'El sistema indica hoja, fila, columna y motivo; si hay errores bloqueantes conserva el último corte confirmado.'],
    ['Diccionario', 'Ver hoja "Diccionario" y la nota de cada encabezado.'],
    ...(demo ? [['Naturaleza de los datos', 'Fase I: OBSERVADO (conteos históricos 2015-I a 2016-II). Fase II: SIMULADO (semilla 2026). Economía: PROYECTADO. Puntajes de Alternativas y S/O/D post-acción del AMEF: juicio experto / reevaluación (SUPUESTO).'],
      ['Caso de demostración', 'Proceso de matrícula universitaria (UAP). Solo verifica el funcionamiento: el sistema se configura para cualquier organización cambiando la hoja Proyecto y los datos.']] : []),
  ];
  lineas.forEach(l => ws.addRow(l)); ws.getRow(1).font = { bold: true, size: 14, color: { argb: azul } }; ws.getColumn(1).width = 26; ws.getColumn(2).width = 110; ws.getColumn(2).alignment = { wrapText: true };
}
function diccionario(wb: ExcelJS.Workbook) {
  const ws = wb.addWorksheet('Diccionario'); ws.addRow(['hoja', 'columna', 'tipo', 'obligatorio', 'mín', 'máx', 'opciones', 'unidad', 'descripción', 'etapas DMAIC']); cabecera(ws);
  for (const h of HOJAS) for (const c of h.columnas) ws.addRow([h.nombre, c.clave, c.tipo, typeof c.obligatorio === 'boolean' ? (c.obligatorio ? 'Sí' : 'No') : 'Según y_tipo', c.min ?? '', c.max ?? '', c.opciones?.join(', ') ?? '', c.unidad ?? '', c.descripcion, h.etapas.join(', ')]);
  [12, 24, 9, 13, 6, 6, 30, 12, 80, 12].forEach((w, i) => ws.getColumn(i + 1).width = w);
}

// Demostración
{
  const wb = new ExcelJS.Workbook(); wb.creator = 'IA LEAN SIX SIGMA'; wb.created = new Date('2026-12-02T09:00:00Z');
  leeme(wb, true); hojaProyecto(wb, proyecto);
  hojaTabla(wb, 'Mediciones', med.map(m => [m.orden, m.subgrupo, m.estrato, null, m.unidades, m.casos, null, m.fase]));
  hojaTabla(wb, 'SIPOC', sipoc); hojaTabla(wb, 'VOC_CTQ', voc); hojaTabla(wb, 'Causas', causas); hojaTabla(wb, 'AMEF', amef);
  hojaTabla(wb, 'Alternativas', alts); hojaTabla(wb, 'Economia', eco); hojaTabla(wb, 'Control', control); diccionario(wb);
  await wb.xlsx.writeFile(`${out}/05_Datos_de_Carga_para_Pruebas.xlsx`);
}
// Plantilla en blanco
{
  const wb = new ExcelJS.Workbook(); wb.creator = 'IA LEAN SIX SIGMA'; leeme(wb, false); hojaProyecto(wb, { moneda: 'PEN', naturaleza_datos: 'OBSERVADO' });
  for (const h of HOJAS.filter(h => h.forma === 'tabla')) hojaTabla(wb, h.nombre, []); diccionario(wb);
  await wb.xlsx.writeFile(`${out}/Plantilla_Excel05_en_blanco.xlsx`);
}
// ───────── Caso 2: LAVACLIN (operaciones, dato continuo, X̄–R) ─────────
{
  const kg: number[][] = JSON.parse(readFileSync(new URL('./lavaclin_pesajes.json', import.meta.url), 'utf8'));
  const P2: Record<string, any> = { codigo: 'LSS-LAV-01', nombre: 'Reducción del saldo de prendas no recogidas', organizacion: 'LAVACLIN — lavandería (caso de taller)', sector: 'Servicios — lavandería',
    proceso: 'Lavado, almacenamiento y entrega de prendas', responsable: 'Juan Villavicencio (Black Belt)', patrocinador: 'Martín Ramírez (Gerente de Finanzas)', equipo: 'María Gutiérrez (Yellow Belt), Pedro Torres (Green Belt), Javier Rodríguez (usuario)',
    problema: 'Las prendas lavadas que el cliente no recoge consumen recursos y almacén y no se cobran, porque el cobro se realiza al entregar.', objetivo: 'Reducir en 50 % el saldo valorizado de prendas pendientes en los próximos meses.',
    alcance_inicio: 'Prenda lavada y lista para entrega', alcance_fin: 'Prenda entregada y cobrada', y_nombre: 'Saldo valorizado de prendas pendientes por pesaje', y_unidad: 'S/', y_tipo: 'continuo', sentido: 'menor_es_mejor',
    meta: 1302.84, lse: 3000, moneda: 'PEN', beneficio_anual_estimado: 468720, inversion: 60000, horizonte_meses: 12, peso_impacto: 100, peso_factibilidad: 0, peso_costo: 0, peso_riesgo: 0, tasa_descuento: 10,
    fecha_inicio: '2021-01-04', naturaleza_datos: 'OBSERVADO', fuente_datos: 'Taller Lean Six Sigma: 20 muestras de 15 días con 8 pesajes (kg) cada una; tarifa S/ 12 por kg sin IGV. LSE = S/ 3 000 por pesaje es un SUPUESTO para ilustrar la capacidad.' };
  const med2: any[] = []; let k = 1;
  kg.forEach((fila, i) => fila.forEach(x => med2.push([k++, `S${i + 1}`, i < 10 ? 'Muestras 1–10' : 'Muestras 11–20', null, null, null, Math.round(x * 12 * 100) / 100, 'I'])));
  const sip2 = [...['Cliente', 'Proveedor de insumos', 'Atención al cliente'].map((d, i) => ['Proveedor', i + 1, d]), ...['Prendas del cliente', 'Orden de servicio', 'Insumos de lavado'].map((d, i) => ['Entrada', i + 1, d]),
    ...['Recibir y registrar prendas', 'Lavar y planchar', 'Almacenar prendas listas', 'Avisar al cliente', 'Entregar y cobrar'].map((d, i) => ['Proceso', i + 1, d]),
    ...['Prendas limpias entregadas', 'Comprobante de pago', 'Saldo de prendas no recogidas'].map((d, i) => ['Salida', i + 1, d]), ...['Cliente final', 'Finanzas'].map((d, i) => ['Cliente', i + 1, d])];
  const voc2 = [['No sé cuándo está lista mi ropa', 'Aviso oportuno', 'Clientes avisados a tiempo', 'Avisos dentro de 24 h ÷ órdenes listas × 100', '%', '≥ 95 %', 'Básica'],
    ['Olvidé recoger mis prendas', 'Recordatorio', 'Días hasta el recojo', 'Fecha de recojo − fecha de prenda lista', 'días', '≤ 7 días', 'Desempeño'],
    ['Necesitamos cobrar lo que lavamos (Finanzas)', 'Liquidez', 'Saldo valorizado pendiente', 'kg pendientes × S/ 12', 'S/', '≤ S/ 1 302,84 por pesaje', 'Básica']];
  const ev2 = 'Lluvia de ideas del equipo (1 mención por causa)';
  const H = 'Hipótesis', pz = 'Comparar el recojo de pedidos con y sin la condición';
  const caus2 = [['Personas', 'Cliente sin conciencia de las consecuencias de no recoger', 1, ev2, H, 'El cliente posterga el recojo sin costo para él', pz], ['Personas', 'Falta de capacitación del personal de atención', 1, ev2, H, 'No se informa la fecha de recojo al recibir', pz],
    ['Máquinas', 'Sin software CRM para el historial del cliente', 1, ev2, H, 'No se identifica al cliente reincidente', pz], ['Máquinas', 'Sistema de almacenamiento de prendas deficiente', 1, ev2, H, 'Prendas listas difíciles de ubicar al entregar', pz],
    ['Materiales', 'Falta de material informativo para el cliente', 1, ev2, 'Respaldada', 'El cliente desconoce el plazo y las condiciones de recojo', null], ['Métodos', 'Sin procedimiento para prendas no recogidas', 1, ev2, H, 'No hay recordatorio ni plazo de cobro', pz],
    ['Métodos', 'Falta de comunicación con el cliente', 1, ev2, 'Respaldada', 'No se avisa cuando la prenda está lista', null], ['Medición', 'Sin valorización periódica de prendas por entregar', 1, ev2, H, 'El saldo no se ve en las finanzas', pz],
    ['Medio ambiente', 'Uso ineficiente del espacio de almacén', 1, ev2, 'Descartada', 'Es consecuencia del saldo, no su causa', null]];
  const alt2 = [['Dípticos y trípticos informativos para el cliente', 'Falta de comunicación con el cliente', 5, 3, 3, 3], ['Programa de capacitación', 'Falta de capacitación del personal', 4, 3, 3, 3],
    ['Reestructurar las finanzas de corto plazo', 'Pérdida de liquidez', 2, 3, 3, 3], ['Software de control de existencias', 'Almacenamiento deficiente', 1, 3, 3, 3]];
  const eco2 = [['Ingreso no percibido por saldo de lavado (anualizado)', 'Costo operativo', 938047.50, 469023.75, 'PROYECTADO', 'Saldo medio S/ 2 605,69 × 360 días → meta S/ 1 302,84 × 360'], ['Campaña de comunicación e implementación', 'Inversión', null, 60000, 'PROYECTADO', 'Inversión del acta del proyecto']];
  const ctl2 = [['% de stock de prendas sin recoger', 'Prendas pendientes ÷ prendas listas × 100', 'Quincenal', 'Pedro Torres (Green Belt)', 'Reducción de 50 %', 'Saldo por pesaje > S/ 2 000', 'Revisar avisos y reforzar la comunicación al cliente'],
    ['% de recepción del material en tiendas', 'Tiendas que recibieron ÷ tiendas × 100', 'Al distribuir', 'María Gutiérrez (Yellow Belt)', '100 %', '< 90 %', 'Reenviar material y confirmar con guía de remisión'],
    ['% de cumplimiento de entrega del material', 'Entregas a tiempo ÷ entregas programadas × 100', 'Mensual', 'María Gutiérrez (Yellow Belt)', '≥ 95 %', '< 90 %', 'Escalar al Black Belt'],
    ['Nivel de cumplimiento de la política de comunicación', 'Ítems cumplidos ÷ ítems de la política × 100', 'Mensual', 'Javier Rodríguez', '≥ 90 %', '< 80 %', 'Capacitar y auditar a la tienda']];
  const wb = new ExcelJS.Workbook(); wb.creator = 'IA LEAN SIX SIGMA'; leeme(wb, false); hojaProyecto(wb, P2);
  hojaTabla(wb, 'Mediciones', med2); hojaTabla(wb, 'SIPOC', sip2); hojaTabla(wb, 'VOC_CTQ', voc2); hojaTabla(wb, 'Causas', caus2); hojaTabla(wb, 'Alternativas', alt2); hojaTabla(wb, 'Economia', eco2); hojaTabla(wb, 'Control', ctl2); diccionario(wb);
  wb.getWorksheet('Leeme')!.addRow(['Caso de demostración 2', 'Lavandería LAVACLIN: indicador continuo (S/ por pesaje), subgrupos de 8 → carta X̄–R. Sin hojas AMEF ni mediciones de fase II: esas herramientas quedan en gris "Sin datos" a propósito, para mostrar el comportamiento ante información faltante.']);
  await wb.xlsx.writeFile(`${out}/05_Demo2_Lavanderia_LAVACLIN.xlsx`);
}
// ───────── Corte 2 de la demostración UAP: agrega 4 semanas de fase II (2018-I), para probar la actualización ─────────
{
  const r2 = rng(2027); const nz = () => Math.sqrt(-2 * Math.log(1 - r2())) * Math.cos(2 * Math.PI * r2());
  const extra: any[] = []; for (let i = 1; i <= 4; i++) { const n = Math.round(1300 + 1200 * r2()); const p = Math.min(0.95, Math.max(0.3, 0.66 + 0.05 * nz())); extra.push({ orden: o++, subgrupo: `2018-I S${i}`, estrato: '2018-I', unidades: n, casos: Math.round(p * n), fase: 'II' }); }
  const wb = new ExcelJS.Workbook(); wb.creator = 'IA LEAN SIX SIGMA'; leeme(wb, true); hojaProyecto(wb, { ...proyecto, fuente_datos: proyecto.fuente_datos + ' Corte 2: se agregan 4 semanas simuladas de 2018-I (semilla 2027).' });
  hojaTabla(wb, 'Mediciones', [...med, ...extra].map(m => [m.orden, m.subgrupo, m.estrato, null, m.unidades, m.casos, null, m.fase]));
  hojaTabla(wb, 'SIPOC', sipoc); hojaTabla(wb, 'VOC_CTQ', voc); hojaTabla(wb, 'Causas', causas); hojaTabla(wb, 'AMEF', amef); hojaTabla(wb, 'Alternativas', alts); hojaTabla(wb, 'Economia', eco); hojaTabla(wb, 'Control', control); diccionario(wb);
  await wb.xlsx.writeFile(`${out}/05_Demo1_corte2_datos_nuevos.xlsx`);
}
// ───────── Archivo con errores a propósito ─────────
{
  const wb = new ExcelJS.Workbook(); leeme(wb, true); hojaProyecto(wb, { ...proyecto, y_tipo: 'porcentaje' });
  const m = med.map(x => [x.orden, x.subgrupo, x.estrato, null, x.unidades, x.casos, null, x.fase]); m[1][5] = -5; m[3][4] = 12.5; m[4][0] = 1;
  hojaTabla(wb, 'Mediciones', m); hojaTabla(wb, 'SIPOC', sipoc); diccionario(wb);
  wb.getWorksheet('Leeme')!.addRow(['ARCHIVO CON ERRORES', 'Contiene 4 errores a propósito: y_tipo inválido, casos negativo, unidades decimal y orden duplicado. Sirve para probar el panel de validación.']);
  await wb.xlsx.writeFile(`${out}/05_PRUEBA_con_errores.xlsx`);
}
console.log('ok', med.filter(m => m.fase === 'II').map(m => `${m.subgrupo}:${m.casos}/${m.unidades}`).join(' '));
