# Auditoría general — 5-dic-2026

Alcance: página de GitHub Pages (portada y demo), accesos directos con el logo, lo que conviene conservar de versiones
anteriores, mejoras para la terminal y proveedores de API para cerrar las brechas. Nada de esto cambia los límites
duros del mandato: sin órdenes ni dinero real, solo `127.0.0.1`, datos por vía legal y solo proveedores gratuitos
mientras el usuario no apruebe un pago.

## 1. GitHub Pages: estado comprobado

| Prueba | Resultado |
|---|---|
| `node scripts/auditar_estatico.cjs` sobre las 23 secciones, Mesa y Oficina | 0 consultas sin respuesta, 0 errores de consola, 0 cajas de error |
| Enlaces internos de la portada nueva (copia local idéntica a Pages) | todos 200 |
| Ancho a 375 px (celular) | sin desplazamiento horizontal |
| Modo claro y oscuro | ambos correctos; botón para cambiar y respeta el del sistema |
| Manifiesto e íconos en portada, demo y terminal local | 200; `start_url` correcto en las tres (`./`, `/lynx-market/terminal/`, `/`) |
| Pruebas Node | 55/55 |

Lo que la demo **no puede** hacer, por diseño (requiere servidor y claves, y así lo dice la portada): descargar datos
reales, importar archivos, bajar el Excel, Telegram y calcular con especificaciones distintas de las precalculadas.
No es un faltante: publicarlo exigiría exponer claves o la terminal fuera de la PC.

### Cambios aplicados

- **Portada rediseñada** (`sitio/index.html`): barra fija con logo, héroe con llamada a la demo, cifras, ocho funciones,
  galería de las 28 capturas con filtros por grupo, visor ampliado y enlace directo a cada sección de la demo,
  sección «Llévala como app», tres formas de correrla, metadatos Open Graph para compartir el enlace y aviso legal.
- **Logo en accesos directos** (`scripts/iconos_pwa.cjs`): PNG 32/180/192/512, versión *maskable* (Android recorta sin
  cortar el trazo), `favicon.ico`, `apple-touch-icon` y `manifest.json` en la portada, la estación, la demo y la terminal
  local (index, 404, Mesa, Oficina, Cuaderno y Laboratorio). Celular: «Agregar a pantalla principal»; PC: «Instalar
  Lynx Market» en Chrome o Edge; Windows local: `launcher\crear-acceso-directo.ps1` (ya usaba `lynx-market.ico`).
- `pages.yml` publica ahora `manifest.json` e `iconos/`. `.claude/launch.json` suma `pages-local` (copia de Pages en
  `data/_pages_local`, puerto 8770) para revisar antes de publicar.

## 2. Auditoría A — cambios de versiones anteriores que conviene conservar

Solo lo que ayuda al proyecto; lo retirado a propósito y sin valor se queda fuera.

| # | Qué | Desde | Estado | Recomendación |
|---|---|---|---|---|
| A1 | Regla «ningún modelo con ventaja no demostrada» (1/N, Holm, holdout) | oct | vigente | **Conservar siempre**: es la base de credibilidad de la terminal y del informe |
| A2 | «Datos y fuentes»: proveedor, retraso y vigencia; nunca precio vencido como vigente | 29-oct | vigente | Conservar; es límite duro |
| A3 | Costos: `terminal/costos.py` exige aprobación de cualquier cobro | 1-nov | vigente | Conservar; protege la regla de solo gratuitos |
| A4 | Motor en proceso aparte de prioridad baja (plan 79 s → 3–4 s) | 10-nov | vigente | Conservar |
| A5 | Portafolio principal y escenario real sin reglas del Reto | 14-nov | vigente | Conservar; los datos del Reto siguen archivados (`data/archivo/`) |
| A6 | Demo que guarda en el navegador (portafolios, principal, bitácora, listas) | 27-nov | vigente | Conservar; pasó la auditoría de hoy |
| A7 | Identidad negro/gris/rojo con contraste medido (`DESIGN.md`) y un solo logo | 1-nov | vigente | Conservar; la portada nueva usa el mismo rojo |
| A8 | Respaldo de 5 copias y archivo íntegro del Reto | 10/17-nov | vigente | Conservar |
| A9 | «Aprender y recursos» (92 fichas, `/api/aprendizaje`) | retirada 28-oct | datos conservados | **Recuperar como enlace dentro de Ayuda** (no como pestaña): material útil para la exposición y para usuarios nuevos, sin volver a cargar la navegación |
| A10 | Cripto (Bitso por ccxt) | retirada 1-nov | conector apagado | Mantener apagado; no aporta al objetivo de largo plazo ni al concurso |
| A11 | Laboratorio de alfa, Quantower, futuros-lab, documentos de trabajo | retirados 1-nov | fuera de la interfaz | No recuperar: eran ruido o dependían de software externo |
| A12 | Textos «al cierre del Reto» en pronóstico y etapas | pendiente 14-nov | sin cambiar | **Actualizar**: el Reto terminó; deben decir «horizonte elegido» |
| A13 | Aviso de terminal apagada (worker de Cloudflare) | 10-nov | sin desplegar | Desplegar cuando el usuario haga `npx wrangler login` (gratis) |
| A14 | Excel de Markowitz rediseñado | 1-nov | revisión visual pendiente | Revisar en un Excel activado (el de esta PC tiene error de activación) |

