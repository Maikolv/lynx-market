// Guion del pitch de 5 minutos para la Repentina (8-dic-2026), con las cifras de entregables/repentina/resultados.json.
//   node scripts/pitch_5min.cjs   → entregables/repentina/Pitch_5_minutos_Lynx_Market.pdf (y .md con el mismo texto)
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const RAIZ = path.resolve(__dirname, ".."), DIR = path.join(RAIZ, "entregables", "repentina");
const r = JSON.parse(fs.readFileSync(path.join(DIR, "resultados.json"), "utf8"));
const pct = (x, n = 1) => `${(x * 100).toFixed(n)} %`;
const o = r.optimo, u = r.uno_n, t = r.optimo_tope25, s = r.simulacion.mejor;

const bloques = [
  ["0:00–0:40", "Miguel", "Apertura y problema",
    `Somos el equipo Lynx Market. El reto de hoy es lograr el mejor equilibrio entre riesgo y rendimiento sin depender de una sola apuesta. Lo decimos con experiencia: en el Reto Actinver pusimos casi 50 % en Micron y cerramos en −21.56 %. Hoy les mostramos cómo la IA nos ayuda a no repetirlo.`,
    "Pantalla: portada del documento de la repentina."],
  ["0:40–1:30", "Daniela", "Fases 1 y 2: universo y estadística",
    `Tomamos los 10 activos que tuvimos en las etapas 1 y 2 del Reto: Micron, Grupo México, AMD, el ETF QQQ, Alpek, Applied Materials, NVIDIA, Exxon, Novavax y Pfizer. Usamos sus cierres mensuales de 2026 en pesos, calculamos el cambio porcentual de cada mes, el rendimiento y la volatilidad anualizados y la matriz de covarianza. El dato clave: Exxon y Pfizer se mueven al revés que Micron, AMD y Applied Materials.`,
    "Pantalla: tablas de la Gema (estadística y covarianza)."],
  ["1:30–2:30", "Valeria", "Fases 3 y 4: simulación y frontera",
    `Generamos 10,000 portafolios al azar, todos suman 100 % y sin ventas en corto. Con ellos trazamos la frontera eficiente y buscamos el de mayor Sharpe, usando CETES 28 de 6.19 % como tasa libre de riesgo. El óptimo rinde ${pct(o.rend)} esperado con ${pct(o.riesgo)} de riesgo y un Sharpe de ${o.sharpe.toFixed(2)}. Repartir en partes iguales tiene ${pct(u.riesgo)} de riesgo y Sharpe de ${u.sharpe.toFixed(2)}: con casi el mismo rendimiento, la mitad del riesgo.`,
    "Pantalla: gráfica de la frontera (estrella roja = máximo Sharpe)."],
  ["2:30–4:00", "Miguel", "Fase 5: la Gema en vivo",
    `Esta es nuestra Gema de Gemini, «lynx-market-portafolio-optimo». Google acaba de convertir las Gems en habilidades, y ahí vive la nuestra. Le damos el archivo de precios y ella ejecuta las fases 1 a 4, grafica y explica. Y funciona como simulador: le pedimos un tope de 25 % por emisora y un millón de pesos, y recalcula: Sharpe de ${t.sharpe.toFixed(2)} con ${pct(t.riesgo)} de riesgo, más repartido. Comprobamos todo con nuestro propio código en Python y salió idéntico.`,
    "Pantalla: Gemini con la conversación «Portafolio Óptimo Lynx Market». Plan B: capturas del documento."],
  ["4:00–5:00", "Camila", "Cierre",
    `Tres ideas. Una: diversificar baja el riesgo más que cualquier acción sola; el óptimo tiene menos riesgo que el activo menos volátil. Dos: la IA acelera el análisis, pero no adivina el futuro; son solo 11 meses de datos. Tres: la decisión sigue siendo nuestra. Esto es un ejercicio escolar y no es asesoría de inversión. Gracias, somos Lynx Market.`,
    "Pantalla: resumen y QR de los recursos."],
];
const preguntas = [
  ["¿Por qué tanto Pfizer y Exxon?", "Porque se mueven al revés que Micron, AMD y Applied Materials (correlación de −0.38 a −0.58): cuando esos chips caen, ellos sostienen la cartera."],
  ["¿Por qué el mejor simulado no es el óptimo?", `Diez mil intentos al azar se acercan (Sharpe ${s.sharpe.toFixed(2)}), pero el optimizador encuentra la punta exacta (${o.sharpe.toFixed(2)}).`],
  ["¿Es confiable con 11 meses?", "No para predecir: el error de estimación es grande. Sirve para mostrar el método y comparar contra 1/N."],
  ["¿Qué hizo Gemini y qué hicieron ustedes?", "Gemini es la Gema y los Excel del portafolio óptimo; Lynx Market lo programamos antes con Claude y Codex; las decisiones fueron nuestras."],
];
const md = `# Pitch de 5 minutos · Lynx Market · Repentina 8-dic-2026\n\n${bloques.map((b) => `## ${b[0]} · ${b[1]} · ${b[2]}\n\n«${b[3]}»\n\n_${b[4]}_\n`).join("\n")}\n## Preguntas probables\n\n${preguntas.map((p) => `- **${p[0]}** ${p[1]}`).join("\n")}\n`;
fs.writeFileSync(path.join(DIR, "Pitch_5_minutos_Lynx_Market.md"), md);
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 14mm; } body { font-family: "Century Gothic", Arial, sans-serif; font-size: 11pt; line-height: 1.4; color: #111; }
h1 { font-size: 18pt; margin: 0; } .sub { color: #555; margin-bottom: 10px; }
.b { border-left: 6px solid #B42626; padding: 4px 12px; margin: 10px 0; page-break-inside: avoid; }
.h { font-weight: bold; } .h span { color: #B42626; } .p { color: #555; font-size: 9.5pt; font-style: italic; }
.q { font-size: 10pt; } .q b { color: #B42626; }
</style></head><body><h1>Pitch de 5 minutos · Lynx Market</h1><div class="sub">Repentina «Finanzas en la Era de la IA» · 8 de diciembre de 2026 · Exposición 17:30 h</div>
${bloques.map((b) => `<div class="b"><div class="h"><span>${b[0]}</span> · ${b[1]} · ${b[2]}</div><div>«${b[3]}»</div><div class="p">${b[4]}</div></div>`).join("")}
<h3>Preguntas probables</h3>${preguntas.map((p) => `<p class="q"><b>${p[0]}</b> ${p[1]}</p>`).join("")}
<p class="p">Los cuatro integrantes deben estar presentes. Antes: abrir Gemini en la conversación de la Gema y el PDF de la repentina.</p></body></html>`;
(async () => {
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  const p = await b.newPage(); await p.setContent(html);
  const salida = path.join(DIR, "Pitch_5_minutos_Lynx_Market.pdf");
  await p.pdf({ path: salida, format: "Letter", printBackground: true }); await b.close();
  console.log(salida);
})();
