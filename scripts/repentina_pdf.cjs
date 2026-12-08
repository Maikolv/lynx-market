// Documento de la Repentina «Finanzas en la Era de la IA» (8-dic-2026): fases 1 a 6 y evidencia de la Gema de Gemini.
// Entradas: entregables/repentina/resultados.json (scripts/repentina_gem.py), evidencia/*.jpg, instrucciones_gema.md,
// gema.json (resultados que dio Gemini, copiados de la conversación) y data/medios/equipo.json (privado).
//   node scripts/repentina_pdf.cjs   → entregables/repentina/Repentina_Lynx_Market_Gema_Gemini.pdf
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");

const RAIZ = path.resolve(__dirname, ".."), DIR = path.join(RAIZ, "entregables", "repentina");
const r = JSON.parse(fs.readFileSync(path.join(DIR, "resultados.json"), "utf8"));
const g = JSON.parse(fs.readFileSync(path.join(DIR, "gema.json"), "utf8"));
const eqp = path.join(RAIZ, "data", "medios", "equipo.json");
const eq = fs.existsSync(eqp) ? JSON.parse(fs.readFileSync(eqp, "utf8")) : { integrantes: [] };
const instr = fs.readFileSync(path.join(DIR, "instrucciones_gema.md"), "utf8");
const img = (f) => `data:image/jpeg;base64,${fs.readFileSync(path.join(DIR, "evidencia", f)).toString("base64")}`;
const pct = (x, n = 2) => `${(x * 100).toFixed(n)} %`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const act = r.activos, etapa = (a) => (r.etapa1.includes(a) ? "Etapa 1 · plan inicial" : "Etapa 2 · seguimiento");