## 3. Auditoría B — mejoras para la terminal (mayor impacto primero)

| # | Mejora | Impacto | Esfuerzo | Costo |
|---|---|---|---|---|
| B1 | **Cierres BMV completos**: hoy EODHD gratis da 20 consultas/día y ~27 emisoras quedan sin el cierre del día | Alto (plan y riesgo usan cierres viejos) | Bajo | Gratis con Twelve Data si incluye BMV (verificar); si no, EODHD de pago |
| B2 | **Calendario de resultados** (fecha, hora, BPA estimado y reportado): Mesa › Calendario sigue bloqueado | Alto | Medio | Gratis: SEC 8-K Item 2.02 + Alpha Vantage o FMP |
| B3 | **Macro de México**: tasa objetivo Banxico, INPC y bono M 10 años | Medio | Bajo | Gratis: Banxico SIE e INEGI (confirmar códigos de serie) |
| B4 | Textos del Reto en módulos internos (A12) | Medio (coherencia) | Bajo | — |
| B5 | Recuperar «Aprender y recursos» como enlace en Ayuda (A9) | Medio | Bajo | — |
| B6 | Demo: regenerar con `npm run estatico` cuando cambie la interfaz, para que la exportación incluya los íconos sin parche manual | Medio | Bajo | — |
| B7 | Service worker para abrir la demo sin conexión (caché de la interfaz) | Bajo-medio | Medio | — |
| B8 | GEX y vela en vivo comprobados con mercado abierto | Medio | Bajo (una sesión) | Gratis (Alpaca) |
| B9 | Fundamentales estructurados (balances, márgenes, múltiplos) para la Ficha | Medio | Medio | Gratis: SEC XBRL `companyfacts`; o FMP |
| B10 | Tiempo real verdadero (brecha D-16) | Alto para intradía | Medio | **Solo de pago**: requiere decisión del usuario |

## 4. Tier list de proveedores de API

Criterio: qué brecha cierra, calidad del dato, costo y si encaja con la regla de solo gratuitos. Precios de páginas
de terceros a dic-2026: **verificar en la página oficial antes de contratar** (decisión del usuario).

**S — usar ya (gratis, oficial, cierra brechas):**
- **SEC EDGAR** (sin clave): 8-K Item 2.02 para fechas de resultados y XBRL `companyfacts` para fundamentales (B2, B9).
- **Banxico SIE** (token ya configurado): tasa objetivo, CETES, bono M (B3).
- **FRED** (clave ya configurada): curva de EE. UU., DGS30 y macro.
- **INEGI API de indicadores** (token gratuito nuevo): INPC (B3).

**A — gratis con límites, muy útiles:**
- **Twelve Data Basic** (clave ya configurada): 800 créditos/día; si incluye BMV, cierra B1 sin pagar.
- **Financial Modeling Prep Basic**: 250 consultas/día sin tarjeta; calendario de resultados, fundamentales y múltiplos (B2, B9).
- **Alpha Vantage** (clave ya configurada): 25/día; calendario de resultados en CSV (B2).
- **Alpaca** (ya configurado): SIP con 15 min de retraso, IEX en vivo y opciones indicativas (B8).
- **Tiingo** (ya configurado): cierres de EE. UU. de buena calidad.

