<p align="center"><a href="https://maikolv.github.io/lynx-market/"><img src="docs/banner.png" alt="Lynx Market: terminal de análisis de portafolios" width="100%"></a></p>

<h1 align="center">Lynx Market</h1>

<p align="center">
  <a href="https://maikolv.github.io/lynx-market/"><b>Página del proyecto</b></a> ·
  <a href="https://maikolv.github.io/lynx-market/terminal/"><b>Demo en línea</b></a> ·
  <a href="docs/ruta-de-inicio.md">Guía de inicio</a> ·
  <a href="https://codespaces.new/Maikolv/lynx-market?quickstart=1">Codespaces</a>
</p>

<p align="center">
  <a href="https://github.com/Maikolv/lynx-market/actions/workflows/pruebas.yml"><img src="https://github.com/Maikolv/lynx-market/actions/workflows/pruebas.yml/badge.svg" alt="Pruebas"></a>
  <a href="https://github.com/Maikolv/lynx-market/actions/workflows/pages.yml"><img src="https://github.com/Maikolv/lynx-market/actions/workflows/pages.yml/badge.svg" alt="GitHub Pages"></a>
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white" alt="Python 3.12">
  <img src="https://img.shields.io/badge/FastAPI-SQLite-009688?logo=fastapi&logoColor=white" alt="FastAPI y SQLite">
  <img src="https://img.shields.io/badge/datos-solo%20gratuitos-d94848" alt="Solo proveedores gratuitos">
</p>

Terminal local de análisis de portafolios: compara propuestas de inversión contra la cartera real, mide el riesgo, optimiza con Markowitz y muestra una estación de mercado. Nació para el **Reto Actinver 2026** y sigue como herramienta de largo plazo e intradía. Declara su incertidumbre en lugar de prometer certeza.

> Proyecto independiente y educativo: **no está afiliado, patrocinado ni avalado por Grupo Actinver**. El nombre recuerda el Reto Actinver 2026 en el que nació.

**Solo informa y simula.** Ninguna ruta envía órdenes a una casa de bolsa ni al simulador del Reto.

**Sitio (demo pública):** https://maikolv.github.io/lynx-market/ · **Correr desde GitHub:** [![Abrir en Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Maikolv/lynx-market?quickstart=1)

