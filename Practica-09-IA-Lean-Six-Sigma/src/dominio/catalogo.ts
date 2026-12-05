// Catálogo DMAIC: herramientas, pregunta que responden, datos que requieren, variables (glosario) y fórmulas en LaTeX.
// Es la fuente única para la interfaz, el Excel 08 y los documentos.
import type { Etapa } from './contrato05';

export interface Variable { simbolo: string; nombre: string; significado: string; unidad: string }
export interface Formula { nombre: string; tex: string; lectura: string }
export interface Herramienta {
  id: string; etapa: Etapa; nombre: string; pregunta: string; hojas: string[]; condiciones: string; salida: string;
  variables: Variable[]; formulas: Formula[];
}
export const ETAPAS: { id: Etapa; nombre: string; proposito: string }[] = [
  { id: 'D', nombre: 'Definir', proposito: 'Delimitar el problema, el indicador Y, el alcance, la meta y el beneficio esperado.' },
  { id: 'M', nombre: 'Medir', proposito: 'Establecer la línea base de Y, su estabilidad y su desempeño frente a la meta o especificación.' },
  { id: 'A', nombre: 'Analizar', proposito: 'Identificar y priorizar las causas X que explican el comportamiento de Y.' },
  { id: 'I', nombre: 'Mejorar', proposito: 'Elegir y evaluar soluciones sobre las causas priorizadas y estimar su impacto y ahorro.' },
  { id: 'C', nombre: 'Controlar', proposito: 'Sostener la mejora: plan de control, vigilancia estadística y riesgo residual.' },
];

const V = (simbolo: string, nombre: string, significado: string, unidad: string): Variable => ({ simbolo, nombre, significado, unidad });
const F = (nombre: string, tex: string, lectura: string): Formula => ({ nombre, tex, lectura });

