// Banner del repositorio y vista previa para redes, con el logo y una captura real de la demo.
//   node scripts/banner.cjs   → docs/banner.png (1280×400, README) y docs/social-preview.png (1280×640, GitHub/Pages)
"use strict";
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path");

const RAIZ = path.resolve(__dirname, "..");
const LOGO = fs.readFileSync(path.join(RAIZ, "web/static/favicon.svg"), "utf8");
const CAPTURA = `data:image/png;base64,${fs.readFileSync(path.join(RAIZ, "docs/capturas/mercado.png")).toString("base64")}`;
const CHIPS = ["Markowitz · Solver", "VaR / CVaR", "Backtesting", "Estación de mercado", "Order Flow", "Black-Litterman"];
const PILA = ["Python", "FastAPI", "SQLite", "JavaScript", "GitHub Pages"];

const pagina = (ancho, alto) => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:${ancho}px;height:${alto}px;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif;color:#eceef2;
 background:radial-gradient(700px 380px at 82% 10%,#d9484833,transparent 70%),radial-gradient(600px 300px at 0% 100%,#d948481f,transparent 70%),#0b0d11}
.rejilla{position:absolute;inset:0;background-image:linear-gradient(#ffffff0a 1px,transparent 1px),linear-gradient(90deg,#ffffff0a 1px,transparent 1px);background-size:40px 40px;
 mask-image:radial-gradient(ellipse at 30% 50%,#000 40%,transparent 80%)}
.izq{position:absolute;left:64px;top:50%;transform:translateY(-50%);width:${Math.round(ancho * 0.5)}px}
.marca{display:flex;align-items:center;gap:16px}
.marca svg{width:${alto > 500 ? 72 : 60}px;height:${alto > 500 ? 72 : 60}px;filter:drop-shadow(0 8px 24px #d9484866)}
h1{font-size:${alto > 500 ? 68 : 58}px;font-weight:800;letter-spacing:-2px}
p{font-size:${alto > 500 ? 26 : 22}px;color:#a6aebb;margin-top:12px;line-height:1.35}
p b{color:#f0706a;font-weight:700}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:${alto > 500 ? 26 : 18}px}
.chips span{font-size:15px;padding:6px 12px;border:1px solid #ffffff1f;border-radius:999px;background:#ffffff08}
.pila{margin-top:${alto > 500 ? 24 : 14}px;font-size:14px;color:#7d8594;letter-spacing:.5px}
.pila i{font-style:normal;color:#c9ced6}
.ventana{position:absolute;right:-40px;top:${alto > 500 ? 110 : 46}px;width:${Math.round(ancho * 0.46)}px;border:1px solid #ffffff1f;border-radius:14px;overflow:hidden;
 background:#161a21;box-shadow:0 30px 80px #000a,0 0 0 1px #d9484822;transform:perspective(1400px) rotateY(-14deg) rotateX(4deg)}
.ventana .barra{height:30px;display:flex;gap:7px;align-items:center;padding:0 12px;border-bottom:1px solid #ffffff14}
.ventana .barra i{width:10px;height:10px;border-radius:50%;background:#ffffff26}
.ventana img{display:block;width:100%;height:${alto > 500 ? 470 : 330}px;object-fit:cover;object-position:top}
.linea{position:absolute;left:0;bottom:0;width:100%;height:120px;opacity:.5}
</style></head><body><div class="rejilla"></div>
<svg class="linea" viewBox="0 0 1280 120" preserveAspectRatio="none"><path d="M0 100 L120 92 L220 98 L330 70 L430 78 L540 52 L640 60 L760 30 L860 44 L980 18 L1100 26 L1280 8" fill="none" stroke="#d94848" stroke-width="2"/></svg>
<div class="ventana"><div class="barra"><i></i><i></i><i></i></div><img src="${CAPTURA}"></div>
<div class="izq"><div class="marca">${LOGO}<h1>Lynx Market</h1></div>
<p>Terminal de análisis de portafolios. <b>Solo informa y simula:</b> no envía órdenes.</p>
<div class="chips">${CHIPS.map((c) => `<span>${c}</span>`).join("")}</div>
<div class="pila">${PILA.map((x) => `<i>${x}</i>`).join("  ·  ")}</div></div></body></html>`;

(async () => {
  const b = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  for (const [archivo, ancho, alto] of [["docs/banner.png", 1280, 400], ["docs/social-preview.png", 1280, 640]]) {
    const p = await b.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2 });
    await p.setContent(pagina(ancho, alto));
    await p.screenshot({ path: path.join(RAIZ, archivo) });
    await p.close();
  }
  await b.close();
  console.log("docs/banner.png y docs/social-preview.png");
})().catch((e) => { console.error(e); process.exit(1); });
