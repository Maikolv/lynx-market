// Capturas del README y de la portada: página completa de cada sección y área de la demo pública (datos simulados),
// como en COATL. Solo deja las capturas actuales: borra de docs/capturas/ las que no salen de esta lista.
//   node scripts/capturas_readme.cjs            → docs/capturas/*.png
//   ORIGEN=http://127.0.0.1:8767/ node scripts/capturas_readme.cjs   (servidor demo local)
"use strict";
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path");

const RAIZ = path.resolve(__dirname, "..");
const DESTINO = path.join(RAIZ, "docs", "capturas");
const ORIGEN = (process.env.ORIGEN || "https://maikolv.github.io/lynx-market/terminal/").replace(/\/?$/, "/");
const NAV = JSON.parse(fs.readFileSync(path.join(RAIZ, "web", "static", "navegacion.json"), "utf8"));

// archivo ← sección: "tab-resumen" → resumen.png; las áreas usan el nombre de su página.
const nombre = (url) => url.startsWith("/?vista=tab-") ? url.slice("/?vista=tab-".length)
  : path.basename(url, ".html") === "" ? "terminal" : path.basename(url, ".html");
const LISTA = [
  ...NAV.secciones.map((s) => ({ ...s, archivo: `${nombre(s.url)}.png` })),
  ...NAV.areas.filter((a) => a.url !== "/").map((a) => ({ ...a, archivo: `${nombre(a.url)}.png` })),
  { titulo: "Mercado en celular (390 px)", url: "/?vista=tab-mercado", archivo: "mercado-movil.png", movil: true },
];

(async () => {
  fs.mkdirSync(DESTINO, { recursive: true });
  const nav = await chromium.launch({ channel: process.env.CANAL || "msedge", headless: true });
  for (const c of LISTA) {
    const ctx = await nav.newContext(c.movil
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, colorScheme: "dark" }
      : { viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
    const p = await ctx.newPage();
    await p.goto(ORIGEN + c.url.replace(/^\//, ""), { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(3500); // gráficos y widgets terminan de pintarse
    await p.screenshot({ path: path.join(DESTINO, c.archivo), fullPage: true });
    console.log(`${c.archivo}  ${c.titulo}`);
    await ctx.close();
  }
  await nav.close();
  const vigentes = new Set(LISTA.map((c) => c.archivo));
  for (const f of fs.readdirSync(DESTINO)) if (!vigentes.has(f)) { fs.rmSync(path.join(DESTINO, f)); console.log(`retirada ${f}`); }
  fs.writeFileSync(path.join(DESTINO, "lista.json"), JSON.stringify(LISTA.map(({ titulo, archivo, url }) => ({ titulo, archivo, url })), null, 1));
})();
