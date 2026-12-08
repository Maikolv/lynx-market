// Guion del pitch de 5 minutos para la Repentina (8-dic-2026), con las cifras de entregables/repentina/resultados.json.
//   node scripts/pitch_5min.cjs   → entregables/repentina/Pitch_5_minutos_Lynx_Market.pdf (y .md con el mismo texto)
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const RAIZ = path.resolve(__dirname, ".."), DIR = path.join(RAIZ, "entregables", "repentina");
const r = JSON.parse(fs.readFileSync(path.join(DIR, "resultados.json"), "utf8"));
const { bloques, preguntas } = require("./pitch_bloques.cjs")(r);
const md = `# Pitch de 5 minutos · Lynx Market · Repentina 8-dic-2026\n\n${bloques.map((b) => `## ${b[0]} · ${b[1]} · ${b[2]}\n\n«${b[3]}»\n\n_${b[4]}_\n`).join("\n")}\n## Preguntas probables\n\n${preguntas.map((p) => `- **${p[0]}** ${p[1]}`).join("\n")}\n`;
fs.writeFileSync(path.join(DIR, "Pitch_5_minutos_Lynx_Market.md"), md);
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 14mm; } body { font-family: "Century Gothic", Arial, sans-serif; font-size: 11pt; line-height: 1.4; color: #111; }
h1 { font-size: 18pt; margin: 0; } .sub { color: #555; margin-bottom: 10px; }
.b { border-left: 6px solid #B42626; padding: 4px 12px; margin: 10px 0; page-break-inside: avoid; }
.h { font-weight: bold; } .h span { color: #B42626; } .p { color: #555; font-size: 9.5pt; font-style: italic; }
.q { font-size: 10pt; } .q b { color: #B42626; }
</style></head><body><h1>Pitch de 5 minutos · Lynx Market</h1><div class="sub">Repentina «Finanzas en la Era de la IA» · 8 de diciembre de 2026 · Exposición 17:30 h · Ruta: 1) Excel → 2) Gema de Gemini → 3) terminal Lynx Market</div>
${bloques.map((b) => `<div class="b"><div class="h"><span>${b[0]}</span> · ${b[1]} · ${b[2]}</div><div>«${b[3]}»</div><div class="p">${b[4]}</div></div>`).join("")}
<h3>Preguntas probables</h3>${preguntas.map((p) => `<p class="q"><b>${p[0]}</b> ${p[1]}</p>`).join("")}
<p class="p">Los cuatro integrantes deben estar presentes. Antes: abrir Gemini en la conversación de la Gema, la terminal y el video de fondo (sin sonido, en bucle).</p></body></html>`;
(async () => {
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  const p = await b.newPage(); await p.setContent(html);
  const salida = path.join(DIR, "Pitch_5_minutos_Lynx_Market.pdf");
  await p.pdf({ path: salida, format: "Letter", printBackground: true }); await b.close();
  console.log(salida);
})();