**B — gratis pero limitado o con condiciones:**
- **Finnhub Free**: 60/min, uso personal; el calendario económico es premium y la profundidad del de resultados no está confirmada.
- **Massive (antes Polygon.io) Basic**: 5/min, fin de día, 2 años de historia; solo EE. UU.
- **EODHD Free** (en uso): 20/día; es el cuello de botella de B1.

**C — de pago con mejor relación calidad/precio (requiere aprobación):**
- **EODHD All World**: ≈ USD 19.99/mes; quita el tope de la BMV y del SIC (B1 completo).
- **FMP Starter**: ≈ USD 22–29/mes; fundamentales y calendario sin tope estricto.
- **Massive Starter**: ≈ USD 29/mes; EE. UU. con 15 min de retraso e historia amplia.

**D — de pago caro o solo para casos avanzados:**
- **Massive Advanced** ≈ USD 199/mes (tiempo real de EE. UU., B10); **Twelve Data Grow** ≈ USD 79/mes;
  **Databento** (libro de órdenes y futuros, por uso); **Finnhub** de pago (≈ USD 50–3,500/mes).

**Descartados:** scraping de Yahoo, Investing.com, Nasdaq o la BMV (términos o robots lo prohíben), y cualquier
fuente sin licencia de uso.

**Orden sugerido sin gastar:** INEGI → códigos SIE de Banxico → SEC 8-K/XBRL → prueba única de BMV en Twelve Data →
FMP Basic para el calendario. Si la prueba de Twelve Data falla, la única compra con impacto alto y bajo costo es
EODHD All World.