// Gráfica: nube de 2,500 portafolios simulados, frontera, activos, óptimo, mejor simulado y 1/N (SVG propio).
function grafica() {
  const W = 760, H = 430, m = { l: 58, r: 20, t: 18, b: 44 };
  const xs = [0, 1.25], ys = [0, 1.75];
  const X = (v) => m.l + ((v - xs[0]) / (xs[1] - xs[0])) * (W - m.l - m.r), Y = (v) => H - m.b - ((v - ys[0]) / (ys[1] - ys[0])) * (H - m.t - m.b);
  const sh = r.simulacion.muestra.map((p) => p[2]), lo = Math.min(...sh), hi = Math.max(...sh);
  const gris = (s) => { const t = (s - lo) / (hi - lo); const c = Math.round(205 - t * 150); return `rgb(${c},${c},${c})`; };
  let o = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Century Gothic, Arial" font-size="11">`;
  for (let v = 0; v <= 1.25001; v += 0.25) o += `<line x1="${X(v)}" y1="${Y(0)}" x2="${X(v)}" y2="${Y(1.75)}" stroke="#e6e6e6"/><text x="${X(v)}" y="${H - m.b + 16}" text-anchor="middle">${Math.round(v * 100)} %</text>`;
  for (let v = 0; v <= 1.75001; v += 0.25) o += `<line x1="${X(0)}" y1="${Y(v)}" x2="${X(1.25)}" y2="${Y(v)}" stroke="#e6e6e6"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v * 100)} %</text>`;
  o += `<text x="${(W + m.l) / 2}" y="${H - 6}" text-anchor="middle" font-weight="bold">Riesgo anual (volatilidad)</text>`;
  o += `<text transform="translate(14 ${(H - m.b + m.t) / 2}) rotate(-90)" text-anchor="middle" font-weight="bold">Rendimiento esperado anual</text>`;
  o += r.simulacion.muestra.map((p) => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="1.6" fill="${gris(p[2])}"/>`).join("");
  const op = r.optimo, rf = r.rf, pend = (op.rend - rf) / op.riesgo;
  o += `<line x1="${X(0)}" y1="${Y(rf)}" x2="${X(0.95)}" y2="${Y(rf + pend * 0.95)}" stroke="#111" stroke-dasharray="5 4"/>`;
  o += `<polyline fill="none" stroke="#B42626" stroke-width="2.5" points="${r.frontera.map((p) => `${X(p.riesgo).toFixed(1)},${Y(p.rend).toFixed(1)}`).join(" ")}"/>`;
  r.estadistica.forEach((e) => { o += `<circle cx="${X(e.vol_anual)}" cy="${Y(e.rend_anual)}" r="3.5" fill="#111"/><text x="${X(e.vol_anual) + 6}" y="${Y(e.rend_anual) - 4}" font-size="10">${e.activo}</text>`; });
  const sim = r.simulacion.mejor, un = r.uno_n;
  o += `<rect x="${X(un.riesgo) - 5}" y="${Y(un.rend) - 5}" width="10" height="10" fill="#fff" stroke="#111" stroke-width="2"/>`;
  o += `<circle cx="${X(sim.riesgo)}" cy="${Y(sim.rend)}" r="6" fill="#fff" stroke="#B42626" stroke-width="2"/>`;
  o += `<path d="M${X(op.riesgo)},${Y(op.rend) - 9} l2.6,6 6.4,.4 -5,4 1.7,6.3 -5.7,-3.5 -5.7,3.5 1.7,-6.3 -5,-4 6.4,-.4z" fill="#B42626" stroke="#111" stroke-width=".6"/>`;
  o += `<circle cx="${X(0)}" cy="${Y(rf)}" r="4" fill="#111"/>`;
  const ley = [["#B42626", "línea", "Frontera eficiente"], ["#111", "guion", `Línea del mercado de capitales (CETES 28 de ${pct(rf)})`],
    ["#B42626", "estrella", `Máximo Sharpe: ${pct(op.rend, 1)} / ${pct(op.riesgo, 1)} / ${op.sharpe.toFixed(2)}`],
    ["#B42626", "circulo", `Mejor de 10,000 simulados: Sharpe ${sim.sharpe.toFixed(2)}`], ["#111", "cuadro", `1/N: Sharpe ${un.sharpe.toFixed(2)}`],
    ["#999", "punto", "Portafolios simulados (más oscuro = mayor Sharpe)"]];
  ley.forEach(([c, t, txt], i) => {
    const y = H - m.b - 104 + i * 16, x = W - 330;
    o += t === "línea" ? `<line x1="${x}" y1="${y}" x2="${x + 18}" y2="${y}" stroke="${c}" stroke-width="2.5"/>`
      : t === "guion" ? `<line x1="${x}" y1="${y}" x2="${x + 18}" y2="${y}" stroke="${c}" stroke-dasharray="5 4"/>`
        : t === "cuadro" ? `<rect x="${x + 4}" y="${y - 5}" width="10" height="10" fill="#fff" stroke="${c}" stroke-width="2"/>`
          : t === "circulo" ? `<circle cx="${x + 9}" cy="${y}" r="5" fill="#fff" stroke="${c}" stroke-width="2"/>`
            : `<circle cx="${x + 9}" cy="${y}" r="4" fill="${c}"/>`;
    o += `<text x="${x + 24}" y="${y + 4}">${esc(txt)}</text>`;
  });
  return o + "</svg>";
}

const tabla = (cab, filas, clase = "") => `<table class="${clase}"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const precios = fs.readFileSync(path.join(DIR, "precios_cierre_mensual_2026_mxn.csv"), "utf8").trim().split("\n").map((l) => l.split(","));
const fmt = (x) => Number(x).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const corr = r.correlacion;
const t25 = r.optimo_tope25;

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 16mm 15mm 16mm 15mm; }
body { font-family: "Century Gothic", Arial, sans-serif; font-size: 10.5pt; color: #111; line-height: 1.38; }
h1 { font-size: 22pt; margin: 0 0 4px; } h2 { font-size: 14pt; border-bottom: 2px solid #B42626; padding-bottom: 3px; margin: 18px 0 8px; page-break-after: avoid; }
h3 { font-size: 11.5pt; margin: 12px 0 6px; page-break-after: avoid; } .rojo { color: #B42626; } .gris { color: #555; }
table { border-collapse: collapse; width: 100%; margin: 6px 0 10px; font-size: 9pt; page-break-inside: avoid; }
th { background: #1F2229; color: #fff; padding: 4px 5px; text-align: left; } td { border-bottom: 1px solid #d0d0d0; padding: 3px 5px; white-space: nowrap; } td:first-child { white-space: normal; }
table.num td:not(:first-child), table.num th:not(:first-child) { text-align: right; } table.mini { font-size: 7.8pt; }
.portada { height: 230mm; display: flex; flex-direction: column; justify-content: center; border-left: 8px solid #B42626; padding-left: 22px; page-break-after: always; }
.caja { border: 1px solid #B42626; border-left: 6px solid #B42626; background: #f6e9e8; padding: 8px 12px; margin: 8px 0; page-break-inside: avoid; }
.ev { width: 100%; border: 1px solid #bbb; margin: 4px 0 2px; } .pie { font-size: 8.5pt; color: #555; margin-bottom: 10px; }
pre { white-space: pre-wrap; font-family: Consolas, monospace; font-size: 8.3pt; background: #f2f2f2; border: 1px solid #ccc; padding: 8px; }
.salto { page-break-before: always; } .ok { color: #111; font-weight: bold; }
</style></head><body>
<section class="portada">
  <div class="gris">Finanzas en la Era de la IA · Repentina · 8 de diciembre de 2026</div>
  <h1>Portafolio óptimo con Inteligencia Artificial</h1>
  <div style="font-size:15pt" class="rojo">Equipo <b>Lynx Market</b> · Gema de Google Gemini «lynx-market-portafolio-optimo»</div>
  <p style="max-width:150mm">Fases 1 a 6 de la repentina: universo de las etapas 1 y 2 del Reto Actinver, estadística mensual, simulación de 10,000
  portafolios, frontera eficiente con máximo Sharpe, la Gema que calcula, simula y explica, y el pitch de 5 minutos.</p>
  <p><b>Integrantes:</b> ${eq.integrantes.map(esc).join(", ")}</p>
  <p class="gris">Proyecto escolar independiente, sin afiliación con Grupo Actinver. No es asesoría de inversión.</p>
</section>

<h2>Resumen</h2>
<div class="caja">Con los 10 activos que tuvo nuestra cartera en el Reto y sus cierres mensuales de 2026 en pesos, el portafolio de
<b>máximo Sharpe</b> rinde <b>${pct(r.optimo.rend)}</b> anual esperado con <b>${pct(r.optimo.riesgo)}</b> de riesgo (Sharpe <b>${r.optimo.sharpe.toFixed(2)}</b>),
contra ${pct(r.uno_n.riesgo)} de riesgo y Sharpe ${r.uno_n.sharpe.toFixed(2)} de repartir en partes iguales. La Gema de Gemini llegó a
<b>los mismos pesos y cifras</b> que nuestro cálculo independiente en Python (tabla de la sección 5.3).</div>

<h2>Fase 1 · Universo</h2>
<p>Retomamos los activos de la etapa 1 (plan inicial) y la etapa 2 (seguimiento) de nuestra cartera en el Reto Actinver 2026. ACTDUAL B
(fondo de Actinver) queda fuera porque no tiene una serie pública de precios. Cierres mensuales de Investing.com, del 31 de diciembre de 2025
al 30 de noviembre de 2026 (12 cierres, ${r.n_rendimientos} rendimientos). Los activos de EE. UU. se convierten a pesos con el tipo de cambio del mismo día.</p>
${tabla(["Activo", "Etapa", "Cierre dic-2025 (MXN)", "Cierre nov-2026 (MXN)"], act.map((a, i) => [a, etapa(a), fmt(precios[1][i + 1]), fmt(precios[precios.length - 1][i + 1])]), "num")}
<h3>Cierres mensuales en pesos</h3>
${tabla(precios[0], precios.slice(1).map((f) => [f[0], ...f.slice(1).map(fmt)]), "num mini")}

<h2 class="salto">Fase 2 · Estadística</h2>
<p>Cambio porcentual mensual de cada activo; rendimiento promedio anualizado (promedio mensual × 12) y volatilidad anualizada
(desviación estándar mensual × √12). Matriz de covarianza anualizada (covarianza mensual × 12).</p>
${tabla(["Activo", "Rend. mensual prom.", "Vol. mensual", "Rend. anual", "Vol. anual"], r.estadistica.map((e) => [e.activo, pct(e.rend_mensual), pct(e.vol_mensual), pct(e.rend_anual), pct(e.vol_anual)]), "num")}
<h3>Matriz de covarianza anualizada</h3>
${tabla(["", ...act], act.map((a, i) => [a, ...r.covarianza_anual[i].map((x) => x.toFixed(4))]), "num mini")}
<h3>Matriz de correlación</h3>
${tabla(["", ...act], act.map((a, i) => [a, ...corr[i].map((x) => x.toFixed(2))]), "num mini")}
<p class="pie">XOM y PFE se mueven en sentido contrario a MU, AMD y AMAT (por ejemplo, XOM–AMD ${corr[act.indexOf("XOM")][act.indexOf("AMD")].toFixed(2)} y
PFE–AMAT ${corr[act.indexOf("PFE")][act.indexOf("AMAT")].toFixed(2)}): por eso ayudan a bajar el riesgo del portafolio.</p>

<h2 class="salto">Fases 3 y 4 · Simulación, frontera eficiente y óptimo</h2>
<p>${r.simulacion.n.toLocaleString("es-MX")} portafolios aleatorios con pesos de Dirichlet (suman 100 %, sin ventas en corto, semilla ${r.simulacion.semilla}).
La frontera eficiente es el mínimo riesgo para cada rendimiento; el óptimo es el de máximo Sharpe con CETES 28 de ${pct(r.rf)} como tasa libre de riesgo.</p>
${grafica()}
${tabla(["Activo", "Máximo Sharpe (óptimo)", "Mejor simulado", "1/N", "Máximo Sharpe con tope de 25 %"],
  [...act.map((a) => [a, pct(r.optimo.pesos[a]), pct(r.simulacion.mejor.pesos[a]), pct(1 / act.length), pct(t25.pesos[a])]),
    ["<b>Rendimiento esperado anual</b>", pct(r.optimo.rend), pct(r.simulacion.mejor.rend), pct(r.uno_n.rend), pct(t25.rend)],
    ["<b>Riesgo anual</b>", pct(r.optimo.riesgo), pct(r.simulacion.mejor.riesgo), pct(r.uno_n.riesgo), pct(t25.riesgo)],
    ["<b>Sharpe</b>", r.optimo.sharpe.toFixed(2), r.simulacion.mejor.sharpe.toFixed(2), r.uno_n.sharpe.toFixed(2), t25.sharpe.toFixed(2)]], "num")}
<p class="pie">El óptimo exacto (optimizador SLSQP) supera al mejor de los 10,000 simulados: la simulación muestra la forma de la nube y el optimizador encuentra la punta.
El tope de 25 % por emisora reparte más el dinero a costa de un Sharpe un poco menor.</p>

<h2 class="salto">Fase 5 · La Gema de Gemini</h2>
<p>Creamos en Google Gemini la Gema <b>«lynx-market-portafolio-optimo»</b>. En diciembre de 2026 Google convirtió las Gems en
<b>«habilidades»</b> (aviso abajo): la Gema vive ahí con las mismas instrucciones y se activa desde cualquier chat. Recibe el archivo de
precios, ejecuta código de Python para las fases 1 a 4, grafica la frontera, explica los resultados y funciona como <b>simulador</b>:
el usuario cambia la tasa, el tope por emisora, los activos o el monto y la Gema recalcula y dice qué cambió.</p>
<h3>5.1 Evidencia: creación</h3>
<img class="ev" src="${img("00_aviso_gems_ahora_habilidades.jpg")}"><div class="pie">Aviso de Google: «Tus Gems ahora son habilidades».</div>
<img class="ev" src="${img("01_habilidad_instrucciones.jpg")}"><div class="pie">Nombre, descripción e instrucciones de la Gema.</div>
<img class="ev" src="${img("02_habilidad_instalada.jpg")}"><div class="pie">La Gema instalada en la cuenta del equipo.</div>
<h3 class="salto">5.2 Instrucciones completas de la Gema</h3>
<pre>${esc(instr)}</pre>
<h3 class="salto">5.3 Evidencia: la Gema calculando</h3>
<img class="ev" src="${img("03_gema_frontera.jpg")}"><div class="pie">Frontera eficiente que graficó la Gema con los 10,000 portafolios.</div>
<img class="ev" src="${img("04_gema_estadistica.jpg")}"><div class="pie">Fases 1 y 2: universo y estadística anualizada.</div>
<img class="ev" src="${img("05_gema_covarianza.jpg")}"><div class="pie">Matriz de covarianza y correlación.</div>
<img class="ev" src="${img("06_gema_pesos.jpg")}"><div class="pie">Fases 3 y 4: óptimo exacto, mejor simulado y 1/N.</div>
<img class="ev" src="${img("07_gema_interpretacion.jpg")}"><div class="pie">Explicación de resultados y del efecto de la diversificación.</div>
${(g.simulador || []).map(([f, pie]) => `<img class="ev" src="${img(f)}"><div class="pie">${esc(pie)}</div>`).join("")}
<h3>Comprobación independiente: Gema contra Python</h3>
${tabla(["Cifra", "Gema de Gemini", "Python del equipo (scripts/repentina_gem.py)", "¿Coincide?"], g.comparacion.map((c) => [c[0], c[1], c[2], c[1] === c[2] ? "<span class='ok'>Sí</span>" : "Revisar"]), "num")}
<p class="pie">Conversación con la Gema: ${esc(g.enlace)} (fecha: 8-dic-2026). El código de Lynx Market lo programamos con Claude y Codex;
la Gema y los Excel del portafolio óptimo son de Gemini.</p>

<h2 class="salto">Fase 6 · Pitch de 5 minutos</h2>
${tabla(["Tiempo", "Quién", "Qué decimos y mostramos"], [
  ["0:00–0:40", "Miguel", "Equipo Lynx Market. El reto: el mejor equilibrio entre riesgo y rendimiento sin depender de una sola apuesta. Nuestra lección del Reto: casi 50 % en Micron nos costó −21.56 %."],
  ["0:40–1:30", "Daniela", "Fases 1 y 2: los 10 activos de las etapas 1 y 2, cierres mensuales de 2026 en pesos, rendimiento y volatilidad anualizados, covarianza. XOM y PFE se mueven al revés que MU, AMD y AMAT."],
  ["1:30–2:30", "Valeria", "Fases 3 y 4: 10,000 portafolios aleatorios sin cortos, la frontera eficiente y el máximo Sharpe: " + pct(r.optimo.rend, 1) + " de rendimiento, " + pct(r.optimo.riesgo, 1) + " de riesgo, Sharpe " + r.optimo.sharpe.toFixed(2) + " contra " + r.uno_n.sharpe.toFixed(2) + " de 1/N."],
  ["2:30–4:00", "Miguel", "Fase 5 en vivo: la Gema de Gemini. Le damos el archivo, calcula y explica; en modo simulador cambiamos el tope a 25 % y el monto a $1,000,000. Coincide con nuestro Python y con Lynx Market."],
  ["4:00–5:00", "Camila", "Cierre: diversificar baja el riesgo más que cualquier acción sola; la IA acelera el análisis pero no adivina el futuro (11 meses de datos). No es asesoría de inversión. Gracias."]])}

<h2>Límites</h2>
<p>Son 11 rendimientos mensuales: los promedios y la covarianza tienen mucho error de estimación y el pasado no garantiza resultados.
Los rendimientos anualizados de 2026 son excepcionalmente altos (semiconductores); un portafolio con estos pesos no rendiría lo mismo
fuera de este periodo. Ejercicio escolar: no es asesoría de inversión ni una recomendación de compra o venta.</p>
</body></html>`;

(async () => {
  const salida = path.join(DIR, "Repentina_Lynx_Market_Gema_Gemini.pdf");
  fs.writeFileSync(path.join(DIR, "repentina.html"), html);
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  const p = await b.newPage();
  await p.setContent(html, { waitUntil: "load" });
  await p.pdf({ path: salida, format: "Letter", printBackground: true, displayHeaderFooter: true,
    headerTemplate: "<span></span>", footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#555;font-family:Arial">Lynx Market · Repentina Finanzas en la Era de la IA · <span class="pageNumber"></span>/<span class="totalPages"></span></div>' });
  await b.close();
  console.log(salida, fs.statSync(salida).size);
})();