export const HERRAMIENTAS: Herramienta[] = [
  // ───────────── DEFINIR ─────────────
  { id: 'D1', etapa: 'D', nombre: 'Acta del proyecto (Project Charter)', pregunta: '¿Qué problema se resuelve, con qué indicador, hasta qué meta y con qué beneficio esperado?',
    hojas: ['Proyecto', 'Mediciones'], condiciones: 'Campos obligatorios de la hoja Proyecto completos; la línea base se calcula de Mediciones (fase I).',
    salida: 'Ficha del proyecto con brecha a la meta, completitud del acta y evaluación económica preliminar.',
    variables: [
      V('Y', 'Indicador del proceso', 'Resultado del proceso que se quiere mejorar.', 'unidad de Y'),
      V('Y_0', 'Línea base', 'Valor de Y medido antes de la mejora (fase I).', 'unidad de Y'),
      V('Y^{*}', 'Meta', 'Valor de Y que se busca alcanzar.', 'unidad de Y'),
      V('\\Delta', 'Brecha', 'Distancia entre la meta y la línea base.', 'unidad de Y (pp si es %)'),
      V('B', 'Beneficio anual estimado', 'Beneficio económico proyectado por año en Definir.', 'moneda/año'),
      V('I_0', 'Inversión', 'Recursos para implantar la mejora.', 'moneda'),
      V('h', 'Horizonte', 'Periodo de evaluación económica.', 'meses'),
      V('PB', 'Periodo de recuperación (payback)', 'Meses necesarios para recuperar la inversión con el beneficio mensual.', 'meses'),
    ],
    formulas: [
      F('Brecha a la meta', '\\Delta = Y^{*} - Y_0', 'Cuánto debe moverse Y. Si Y es una proporción se expresa en puntos porcentuales (pp).'),
      F('Beneficio neto en el horizonte', 'BN = B\\,\\frac{h}{12} - I_0', 'Beneficio acumulado en h meses menos la inversión.'),
      F('Periodo de recuperación', 'PB = \\frac{I_0}{B/12}', 'Meses para recuperar la inversión.'),
      F('Completitud del acta', 'C_{acta} = \\frac{\\text{campos llenos}}{\\text{campos del acta}} \\times 100\\%', 'Porcentaje de los 16 campos de la plantilla de acta que tienen contenido.'),
    ] },
  { id: 'D2', etapa: 'D', nombre: 'SIPOC', pregunta: '¿Dónde empieza y termina el proceso, quién lo alimenta y quién recibe su resultado?',
    hojas: ['SIPOC'], condiciones: 'Al menos un elemento en cada columna (S, I, P, O, C); se recomiendan 4 a 7 pasos de proceso.',
    salida: 'Mapa de alto nivel con proveedores, entradas, pasos, salidas y clientes, y su verificación de completitud.',
    variables: [
      V('S', 'Supplier — Proveedor', 'Quien entrega insumos o información al proceso.', '—'),
      V('I', 'Input — Entrada', 'Insumo, dato o solicitud que el proceso transforma.', '—'),
      V('P', 'Process — Proceso', 'Paso principal del proceso, en orden.', '—'),
      V('O', 'Output — Salida', 'Resultado que entrega el proceso.', '—'),
      V('C', 'Customer — Cliente', 'Quien recibe y valora la salida.', '—'),
    ],
    formulas: [F('Regla de completitud', '\\forall e \\in \\{S,I,P,O,C\\}:\\; n_e \\geq 1 \\;\\wedge\\; 4 \\leq n_P \\leq 7', 'Cada columna tiene al menos un elemento y el proceso se describe en 4 a 7 pasos (nivel macro).')] },
  { id: 'D3', etapa: 'D', nombre: 'Voz del cliente → CTQ (Kano)', pregunta: '¿Qué necesita el cliente y cómo se convierte en una característica medible?',
    hojas: ['VOC_CTQ'], condiciones: 'Cada fila con voz del cliente, necesidad, CTQ, indicador, unidad y especificación.',
    salida: 'Árbol VOC → necesidad → CTQ con su indicador y especificación; clasificación Kano.',
    variables: [
      V('VOC', 'Voice of the Customer — Voz del cliente', 'Expresión del cliente sobre lo que espera.', '—'),
      V('CTQ', 'Critical to Quality — Crítico para la calidad', 'Característica medible que satisface la necesidad.', 'según indicador'),
      V('LSL/LSE', 'Especificación', 'Límite o meta aceptable para el CTQ.', 'unidad del CTQ'),
      V('Kano', 'Modelo Kano', 'Básica: su falta genera insatisfacción. Desempeño: más es mejor. Atractiva: sorprende.', '—'),
    ],
    formulas: [F('Trazabilidad', '\\text{VOC} \\rightarrow \\text{Necesidad} \\rightarrow \\text{CTQ} \\rightarrow (\\text{indicador},\\ \\text{unidad},\\ \\text{especificación})', 'Cada necesidad debe terminar en un indicador medible con su especificación.')] },

  // ───────────── MEDIR ─────────────
  { id: 'M1', etapa: 'M', nombre: 'Carta de control (P, X̄–R o I–MR)', pregunta: '¿El proceso es estable o presenta causas especiales de variación?',
    hojas: ['Mediciones'], condiciones: 'Proporción → carta P (unidades y casos por subgrupo). Continuo con subgrupos de igual tamaño 2–10 → X̄–R. Continuo individual → I–MR. Datos en orden temporal (fase I).',
    salida: 'Gráfico con línea central y límites, puntos fuera de control y rachas; decisión de estabilidad.',
    variables: [
      V('n_i', 'Tamaño del subgrupo i', 'Unidades observadas en el subgrupo i.', 'unidades'),
      V('d_i', 'Casos del subgrupo i', 'Unidades con la característica contada.', 'unidades'),
      V('p_i', 'Proporción del subgrupo i', 'Casos divididos entre unidades del subgrupo.', 'proporción (%)'),
      V('\\bar{p}', 'p barra (línea central, LC)', 'Proporción global ponderada por el tamaño de los subgrupos.', 'proporción (%)'),
      V('LSC_i,\\ LIC_i', 'Límites superior e inferior de control', 'Rango de variación esperada por causas comunes (±3σ).', 'misma unidad'),
      V('\\bar{x}_j,\\ R_j', 'Media y rango del subgrupo j', 'Promedio y diferencia máx–mín de cada subgrupo.', 'unidad de Y'),
      V('\\bar{\\bar{x}},\\ \\bar{R}', 'Gran media y rango medio', 'Promedios de las medias y de los rangos.', 'unidad de Y'),
      V('MR_t', 'Rango móvil', 'Diferencia absoluta entre observaciones consecutivas.', 'unidad de Y'),
      V('A_2, D_3, D_4, d_2, E_2', 'Constantes SPC', 'Factores tabulados según el tamaño del subgrupo.', 'adimensional'),
    ],
    formulas: [
      F('Carta P — proporción del subgrupo', 'p_i = \\frac{d_i}{n_i}', 'Fracción de casos en el subgrupo i.'),
      F('Carta P — línea central ponderada', '\\bar{p} = \\frac{\\sum_i d_i}{\\sum_i n_i}', 'Se ponderan los subgrupos por su tamaño (no es el promedio simple de las p_i).'),
      F('Carta P — límites por subgrupo', 'LSC_i,\\,LIC_i = \\bar{p} \\pm 3\\sqrt{\\frac{\\bar{p}(1-\\bar{p})}{n_i}},\\quad \\text{acotados a } [0,1]', 'Cada subgrupo tiene sus límites porque su tamaño cambia.'),
      F('Carta X̄', 'LSC,\\,LIC = \\bar{\\bar{x}} \\pm A_2\\,\\bar{R}', 'Vigila la ubicación (media) del proceso.'),
      F('Carta R', 'LSC = D_4\\,\\bar{R},\\quad LIC = D_3\\,\\bar{R}', 'Vigila la dispersión dentro de los subgrupos.'),
      F('Carta I', 'LSC,\\,LIC = \\bar{x} \\pm E_2\\,\\overline{MR},\\quad E_2 = 2.66', 'Para observaciones individuales.'),
      F('Carta MR', 'MR_t = |x_t - x_{t-1}|,\\quad LSC = 3.267\\,\\overline{MR}', 'Vigila la variación entre observaciones consecutivas.'),
      F('Reglas de señal', '\\text{R1: } x \\notin [LIC, LSC] \\qquad \\text{R2: 8 puntos seguidos del mismo lado de } LC', 'Una señal indica causa especial que debe investigarse.'),
    ] },
  { id: 'M2', etapa: 'M', nombre: 'Desempeño y capacidad (DPMO, nivel sigma, Cp/Cpk)', pregunta: '¿Qué tan lejos está el proceso de cumplir la meta o la especificación?',
    hojas: ['Mediciones', 'Proyecto'], condiciones: 'Proporción: unidades y casos, y si los casos son conformes o defectos. Continuo: LIE y/o LSE en Proyecto; σ dentro desde la carta.',
    salida: 'Línea base, DPU, DPMO, rendimiento y nivel Z (proporción) o Cp, Cpk, Pp, Ppk, Cpm y PPM fuera (continuo).',
    variables: [
      V('N', 'Unidades totales', 'Suma de unidades observadas en la fase I.', 'unidades'),
      V('D', 'Defectos', 'Unidades que no cumplen el requisito (si los casos son conformes: N − casos).', 'unidades'),
      V('DPU', 'Defectos por unidad', 'Defectos entre unidades.', 'defectos/unidad'),
      V('DPMO', 'Defectos por millón de oportunidades', 'Defectos por cada millón de oportunidades de error.', 'ppm'),
      V('Y_{rend}', 'Rendimiento', 'Fracción de oportunidades sin defecto.', 'proporción (%)'),
      V('Z_{LP},\\ Z_{CP}', 'Nivel sigma de largo y corto plazo', 'Cuantil normal del rendimiento; el de corto plazo suma el desplazamiento convencional de 1.5σ.', 'σ'),
      V('\\mu,\\ \\sigma', 'Media y desviación', 'σ_dentro = R̄/d₂ (o MR̄/1.128); σ_global = desviación muestral s.', 'unidad de Y'),
      V('LIE,\\ LSE,\\ T', 'Especificaciones y objetivo', 'Límites inferior/superior de especificación y valor objetivo.', 'unidad de Y'),
      V('C_p,\\ C_{pk}', 'Capacidad potencial y real', 'Amplitud de la especificación frente a la variación; Cpk incluye el centrado.', 'adimensional'),
      V('P_p,\\ P_{pk}', 'Desempeño global', 'Igual que Cp/Cpk con σ global.', 'adimensional'),
    ],
    formulas: [
      F('Defectos por unidad', 'DPU = \\frac{D}{N}', 'Promedio de defectos por unidad.'),
      F('DPMO', 'DPMO = \\frac{D}{N \\cdot m} \\times 10^{6}', 'm = oportunidades por unidad (1 si cada unidad cumple o no cumple).'),
      F('Rendimiento', 'Y_{rend} = 1 - \\frac{D}{N\\,m}', 'Proporción de oportunidades sin defecto.'),
      F('Nivel sigma', 'Z_{LP} = \\Phi^{-1}(Y_{rend}),\\qquad Z_{CP} = Z_{LP} + 1.5', 'Φ⁻¹ es la inversa de la normal estándar. Convención de desplazamiento de 1.5σ declarada.'),
      F('Capacidad potencial', 'C_p = \\frac{LSE - LIE}{6\\,\\sigma_{dentro}}', 'Requiere dos especificaciones.'),
      F('Capacidad real', 'C_{pk} = \\min\\left(\\frac{LSE-\\mu}{3\\sigma_{dentro}},\\ \\frac{\\mu-LIE}{3\\sigma_{dentro}}\\right)', 'Usa el lado más cercano a la media (lado limitante).'),
      F('Capacidad respecto al objetivo', 'C_{pm} = \\frac{LSE-LIE}{6\\sqrt{\\sigma^{2} + (\\mu - T)^{2}}}', 'Penaliza la distancia de la media al objetivo T.'),
      F('Fracción fuera de especificación', 'PPM = 10^{6}\\left[\\Phi\\!\\left(\\frac{LIE-\\mu}{\\sigma}\\right) + 1 - \\Phi\\!\\left(\\frac{LSE-\\mu}{\\sigma}\\right)\\right]', 'Estimación bajo normalidad con σ global.'),
    ] },
  { id: 'M3', etapa: 'M', nombre: 'Estratificación', pregunta: '¿Algún estrato (periodo, canal, sede, turno) concentra el problema?',
    hojas: ['Mediciones'], condiciones: 'Columna estrato con al menos 2 valores distintos.',
    salida: 'Indicador por estrato con su peso en el total; estrato con peor desempeño.',
    variables: [
      V('N_e', 'Unidades del estrato e', 'Suma de unidades de los subgrupos del estrato.', 'unidades'),
      V('p_e', 'Proporción del estrato e', 'Casos del estrato entre sus unidades.', 'proporción (%)'),
      V('w_e', 'Peso del estrato', 'Participación del estrato en el total de unidades.', '%'),
      V('\\bar{x}_e,\\ s_e', 'Media y desviación del estrato', 'Para datos continuos.', 'unidad de Y'),
    ],
    formulas: [F('Proporción del estrato', 'p_e = \\frac{\\sum_{i \\in e} d_i}{\\sum_{i \\in e} n_i}', 'Ponderada por tamaño.'), F('Peso del estrato', 'w_e = \\frac{N_e}{\\sum_e N_e}', 'Importancia relativa del estrato en el volumen.')] },

  // ───────────── ANALIZAR ─────────────
  { id: 'A1', etapa: 'A', nombre: 'Diagrama de Ishikawa (6M)', pregunta: '¿Qué causas potenciales, agrupadas por familia, pueden explicar el efecto?',
    hojas: ['Causas'], condiciones: 'Causas clasificadas en las familias 6M.',
    salida: 'Diagrama causa–efecto con el peso de cada familia según la frecuencia de sus causas.',
    variables: [V('6M', 'Familias de causas', 'Personas, Métodos, Máquinas, Materiales, Medición, Medio ambiente.', '—'), V('f_k', 'Frecuencia de la causa k', 'Veces observada o reportada.', 'casos'), V('F_g', 'Frecuencia de la familia g', 'Suma de frecuencias de sus causas.', 'casos')],
    formulas: [F('Peso de cada familia', 'F_g = \\sum_{k \\in g} f_k,\\qquad \\%_g = \\frac{F_g}{\\sum_g F_g}\\times 100\\%', 'Indica qué familia concentra las causas reportadas.')] },
  { id: 'A2', etapa: 'A', nombre: 'Diagrama de Pareto', pregunta: '¿Cuáles son las pocas causas vitales que concentran la mayor parte del problema?',
    hojas: ['Causas'], condiciones: 'Frecuencias comparables (mismo periodo y regla de conteo).',
    salida: 'Causas ordenadas con porcentaje y acumulado; grupo vital hasta el 80 %.',
    variables: [V('f_k', 'Frecuencia de la causa k', 'Base del ordenamiento.', 'casos'), V('\\%_k', 'Participación', 'Frecuencia de la causa sobre el total.', '%'), V('A_k', 'Acumulado', 'Suma de participaciones hasta la causa k (orden descendente).', '%')],
    formulas: [F('Participación', '\\%_k = \\frac{f_k}{\\sum_j f_j} \\times 100\\%', ''), F('Acumulado', 'A_k = \\sum_{j \\leq k} \\%_j', 'Orden descendente de frecuencia.'), F('Grupo vital', '\\text{vital} = \\{k : A_{k-1} < 80\\%\\}', 'Criterio 80/20 orientativo.')] },
  { id: 'A3', etapa: 'A', nombre: 'AMEF — número de prioridad de riesgo', pregunta: '¿Qué modos de falla representan el mayor riesgo y deben atenderse primero?',
    hojas: ['AMEF'], condiciones: 'S, O y D en escala 1–10 con sentido declarado (10 = peor).',
    salida: 'Modos de falla ordenados por NPR; marcados como críticos si NPR ≥ 200 o S ≥ 9.',
    variables: [V('S', 'Severidad', 'Gravedad del efecto (10 = más grave).', '1–10'), V('O', 'Ocurrencia', 'Frecuencia de la causa (10 = más frecuente).', '1–10'), V('D', 'Detección', 'Dificultad para detectar antes de que llegue al cliente (10 = indetectable).', '1–10'), V('NPR', 'Número de prioridad de riesgo', 'Producto de S, O y D.', '1–1000')],
    formulas: [F('Prioridad de riesgo', 'NPR = S \\times O \\times D', 'Prioriza; el mismo NPR puede venir de perfiles distintos, por eso S ≥ 9 se revisa siempre.'), F('Criterio crítico', '\\text{crítico} \\iff NPR \\geq 200 \\;\\vee\\; S \\geq 9', 'Umbral configurable del sistema.')] },

  // ───────────── MEJORAR ─────────────
  { id: 'I1', etapa: 'I', nombre: 'Matriz de priorización ponderada', pregunta: '¿Qué alternativa de mejora conviene implementar primero?',
    hojas: ['Alternativas', 'Proyecto'], condiciones: 'Puntajes 1–5 (5 = más favorable) en impacto, factibilidad, costo y riesgo; pesos en Proyecto (por defecto 40/25/20/15).',
    salida: 'Alternativas ordenadas por puntaje ponderado; la primera es la recomendada.',
    variables: [V('x_{aj}', 'Puntaje', 'Puntaje de la alternativa a en el criterio j (1–5).', 'puntos'), V('w_j', 'Peso del criterio j', 'Importancia relativa.', '%'), V('P_a', 'Puntaje ponderado', 'Promedio ponderado de la alternativa a.', '1–5'), V('P^{\\%}_a', 'Puntaje normalizado', 'P_a llevado a escala 0–100.', '%')],
    formulas: [F('Puntaje ponderado', 'P_a = \\frac{\\sum_j w_j\\,x_{aj}}{\\sum_j w_j}', ''), F('Normalización', 'P^{\\%}_a = \\frac{P_a - 1}{4} \\times 100\\%', '0 % = peor posible, 100 % = mejor posible.')] },
  { id: 'I2', etapa: 'I', nombre: 'Escenario de mejora y costo–beneficio', pregunta: '¿Cuánto mejora Y y cuánto se ahorra al implementar la propuesta?',
    hojas: ['Economia', 'Mediciones', 'Proyecto'], condiciones: 'Costos anuales base y propuestos; inversión; mediciones de fase II o meta como escenario.',
    salida: 'Y antes/después, ahorro anual, ROI, VAN, payback y equivalente en USD con tipo de cambio oficial.',
    variables: [
      V('C_B,\\ C_P', 'Costo anual base y propuesto', 'Suma de costos operativos anuales en cada escenario.', 'moneda/año'),
      V('C_N', 'Costos recurrentes nuevos', 'Costos anuales que agrega la propuesta.', 'moneda/año'),
      V('A', 'Ahorro anual', 'Reducción neta del costo anual.', 'moneda/año'),
      V('I_0', 'Inversión', 'Desembolso inicial.', 'moneda'),
      V('r', 'Tasa de descuento', 'Costo de oportunidad anual del capital.', '%'),
      V('n', 'Años del horizonte', '⌈h/12⌉.', 'años'),
      V('VAN', 'Valor actual neto', 'Ahorros descontados menos inversión.', 'moneda'),
      V('ROI', 'Retorno sobre la inversión', 'Ganancia neta en el horizonte sobre la inversión.', '%'),
      V('TC', 'Tipo de cambio', 'Soles por dólar (oficial SBS, venta) consultado en línea.', 'PEN/USD'),
    ],
    formulas: [
      F('Ahorro anual', 'A = C_B - C_P - C_N', 'Ahorro neto de costos recurrentes.'),
      F('Ahorro relativo', 'A_{\\%} = \\frac{A}{C_B} \\times 100\\%', ''),
      F('Valor actual neto', 'VAN = -I_0 + \\sum_{t=1}^{n} \\frac{A}{(1+r)^{t}}', ''),
      F('Retorno sobre la inversión', 'ROI = \\frac{A\\,\\frac{h}{12} - I_0}{I_0} \\times 100\\%', ''),
      F('Periodo de recuperación', 'PB = \\frac{I_0}{A/12}', 'En meses.'),
      F('Conversión a dólares', 'A_{USD} = \\frac{A_{PEN}}{TC}', 'Con el tipo de cambio vigente y su fecha.'),
    ] },

  { id: 'I3', etapa: 'I', nombre: 'Simulación Monte Carlo del ahorro', pregunta: '¿Qué tan seguro es el ahorro si los costos reales varían respecto a lo estimado?',
    hojas: ['Economia', 'Mediciones', 'Proyecto'], condiciones: 'Costos base y propuestos e inversión en Economia; 5 000 iteraciones con semilla fija 2026 (resultado reproducible).',
    salida: 'Rango probable del ahorro y del VAN (percentiles 5, 50 y 95), probabilidad de VAN positivo y, si hay fase II, probabilidad de cumplir la meta.',
    variables: [
      V('U \\sim \\mathcal{U}(0,1)', 'Número aleatorio', 'Valor uniforme generado con semilla (mulberry32).', 'adimensional'),
      V('\\mathrm{Tri}(a,c,b)', 'Distribución triangular', 'Mínimo a, valor más probable c y máximo b de cada importe.', 'moneda'),
      V('\\pm 15\\%,\\ \\pm 5\\%,\\ \\pm 10\\%', 'Variación supuesta', 'Costos propuestos ±15 %, costo base ±5 %, inversión ±10 %.', '%'),
      V('A^{(k)},\\ VAN^{(k)}', 'Resultado de la iteración k', 'Ahorro y VAN calculados con los importes simulados.', 'moneda'),
      V('P_{5},\\ P_{50},\\ P_{95}', 'Percentiles', 'Valor por debajo del cual cae el 5 %, 50 % y 95 % de las iteraciones.', 'moneda'),
      V('\\Pr(VAN>0)', 'Probabilidad de crear valor', 'Proporción de iteraciones con VAN positivo.', '%'),
    ],
    formulas: [
      F('Muestra triangular (transformada inversa)', 'x = \\begin{cases} a + \\sqrt{U(b-a)(c-a)} & U < \\frac{c-a}{b-a} \\\\ b - \\sqrt{(1-U)(b-a)(b-c)} & \\text{en otro caso} \\end{cases}', 'Genera importes cercanos al estimado, con colas acotadas.'),
      F('Ahorro simulado', 'A^{(k)} = C_B^{(k)} - C_P^{(k)} - C_N^{(k)}', ''),
      F('VAN simulado', 'VAN^{(k)} = -I_0^{(k)} + A^{(k)} \\sum_{t=1}^{n} (1+r)^{-t}', ''),
      F('Probabilidad de VAN positivo', '\\Pr(VAN>0) \\approx \\frac{1}{K}\\sum_{k=1}^{K} \\mathbb{1}[VAN^{(k)}>0],\\quad K = 5000', 'Estimación por frecuencia relativa.'),
      F('Probabilidad de cumplir la meta (proporción)', 'p \\sim \\mathrm{Beta}(D_{II}+1,\\ N_{II}-D_{II}+1),\\quad \\Pr(p \\geq Y^{*})', 'Usa los conteos de la fase II.'),
    ] },

  // ───────────── CONTROLAR ─────────────
  { id: 'C1', etapa: 'C', nombre: 'Plan de control', pregunta: '¿Quién vigila qué indicador, con qué frecuencia y qué hace ante una desviación?',
    hojas: ['Control'], condiciones: 'Indicador, fórmula, frecuencia, responsable, meta, umbral y reacción en cada fila.',
    salida: 'Plan con verificación de completitud y vínculo con Y y las causas X.',
    variables: [V('Y,\\ X', 'Indicadores vigilados', 'Resultado del proceso (Y) y causas controlables (X).', 'según indicador'), V('U', 'Umbral de alerta', 'Condición que dispara la reacción.', 'según indicador'), V('C_{plan}', 'Completitud del plan', 'Filas con los 7 campos completos.', '%')],
    formulas: [F('Completitud del plan', 'C_{plan} = \\frac{\\text{filas completas}}{\\text{filas}} \\times 100\\%', 'Un control sin responsable o sin reacción no es operable.')] },
  { id: 'C2', etapa: 'C', nombre: 'Carta de control fase II (antes vs. después)', pregunta: '¿El proceso después de la mejora se mantiene dentro de los nuevos estándares y cambió frente a la línea base?',
    hojas: ['Mediciones'], condiciones: 'Mediciones de fase II (columna fase = II), comparadas con los límites calculados en la fase I.',
    salida: 'Gráfico con fase I y fase II, señales de cambio, Y antes y después.',
    variables: [V('LC_I,\\ LSC_I,\\ LIC_I', 'Límites de la fase I', 'Calculados con la línea base y congelados.', 'unidad de Y'), V('\\bar{Y}_{II}', 'Y en fase II', 'Indicador posterior a la mejora.', 'unidad de Y'), V('\\delta', 'Cambio', 'Diferencia entre fase II y fase I.', 'unidad de Y (pp si es %)')],
    formulas: [F('Cambio del indicador', '\\delta = \\bar{Y}_{II} - \\bar{Y}_{I}', 'Positivo es favorable si “mayor es mejor”.'), F('Regla de evaluación', 'y_t^{II} \\notin [LIC_I, LSC_I] \\Rightarrow \\text{señal de cambio}', 'Si la señal va en la dirección deseada, la mejora se confirma y se recalculan límites con la nueva base.')] },
  { id: 'C3', etapa: 'C', nombre: 'AMEF residual (riesgo después de las acciones)', pregunta: '¿Cuánto se redujo el riesgo con las acciones implementadas?',
    hojas: ['AMEF'], condiciones: 'S, O y D posteriores a la acción (s_post, o_post, d_post).',
    salida: 'NPR antes y después y reducción porcentual por modo de falla.',
    variables: [V('NPR_0,\\ NPR_1', 'NPR antes y después', 'Prioridad de riesgo inicial y residual.', '1–1000'), V('R_{\\%}', 'Reducción del riesgo', 'Disminución relativa del NPR.', '%')],
    formulas: [F('Riesgo residual', 'NPR_1 = S_1 \\times O_1 \\times D_1', ''), F('Reducción', 'R_{\\%} = \\frac{NPR_0 - NPR_1}{NPR_0} \\times 100\\%', '')] },
];