**[Abrir la terminal completa en el navegador (demo, sin instalar) →](https://maikolv.github.io/lynx-market/terminal/)** · [Capturas](#capturas) · [Guía paso a paso](docs/ruta-de-inicio.md)

## Qué hace

| Bloque | Resultado |
|---|---|
| Plan del día | Vende / compra / mantén con cantidad, precio límite, motivo y condición que lo invalida; el mismo texto por Telegram (`/plan`) |
| Propuestas | «Solo acciones» y «Acciones + ETF + fondos», con lentes de máximo rendimiento, perfil y Markowitz (Solver); validación fuera de muestra frente a 1/N |
| Mis portafolios | Perfiles Conservador → Agresivo, Ledoit-Wolf, máximo Sharpe, topes en USD y por sector, Black-Litterman y Excel con Solver precargado |
| Riesgo | VaR/CVaR, contribución por emisora, modos de venta estricto/suave y reglas validadas en 1,600 carteras (2022 → sep-2026) |
| Estación de Mercado | Monitor ordenable, gráfico con proyección 10–90 %, inspector, teclado (`/`, ↑↓, Enter) y vista de celular |
| Flujo | Velas con indicadores, Order Flow (footprint, TPO, POC/VAH/VAL) y Option Flow (Heston, GEX) |
| Laboratorio | Permutación, Holm, preregistro y holdout único; TSM mensual y anomalías de volumen |
| Datos y fuentes | Fuente, moneda, retraso y vigencia de cada dato; un precio vencido nunca se presenta como vigente |
| Alertas | Telegram y escritorio: pérdida del día, cambios entre capturas y avisos por emisora |
| Portafolio principal | Elija en «Mis portafolios» el portafolio que su cartera debe seguir; el plan, Telegram y la nube lo usan como objetivo |
| Asistente | Preguntas en lenguaje natural sobre su cartera y la documentación; motor Claude, **Gemini** (opcional, gratis), Ollama local o respuestas sin IA |

## Capturas

Única sección con imágenes. Cada captura es la página completa de una sección de la demo pública, con **datos simulados** (ninguna cuenta real), tomada de la versión vigente (`node scripts/capturas_readme.cjs`). Se recorren las 23 secciones de la terminal y sus 4 áreas adicionales.

### Mi cuenta

<details open><summary><b>Plan de acción</b> · Qué hacer hoy: vende, compra o mantén cada posición, con cantidad, precio límite, motivo y la condición que lo invalida.</summary>

![Plan de acción](docs/capturas/resumen.png)

</details>

<details><summary><b>Mi portafolio</b> · La cartera registrada: títulos, costo, valor, peso y rendimiento de cada posición.</summary>

![Mi portafolio](docs/capturas/cartera.png)

</details>

<details><summary><b>Riesgo</b> · VaR y CVaR, contribución de cada emisora al riesgo, escenarios y reglas validadas fuera de muestra.</summary>

![Riesgo](docs/capturas/riesgo.png)

</details>

<details><summary><b>Boletas e historial</b> · Boletas e historial: cada captura del portal y los movimientos deducidos entre capturas.</summary>

![Boletas e historial](docs/capturas/tiempo.png)

</details>

<details><summary><b>Alertas</b> · Umbrales de deriva, stop y toma de utilidad; avisos por Telegram y en el escritorio.</summary>

![Alertas](docs/capturas/alertas.png)

</details>

<details><summary><b>Perfil</b> · Perfil de inversión, horizonte y límites que usan las propuestas.</summary>

![Perfil](docs/capturas/perfil.png)

</details>

### Decidir

<details><summary><b>Propuestas</b> · «Solo acciones» y «Acciones + ETF + fondos», con puntuación explicada y validación frente a 1/N.</summary>

![Propuestas](docs/capturas/propuestas.png)

</details>

<details><summary><b>Mis portafolios</b> · Generador con Markowitz (máximo Sharpe, Solver), Black-Litterman, prueba fuera de muestra y portafolio principal; aquí están el portafolio idóneo y el de Gemini.</summary>

![Mis portafolios](docs/capturas/portafolios.png)

</details>

<details><summary><b>Ranking</b> · Universo ordenado por rendimiento ajustado, estabilidad, liquidez y capitalización.</summary>

![Ranking](docs/capturas/ranking.png)

</details>

<details><summary><b>Robustez</b> · Qué tan estables son las propuestas ante cambios en los datos y los supuestos.</summary>

![Robustez](docs/capturas/robustez.png)

</details>

<details><summary><b>Backtesting</b> · Pruebas históricas reproducibles con comisiones y rebalanceo.</summary>

![Backtesting](docs/capturas/backtesting.png)

</details>

<details><summary><b>Modelos</b> · Comparación walk-forward de modelos de pronóstico; ninguno se presenta con ventaja que no esté demostrada.</summary>

![Modelos](docs/capturas/modelos.png)

</details>

<details><summary><b>Plan intradía</b> · Plan intradía: niveles, escenarios y reglas para operar dentro del día (solo informa).</summary>

![Plan intradía](docs/capturas/intradia.png)

</details>

### Mercado y flujo

<details><summary><b>Mercado</b> · Estación de Mercado: monitor ordenable, gráfico con proyección 10–90 %, inspector y atajos de teclado.</summary>

![Mercado](docs/capturas/mercado.png)

</details>

<details><summary><b>Ficha técnica</b> · Ficha técnica del instrumento: velas, medias móviles, RSI, MACD y Bollinger.</summary>

![Ficha técnica](docs/capturas/ficha.png)

</details>

<details><summary><b>Seguimiento</b> · Lista de seguimiento con precio, variación y vigencia de cada dato.</summary>

![Seguimiento](docs/capturas/seguimiento.png)

</details>

<details><summary><b>Movimientos públicos</b> · Movimientos públicos: reportes de la SEC (Formulario 4) y otros avisos de las emisoras.</summary>

![Movimientos públicos](docs/capturas/movimientos.png)

</details>

### Investigar

<details><summary><b>Investigación</b> · Centro de investigación: noticias, reportes y notas por instrumento.</summary>

![Investigación](docs/capturas/investigacion.png)

</details>

<details><summary><b>Asistente</b> · Preguntas en lenguaje natural sobre la cartera y la documentación.</summary>

![Asistente](docs/capturas/asistente.png)

</details>

### Datos y ayuda

<details><summary><b>Datos y fuentes</b> · Datos y fuentes: proveedor, moneda, retraso y vigencia de cada dato; un precio vencido nunca se muestra como vigente.</summary>

![Datos y fuentes](docs/capturas/universo.png)

</details>

<details><summary><b>Ayuda</b> · Guía de uso, glosario y referencias.</summary>

![Ayuda](docs/capturas/ayuda.png)

</details>

<details><summary><b>Apariencia</b> · Modo oscuro o claro, tamaño de letra y densidad.</summary>

![Apariencia](docs/capturas/apariencia.png)

</details>

### Legal

<details><summary><b>Aviso legal</b> · Aviso legal: proyecto escolar independiente, sin órdenes reales y sin asesoría de inversión.</summary>

![Aviso legal](docs/capturas/legal.png)

</details>

### Otras áreas

<details><summary><b>Oficina de inversión</b> · Oficina de inversión: roles que revisan un instrumento y arman un informe.</summary>

![Oficina de inversión](docs/capturas/oficina-inversion.png)

</details>

<details><summary><b>Cuaderno financiero</b> · Cuaderno financiero: prácticas de evaluación de proyectos (VPN, TIR, DCF).</summary>

![Cuaderno financiero](docs/capturas/practica-proyectos-financieros.png)

</details>

<details><summary><b>Mesa de investigación</b> · Mesa de investigación: tablero armable con gráficas, contexto y herramientas del mismo instrumento.</summary>

![Mesa de investigación](docs/capturas/mesa.png)

</details>

<details><summary><b>Laboratorio de secuencias</b> · Laboratorio de secuencias: pruebas estadísticas con preregistro y holdout.</summary>

![Laboratorio de secuencias](docs/capturas/lab-secuencias.png)

</details>

### En celular

<details><summary><b>Mercado en celular (390 px)</b> · La misma estación de Mercado en un celular de 390 px.</summary>

![Mercado en celular (390 px)](docs/capturas/mercado-movil.png)

</details>

## Cómo correr

**[Guía paso a paso](docs/ruta-de-inicio.md)** para abrir la demo pública, usar Codespaces o instalar la terminal en Windows.

### En su PC (Windows)

Requisito: [uv](https://docs.astral.sh/uv/) (`winget install astral-sh.uv`).

```powershell
.\start.bat demo
```

La demo usa datos simulados en `data/demo/` y se abre en `http://127.0.0.1:8765`. Para datos reales, use `.\start.bat` después de configurar sus fuentes.

### Desde GitHub (Codespaces)

**Code → Codespaces → Create codespace on main** (o el botón de arriba). Cuando termine `uv sync`:

```bash
uv run terminal demo --sin-navegador      # demostración
uv run terminal actualizar && uv run terminal iniciar --sin-navegador   # datos reales con su .env
```

El puerto 8765 queda privado a su cuenta. Guía, seguridad y costo (gratis dentro de la cuota personal): [docs/codespaces.md](docs/codespaces.md).

### En el navegador, sin instalar

- [Demo pública en GitHub Pages](https://maikolv.github.io/lynx-market/): estación de Mercado con datos simulados.
- Artifact de Claude (privado del autor): foto de la estación con cierres reales.

Los datos reales no se publican en Pages: las licencias gratuitas de los proveedores no permiten redistribuirlos.

## Datos reales

Copie `.env.example` como `.env` y complete las claves que tenga. Sin ninguna clave ya funcionan el tipo de cambio (FRED), el calendario macro y los titulares. Las propuestas quedan **suspendidas** hasta tener precios: la terminal no simula cotizaciones.

| Fuente | Uso | Credencial |
|---|---|---|
| FRED · Banxico SIE | USD/MXN, CETES 28, bonos | No · `BANXICO_TOKEN` gratuito |
| Tiingo · Alpaca (solo datos) | Cierres de EE. UU. y precio IEX en vivo del SIC/ETF | Claves gratuitas |
| EODHD | Cierres de la BMV | `EODHD_API_KEY` (20/día gratis) |
| SEC EDGAR | Formulario 4, 13F y sectores SIC | `SEC_USER_AGENT` |
| ForexFactory · Seeking Alpha RSS | Calendario macro y titulares | No |
| CSV propio | NAV de fondos, precios, operaciones, universo | No |

Solo proveedores gratuitos: los conectores de pago están bloqueados (`app.solo_proveedores_gratuitos=true`). Matriz completa en [docs/proveedores-gratuitos.md](docs/proveedores-gratuitos.md).

## Comandos

| Comando | Qué hace |
|---|---|
| `uv run terminal iniciar` | Servidor local + motor automático (proceso aparte de prioridad baja) |
| `uv run terminal demo` | Igual, con datos sintéticos |
| `uv run terminal actualizar` | Descarga incremental respetando límites por proveedor |
| `uv run terminal reporte cierre` | Reporte en Markdown (`preapertura`, `cierre`, `semanal`) |
| `uv run terminal investigar` | Experimento walk-forward → validación → prueba |
| `uv run terminal respaldar` | Respaldo verificado (se conservan 5) |
| `uv run terminal telegram` | Configura el chat de Telegram y envía una prueba |

## Cómo probar

```bash
uv run pytest -q                      # ≈ 950 pruebas de Python
node --test tests/*.test.mjs          # 52 pruebas de la interfaz
npm --prefix cloud-alerts test        # 19 pruebas del Worker
uv run python scripts/escanear_secretos.py
```

En cada push a `main`, GitHub Actions corre las pruebas de Python y del Worker sin secretos, y publica `sitio/` en GitHub Pages.

## Estructura

```
terminal/        servidor FastAPI, motor, propuestas, riesgo, Markowitz, flujo, investigación
web/             interfaz HTML/CSS/JS sin build (index.html, app.js, estacion.js, app.css)
config/          ajustes, reglas del Reto, sectores y capitalización
sitio/           portada y estación demo para GitHub Pages
cloud-alerts/    Worker de Cloudflare (aviso de terminal apagada)
tests/           pytest y node:test
docs/            diseño, auditorías, metodología, decisiones y capturas
.devcontainer/   Codespaces
```

## Documentación

| Documento | Contenido |
|---|---|
| [Reporte ejecutivo (PDF)](docs/reporte-ejecutivo/reporte-ejecutivo.pdf) | Cómo funciona, metodología y conceptos para usarla |
| [Guiones del video (TikTok/YouTube)](docs/video/guiones-tiktok.md) | Versiones A y B, storyboard, subtítulos y permisos |
| [Auditoría 23-nov-2026](docs/auditoria-actinver-20261123.md) | Nombre, paridad con Pages, cobertura de precios e Infosel |
| [Video explicativo](docs/video/lynx-market.mp4) | Recorrido narrado de 2 minutos (datos simulados) |
| [Propuesta de stand](docs/propuesta-stand.md) | Recursos, presupuesto y guion para presentar la terminal |
| [Mejoras desde COATL](docs/mejoras-desde-coatl.md) | Indicador de cálculo, historial único, escenario de referencia, QR, axe y documentos generados |
| [Auditoría de incorporaciones](docs/auditoria-incorporaciones-20261115.md) | Asistente con Gemini y otras ideas, con costo y riesgo |
| [Resumen ejecutivo](docs/resumen-ejecutivo.md) | Qué es, estado y decisiones pendientes |
| [Arquitectura](docs/initial-audit.md) · [DESIGN.md](DESIGN.md) | Flujo de datos y sistema visual |
| [Metodología cuantitativa](docs/quant-methodology.md) · [Model card](docs/model-card.md) | Resultados fuera de muestra |
| [Reglas del Reto](docs/actinver-rules.md) | Fragmento oficial y prueba que cubre cada regla |
| [Validación de riesgo](docs/mejora-fable-20261110.md) | Reglas de venta frente a mantener |
| [Decisiones](docs/decisiones.md) · [Seguridad](docs/seguridad.md) | Registro D-01… y checklist con evidencia |
| [CHANGELOG](CHANGELOG.md) | Historial de cambios |

## Seguridad

- Escucha solo en `127.0.0.1`; acepta además el dominio exacto de su propio Codespace o de su Tailscale autorizado.
- CSP estricta, token CSRF y Origin local en toda mutación.
- Secretos solo en `.env` (ignorado por Git); escaneo de secretos en el historial.
- La cuenta del Reto se captura a mano desde el portal: la terminal no inicia sesión ni lo automatiza.

## Aviso

Herramienta de análisis personal. No es asesoría de inversión; los rendimientos esperados son estimaciones inciertas con datos históricos y **ningún modelo tiene ventaja demostrada**. Verifique costos y reglas con su casa de bolsa.