Fuentes de precios y planes: [Finnhub](https://finnhub.io/pricing), [FMP](https://site.financialmodelingprep.com/api/pricing-md),
[Massive (apicostcalc)](https://apicostcalc.com/blog/polygon-massive-rebrand-api-pricing.html),
[EODHD](https://eodhd.com/pricing), [EODHD planes](https://eodhd.com/help/plans), y `docs/prompt-codex-proveedores-20261101.md`.

## 5. Segunda pasada (5-dic-2026, tarde)

Aplicado:
- **«Aprender y recursos» en Ayuda** (B5 cerrado): 92 fichas con filtros por área, costo y búsqueda, 11 documentos,
  4 indicadores y 35 cursos; en la terminal local y en la demo (respuesta grabada de `/api/aprendizaje`). Prueba Node nueva.
- **Página de GitHub Pages como producto**: barra de vidrio que se oculta al bajar, héroe con ventana 3D, línea que se
  dibuja, tarjetas flotantes, cinta de capacidades, cifras que cuentan, cuadrícula *bento* con brillo que sigue al cursor,
  pasos, galería con filtros y visor, planes (Demo, Local, Codespaces; todos $0), niveles de proveedores (S/A/B/C) con
  ejemplos de código en pestañas (iniciar, `.env` con nombres de variables, API local) y botón Copiar, instalación como
  app, preguntas frecuentes y cierre. Transición de tema con *View Transitions*; animaciones apagadas con
  «reducir movimiento»; el contenido se ve aunque no haya JavaScript.
- **Banner del repositorio**: `node scripts/banner.cjs` → `docs/banner.png` (README) y `docs/social-preview.png`
  (vista previa al compartir la página). README con banner, enlaces y distintivos de pruebas y Pages.

Comprobado: enlaces internos 200, 375 px sin desplazamiento horizontal, modo claro y oscuro, pestañas de código y
visor de capturas. Demo: 0 faltantes y 0 errores.

Pendiente del usuario:
- **Vista previa en GitHub**: subir `docs/social-preview.png` en Settings › General › Social preview (no hay API para hacerlo).
- **NQ Academy**: no se encontró un sitio oficial con ese nombre (solo cursos de NQ con nombres parecidos). El diseño
  siguió patrones de sitios profesionales de datos y trading (planes, niveles de API, documentación con código, tema
  oscuro). Con el enlace exacto se puede ajustar.

## 6. Tercera pasada (6-dic-2026): auditoría de pendientes y cambios aplicados

| ID | Estado | Qué se hizo / por qué sigue abierto |
|---|---|---|
| B3 | **Cerrado** | Conector Banxico SIE activado (gratuito, 20 consultas/día, `[centro_investigacion.banxico_sie]` en `config/local.toml`). Mesa › Macro: tasa objetivo 6.25 % (5-dic), bono M 10 años 9.28 % (promedio de nov) e INPC 147.026 (oct). Se refresca cada 24 h con el motor. |
| B4 | **Cerrado** | Ocho textos fijos de la interfaz que seguían hablando del Reto (simulador, cuenta, portal, etapa, comisión, «Costos del Reto», Acelera Academy) pasan a la cartera real; mismo cambio en la demo. Los textos condicionados a `reto_activo` y los datos archivados se conservan. |
| B6 | **Cerrado** | El exportador ya no deja la demo sin íconos al vaciar la carpeta: copia los rojos de `sitio/iconos`, escribe un manifest propio y publica `terminal/sw.js`. |
| B7 | **Cerrado** | Service worker de la demo (red primero, copia de lo visitado). Comprobado: con el servidor apagado la demo vuelve a abrir (47 bloques, controlada por el SW). La terminal local no lo registra. |
| B9 | **Cerrado** | `terminal/fundamentales_sec.py`: SEC XBRL `companyfacts` (gratis) → ingresos, márgenes, ROE, pasivo/capital, BPA diluido, flujo operativo y P/U en la Ficha. 17 emisoras descargadas; XOM (nuevo holding) y TSM (20-F) quedan SIN DATO con el motivo. 2 pruebas nuevas. |
| Excel | **Cerrado** | El Excel de Gemini usaba `COVARIANCE.S` sin el prefijo interno `_xlfn.` (#¿NOMBRE? en LibreOffice y Excel). Se corrigieron 257 fórmulas en el XML sin tocar valores ni la gráfica (original en `*_original.xlsx`); Sharpe 3.1257, volatilidad 14.57 %. Reemplazado en Drive con el mismo enlace. |
| Excel | **Cerrado** | Portafolio definitivo: la columna Re(P) de la comparación medía 3 y salía «###»; ahora 11. Mismos números (Re 4.08 %, RI 2.54 %, Sharpe 1.40). Reemplazado en Drive (versión 2, mismo enlace). |
| B1 | Abierto | Cierres BMV completos: EODHD gratis da 20/día y Twelve Data BMV exige plan Pro (excluido por la regla de gratuidad). Decisión del usuario. |
| B2 | Abierto | Calendario de resultados con hora antes/después de la apertura: no hay fuente gratuita que la confirme; sigue SIN DATO por diseño. |
| B8 | Abierto | GEX y vela en vivo requieren mercado abierto (lunes 8-dic, 8:30 CDMX). |
| B10 | Abierto | Tiempo real verdadero: solo de pago. |
| ZIP | Abierto | El ZIP de Drive (95 MB) conserva las versiones anteriores de los dos Excel corregidos; los archivos sueltos ya están actualizados. |
| Social preview | Usuario | Subir `docs/social-preview.png` en GitHub › Settings › General (ajuste de la cuenta). |

Pruebas: Python 971 aprobadas antes de los cambios + 5 de Ficha y fundamentales; Node 56/56; demo estática sin faltantes ni errores.

## 7. Auditoría de cierre (6-dic-2026, noche)

**Entregables en Drive** (tamaño comparado con la copia local; mismo enlace de siempre):

| Archivo | Drive | Local | Estado |
|---|---|---|---|
| ZIP de entrega | 99,535,154 | 99,535,154 (SHA-256 2ba5706a…) | Reconstruido con los 4 Excel corregidos; 25 entradas, `testzip` sin errores |
| Excel de Gemini | 78,683 | 78,683 | `_xlfn.` en 257 fórmulas; sin #¿NOMBRE? |
| Portafolio definitivo | 65,668 | 65,668 | Re(P) visible |
| Revisión de Gemini | 19,541 | 19,541 | Versión 2 |
| Plantilla oficial | 13,578 | 13,578 | Versión 2 |
| Informe PDF / Guion PDF | 1,567,042 / 181,602 | iguales | Sin cambios |
| Propuesta Markowitz, código y CSV de Gemini | 193,768 / 56,429 / 41,712 | iguales al ZIP | Sin cambios |
| Videos horizontal y TikTok | 48,316,264 / 45,661,860 | iguales al ZIP | Sin cambios |

**Público**: página, demo, `sw.js`, banner, vista previa social, repositorio y YouTube responden 200. Demo estática: 0 faltantes, 0 errores.
**Terminal local**: estado, cartera, propuestas, plan de acción, riesgo, universo, aprendizaje, portafolios, macro, ficha y backtests responden 200.
**Seguridad**: historial completo de Git (todas las ramas, 341,852 líneas de diferencias) sin secretos con los patrones de `scripts/escanear_secretos.py`; ningún `.env`, `local.toml` ni `equipo.json` versionado; patrones de claves solo en el escáner y sus pruebas.
**Pruebas**: Python 974 sin fallas (pytest código 0); Node 56/56.

**Hallazgo que decide el usuario**: la carpeta de Drive y el ZIP están compartidos como «cualquier persona con el enlace puede
**editar**». Durante la presentación cualquiera con el enlace podría modificar o borrar archivos. Recomendado: «lector».

**Fuera de alcance sin decisión o sin mercado**: B1 (BMV completa, de pago), B2 (hora de resultados sin fuente gratuita),
B8 (requiere mercado abierto), B10 (tiempo real, de pago) y la vista previa social (ajuste de la cuenta de GitHub).

## 8. Excel en la paleta del proyecto (6-dic-2026, noche)

Los cinco Excel de la entrega (Gemini, plantilla oficial, portafolio definitivo, revisión de Gemini y propuesta de Markowitz)
traían azules, verdes, amarillos y naranjas (encabezados de Gemini, tema de Office, paleta heredada y comentarios).
`scripts/recolorear_excel.py` cambia solo los valores de color del XML: neutros y tokens de DESIGN.md se conservan, los rojos
pasan a #D94848/#B42626 y cualquier otro tono al gris de la misma luminancia (el contraste con el texto no cambia); el acento 1
del tema pasa al rojo de marca. Una verificación interna exige que, fuera de los colores, cada parte del libro sea idéntica.
Resultado: 0 colores fuera de blanco, rojo, negro y gris. El generador `terminal/excel_markowitz.py` dejó de usar verde, azul y
naranja (series en negro y gris; entradas en gris muy claro con borde rojo punteado).

Drive: los cinco Excel y el ZIP reconstruido se reemplazaron con los mismos enlaces. Juego para la maestra regenerado (29 págs.).
Pruebas: 977 aprobadas (47 min); Node 56/56; 3 pruebas nuevas o ajustadas (`tests/test_recolorear_excel.py`, `tests/test_excel_identidad.py`).
No se recolorearon `docs/terminal-pro-20261101-evidencia/excel/*` (evidencia histórica «antes/después» del 1-nov).

## 9. Drive en solo lectura (6-dic-2026, noche)

La carpeta de entregables de Drive pasó de «cualquiera con el enlace: editor» a «lector». Los archivos heredan el permiso:
se comprobaron los 17 archivos y carpetas que cita el mensaje a la maestra, y todos tienen el rol `reader`. Los enlaces no cambian.
En el mensaje final, los tres Google Docs (informe, guion de la exposición y guion del video) se citan con `/view` en vez de
`/edit`, y la frase quedó así: «Cualquier persona con el enlace puede ver los archivos (solo lectura)».
Verificación sin sesión (curl): los 19 enlaces del mensaje responden 200 con el título del archivo correcto.
Guion corregido: el bloque 7 decía «tomó nuestros 12 instrumentos» y la tarjeta «16 instrumentos»; ahora dice «partió de nuestros
12 instrumentos, los completó hasta 16 con los mejores del Ranking» (`scripts/guion_exposicion.cjs`). Google Doc, PDF y ZIP
(99,572,623 bytes, SHA-256 `590b091f…b929`) actualizados en Drive con los mismos enlaces; siguen en solo lectura.