export const herramienta = (id: string) => HERRAMIENTAS.find(h => h.id === id)!;
export const ESTADOS = [
  { id: 'listo', nombre: 'Listo', icono: '✔', significado: 'La herramienta tiene datos válidos y su resultado está calculado.' },
  { id: 'revision', nombre: 'Requiere revisión', icono: '⚠', significado: 'Calculada, pero con advertencias o señales que requieren una decisión.' },
  { id: 'pendiente', nombre: 'Por completar', icono: '○', significado: 'Faltan datos (hoja o columnas) para ejecutarla.' },
  { id: 'error', nombre: 'Error', icono: '✖', significado: 'Los datos no permiten el cálculo (p. ej., inválidos o insuficientes).' },
  { id: 'noaplica', nombre: 'No aplica', icono: '—', significado: 'La herramienta no corresponde al tipo de dato del proyecto.' },
] as const;
export const NATURALEZAS = [
  { id: 'OBSERVADO', significado: 'Dato medido en el proceso real.' },
  { id: 'SINTETICO', significado: 'Dato construido para pruebas o demostración.' },
  { id: 'SIMULADO', significado: 'Resultado de un modelo o simulación; requiere confirmación con datos reales.' },
  { id: 'PROYECTADO', significado: 'Estimación a futuro basada en supuestos declarados.' },
];
