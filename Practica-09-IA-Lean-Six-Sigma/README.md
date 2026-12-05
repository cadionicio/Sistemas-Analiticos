<div align="center">

# IA Lean Six Sigma

**Mejora de procesos con DMAIC: de los datos al ahorro, con estadística, simulación y un asistente de IA**

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Preact](https://img.shields.io/badge/Preact-673AB8?style=flat-square&logo=preact&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-47848F?style=flat-square&logo=electron&logoColor=white)
![SQLite](https://img.shields.io/badge/sql.js-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat-square&logo=chartdotjs&logoColor=white)
![Claude](https://img.shields.io/badge/IA-Claude%20API-D97757?style=flat-square&logo=anthropic&logoColor=white)
![Pruebas](https://img.shields.io/badge/pruebas-32%20aprobadas-success?style=flat-square)
![Versión](https://img.shields.io/badge/versión-1.0.0-informational?style=flat-square)

<img src="docs/capturas/W02_inicio.png" alt="Pantalla de inicio" width="85%">

</div>

---

## Descripción

**IA Lean Six Sigma** guía un proyecto de mejora de procesos a través de las cinco etapas de **DMAIC** (Definir, Medir, Analizar, Mejorar y Controlar). En cada etapa aplica herramientas estadísticas sobre los datos de la organización, entrega un veredicto claro de cada resultado y termina con la pregunta que importa: **cuánto se ahorra al implementar la mejora**.

Sirve para cualquier tipo de organización. Incluye dos casos de demostración:

- **Matrícula universitaria**: datos de atributo (conforme / no conforme), con cartas P.
- **Lavandería LAVACLIN**: datos continuos (pesajes), con cartas X̄–R.

## Funcionalidades

### 15 herramientas en las 5 etapas de DMAIC

| Etapa | Herramientas |
|---|---|
| **D**efinir | Acta del proyecto · SIPOC · Voz del cliente → CTQ (Kano) |
| **M**edir | Carta de control (P, X̄–R, I–MR) · Desempeño y capacidad (DPMO, nivel sigma, Cp/Cpk) · Estratificación |
| **A**nalizar | Diagrama de Ishikawa (6M) · Diagrama de Pareto · AMEF con número de prioridad de riesgo |
| **M**ejorar (Improve) | Matriz de priorización ponderada · Escenario de mejora y costo–beneficio · Simulación Monte Carlo del ahorro |
| **C**ontrolar | Plan de control · Carta de control fase II (antes vs. después) · AMEF residual |

### Pensado para decidir

- **Semáforo por herramienta**: cada resultado se clasifica como Bien, Atención, Crítico o Sin datos, con reglas explícitas.
- **Fórmulas visibles**: cada tabla y gráfico muestra sus fórmulas (LaTeX) y una leyenda de variables, con símbolo, significado y unidad.
- **Gráficos interactivos**: resaltar series, ver el detalle de un punto y ampliar con el ratón.
- **Simulación Monte Carlo** con semilla fija, para obtener el rango probable del ahorro y no un solo número optimista.
- **Progreso DMAIC**: muestra el avance según las herramientas revisadas en el corte de datos vigente.

### Conectado

- **Asistente de IA (Claude)**: explica el resultado de cada herramienta y sugiere la siguiente decisión. Solo recibe el resumen de la herramienta, nunca datos personales.
- **Tipo de cambio en vivo**: valoriza los ahorros con la serie oficial del **BCRP** (la que usa SUNAT) y usa una referencia de mercado como respaldo.
- Sin clave de IA o sin conexión, **el sistema sigue funcionando**.

### Datos y seguridad

- **Carga desde Excel** con validación por nombre de hoja y de columna, y reporte de errores fila por fila.
- **Cortes versionados**: volver a cargar el mismo proyecto crea un corte nuevo, sin perder el historial.
- **Usuarios y roles**: Administrador, Analista y Consulta. Los permisos se verifican en la interfaz y otra vez en el repositorio de datos.
- **Contraseñas** con PBKDF2-SHA256. La **clave de la API** se guarda cifrada con AES-GCM 256 y solo se descifra en memoria.
- **Exportación** de resultados globales y por etapa y herramienta a Excel.

## Capturas

| | |
|:-:|:-:|
| <img src="docs/capturas/W05_carta_grafico.png" width="100%"><br>Carta de control | <img src="docs/capturas/W06_ishikawa.png" width="100%"><br>Diagrama de Ishikawa |
| <img src="docs/capturas/W07_pareto.png" width="100%"><br>Diagrama de Pareto | <img src="docs/capturas/W09_montecarlo.png" width="100%"><br>Simulación Monte Carlo |
| <img src="docs/capturas/W12_resultados.png" width="100%"><br>Resultados y ahorro | <img src="docs/capturas/W01_ingreso.png" width="100%"><br>Ingreso |

## Stack tecnológico

| Tecnología | Uso en el proyecto |
|---|---|
| **TypeScript** | Lenguaje de toda la aplicación |
| **Preact** | Interfaz de usuario ligera basada en componentes |
| **Vite + vite-plugin-singlefile** | Compila todo en un único archivo HTML |
| **sql.js (SQLite WASM)** | Base de datos: archivo `.sqlite` en el EXE, IndexedDB en el navegador |
| **Chart.js + chartjs-plugin-zoom** | Gráficos interactivos |
| **KaTeX** | Fórmulas matemáticas renderizadas, sin fuentes externas |
| **ExcelJS** | Carga y exportación de Excel |
| **WebCrypto** | Hash de contraseñas y cifrado de la clave de la API |
| **API de Anthropic (Claude)** | Asistente de IA |
| **Electron** | Ejecutable portable de Windows con el mismo código del HTML |
| **Vitest · Playwright** | Pruebas unitarias y de extremo a extremo |

## Arquitectura

```
┌──────────────────────────────────────────────────────┐
│  UI (Preact): app · herramientas · Ishikawa · usuarios│
├──────────────────────────────────────────────────────┤
│  Dominio (funciones puras, sin dependencias)          │
│  estadística · medir · analizar/mejorar · Monte Carlo │
│  motor DMAIC · catálogo · contrato del Excel          │
├──────────────────────────────────────────────────────┤
│  Infraestructura                                      │
│  repositorio SQLite · seguridad · IA · tipo de cambio │
│  importación y exportación de Excel                   │
└──────────────────────────────────────────────────────┘
            ▲                              ▲
     Navegador (HTML)              Electron (EXE)
       IndexedDB               archivo .sqlite en %APPDATA%
```

## Instalación y uso

**Requisitos:** Node.js 20 o superior.

```bash
npm install

npm test          # 32 pruebas unitarias
npm run build     # Genera dist/index.html (versión HTML autocontenida)
npm run exe       # Genera el ejecutable portable de Windows
```

Al abrir la aplicación puedes entrar con el botón **Acceso de demostración**, que no pide contraseña, y cargar uno de los casos de ejemplo desde la propia app.

## Estructura del proyecto

```
├── src/
│   ├── dominio/       # Estadística, herramientas DMAIC, Monte Carlo y motor de cálculo
│   ├── infra/         # Base de datos, seguridad, asistente de IA, tipo de cambio, Excel
│   ├── ui/            # Pantallas y componentes
│   └── recursos/      # Plantilla y casos de ejemplo en Excel
├── electron/          # Ejecutable de escritorio
├── tests/             # Pruebas unitarias y e2e
├── tools/             # Generadores de los datos de ejemplo
└── docs/capturas/     # Capturas de pantalla
```

## Autor

**Cesar Alonso Dionicio Achachagua** · Universidad Nacional de Ingeniería
