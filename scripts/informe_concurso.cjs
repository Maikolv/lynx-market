// Informe escrito del Concurso Finanzas IA (formato UVM) con datos REALES del archivo del Reto Actinver 2026.
// Cifras: data/medios/informe/datos.json (scripts/informe_concurso_datos.py). Encabezado y pie: los de la plantilla
// original (logos UVM). Lo que no existe en el archivo queda como «PENDIENTE: dato — fuente».
//   node scripts/informe_concurso.cjs   → entregables/Informe_Concurso_Finanzas_IA_4_integrantes.docx
"use strict";
const fs = require("node:fs"), path = require("node:path");
const JSZip = require("jszip");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, AlignmentType, ImageRun,
  ShadingType, BorderStyle, PageBreak, TableOfContents, Header, Footer, LevelFormat, PageNumber, ExternalHyperlink,
} = require("docx");

const RAIZ = path.resolve(__dirname, "..");
const INF = path.join(RAIZ, "data", "medios", "informe");
const PLANTILLA = path.join(RAIZ, "data", "medios", "plantilla", "plantilla.docx");
// Solo la versión de los 4 integrantes (la de 2 se retiró el 27-nov-2026).
const VERSION = "Equipo completo";
const SALIDA = path.join(RAIZ, "entregables", "Informe_Concurso_Finanzas_IA_4_integrantes.docx");
const d = JSON.parse(fs.readFileSync(path.join(INF, "datos.json"), "utf8"));
// Datos personales del equipo: archivo privado fuera del repositorio (data/medios/equipo.json).
const RUTA_EQ = path.join(RAIZ, "data", "medios", "equipo.json");
const eq = fs.existsSync(RUTA_EQ) ? JSON.parse(fs.readFileSync(RUTA_EQ, "utf8")) : {};

const FUENTE = "Century Gothic", ROJO = "B3261E", GRIS = "4A505A";
const mxn = (x) => x == null ? "—" : `$${Number(x).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (x, dd = 2) => x == null ? "—" : `${(x * 100).toFixed(dd)} %`;
const num = (x) => Number(x).toLocaleString("es-MX", { maximumFractionDigits: 2 });
const fecha = (iso) => new Date(iso).toLocaleString("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const sym = (id) => id.split(":")[1];

const p = (texto, o = {}) => new Paragraph({ spacing: { after: 120 }, alignment: o.centrar ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
  children: [].concat(texto).map((t) => typeof t === "string" ? new TextRun({ text: t, ...o.run }) : t) });
const b = (t) => new TextRun({ text: t, bold: true });
const pend = (t) => new TextRun({ text: `PENDIENTE: ${t}`, bold: true, color: ROJO });
const vineta = (texto) => new Paragraph({ numbering: { reference: "vinetas", level: 0 }, spacing: { after: 60 },
  children: [].concat(texto).map((t) => typeof t === "string" ? new TextRun(t) : t) });
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const fuente = (t) => new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: `Fuente: ${t}`, italics: true, size: 16, color: GRIS })] });

const ANCHO = 8838; // carta con márgenes de la plantilla (1701 DXA por lado)
function tabla(cab, filas, anchos) {
  const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
  const bordes = { top: borde, bottom: borde, left: borde, right: borde };
  const celda = (t, i, encabezado) => new TableCell({
    width: { size: anchos[i], type: WidthType.DXA }, borders: bordes, margins: { top: 60, bottom: 60, left: 90, right: 90 },
    shading: encabezado ? { fill: "1F2229", type: ShadingType.CLEAR, color: "auto" } : undefined,
    children: [new Paragraph({ alignment: i > 0 && !encabezado && /^[-$\d.,% ]/.test(String(t)) ? AlignmentType.RIGHT : AlignmentType.LEFT,
      children: [new TextRun({ text: String(t), size: 17, bold: encabezado, color: encabezado ? "FFFFFF" : undefined })] })] });
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: anchos,
    rows: [new TableRow({ tableHeader: true, children: cab.map((t, i) => celda(t, i, true)) }),
      ...filas.map((f) => new TableRow({ children: f.map((t, i) => celda(t, i, false)) }))] });
}
const imagen = (archivo, ancho, alto) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 },
  children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(INF, archivo)), transformation: { width: ancho, height: alto } })] });

// Capturas originales del portal: extraídas de la «Cronología integral» del equipo (data/medios/informe/portal).
const captura = (archivo, pie, ancho = 560) => {
  const buf = fs.readFileSync(path.join(INF, "portal", archivo));
  const w = buf.readUInt32BE(16), hh = buf.readUInt32BE(20);
  return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, keepNext: true,
    children: [new ImageRun({ type: "png", data: buf, transformation: { width: ancho, height: Math.round(hh * ancho / w) } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: pie, italics: true, size: 16, color: GRIS })] })];
};
// Constancias en cuadrícula de dos columnas: celdas iguales, imagen y pie centrados; la última fila impar ocupa ambas columnas.
const cuadricula = (items) => {
  const sin = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const celda = ([archivo, pie], span = 1) => new TableCell({ columnSpan: span, width: { size: ANCHO / 2 * span, type: WidthType.DXA },
    borders: { top: sin, bottom: sin, left: sin, right: sin }, margins: { top: 80, bottom: 80, left: 60, right: 60 },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: "png",
      data: fs.readFileSync(path.join(INF, "constancias", archivo)), transformation: { width: 270, height: 209 } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 40 }, children: [new TextRun({ text: pie, italics: true, size: 15, color: GRIS })] })] });
  const filas = [];
  for (let i = 0; i < items.length; i += 2)
    filas.push(new TableRow({ cantSplit: true, children: i + 1 < items.length ? [celda(items[i]), celda(items[i + 1])] : [celda(items[i], 2)] }));
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [ANCHO / 2, ANCHO / 2], alignment: AlignmentType.CENTER, rows: filas });
};
// Videos publicados (YouTube no listado, TikTok privado): enlaces en el archivo privado, no en el repositorio.
const VIDEOS = (eq.videos || []).filter(([v]) => !VERSION || v.startsWith(VERSION));
const qr = (url) => { const q = require("qrcode-generator")(0, "M"); q.addData(url); q.make();
  return Buffer.from(q.createDataURL(4, 8).split(",")[1], "base64"); };
const tablaVideos = () => {
  const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
  const bordes = { top: borde, bottom: borde, left: borde, right: borde };
  const anchos = [2300, 4738, 1800];
  const txt = (t, o = {}) => new Paragraph({ children: [new TextRun({ text: t, size: 17, ...o })] });
  const celda = (hijos, i, fondo) => new TableCell({ width: { size: anchos[i], type: WidthType.DXA }, borders: bordes,
    verticalAlign: "center", margins: { top: 60, bottom: 60, left: 90, right: 90 },
    shading: fondo ? { fill: "1F2229", type: ShadingType.CLEAR, color: "auto" } : undefined, children: hijos });
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: anchos, alignment: AlignmentType.CENTER, rows: [
    new TableRow({ tableHeader: true, children: ["Versión", "Plataforma y enlace", "Código QR"].map((t, i) => celda([txt(t, { bold: true, color: "FFFFFF" })], i, true)) }),
    ...VIDEOS.map(([v, pl, url]) => new TableRow({ cantSplit: true, children: [
      celda([txt(v, { bold: true })], 0),
      celda([txt(pl), new Paragraph({ children: [new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, size: 15, style: "Hyperlink" })] })] })], 1),
      celda([new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: "gif", data: qr(url), transformation: { width: 96, height: 96 } })] })], 2)] }))] });
};
const fm = JSON.parse(fs.readFileSync(path.join(INF, "fundamentales_mu.json"), "utf8"));
const usd = (x) => `${(x / 1e9).toLocaleString("es-MX", { maximumFractionDigits: 1 })} mil millones USD`;
const ini = d.inicial, oct = d.corte_octubre, fin = d.final, r = d.riesgo, bm = d.benchmark, t = d.tecnico_mu;
const ARGUMENTO = {
  "SIC:MU": "Líder en memoria (DRAM/HBM) para centros de datos de IA; mayor rendimiento esperado del ranking de la terminal en la fecha de elección.",
  "BMV:GMEXICO": "Emisora mexicana de cobre con flujo en dólares; diversifica fuera de tecnología y aporta exposición a materias primas.",
  "SIC:AMD": "Semiconductores para IA y servidores; segunda apuesta tecnológica con menor peso que MU.",
  "SIC:QQQ": "ETF del Nasdaq-100: diversificación amplia dentro de tecnología con un solo instrumento.",
  "BMV:ALPEK": "Química y plásticos mexicana; posición pequeña de valor con baja correlación con tecnología.",
  "SIC:AMAT": "Equipo para fabricar semiconductores; complementa la tesis de la cadena de chips.",
};

const CONCLUSION = {
  "BMV:FEMSA": "Mantener: consumo defensivo con flujo estable; entró en la rotación final y cerró casi sin cambio.",
  "BMV:KOF": "Mantener: embotelladora con demanda estable; ligera pérdida de corto plazo, sin cambio de tesis.",
  "SIC:TGT": "Mantener: comercio minorista de EE. UU. para diversificar el consumo; cerró plana.",
  "SIC:MRK": "Mantener: farmacéutica defensiva; ganancia moderada en la última semana.",
  "BMV:AC": "Mantener: la mejor de consumo mexicano (+2 %); flujo estable y baja correlación con tecnología.",
  "SIC:CVX": "Mantener: energía como cobertura frente a inflación y tecnología; ganancia de 1.6 %.",
  "SIC:LLY": "Mantener: salud con crecimiento propio (fármacos para obesidad); cerró sin cambio.",
  "SIC:XOM": "Mantener: la mejor posición del portafolio (+7.5 %); energía diversificó fuera de tecnología.",
  "SIC:NVAX": "Revisar: la peor posición (−19.3 %); apuesta especulativa de biotecnología que no debió crecer.",
  "SIC:ABBV": "Mantener: farmacéutica de dividendos; pequeña y estable.",
  "SIC:MRNA": "Revisar: biotecnología volátil (−8.1 %); poco peso, pero sin catalizador claro.",
  "SIC:PFE": "Vender en una cartera real: 2 títulos sin peso informativo; solo suma comisiones.",
};
const VENTA = {
  "SIC:QQQ": "Se cambió el ETF por acciones individuales (NVDA) para elevar el rendimiento esperado; salió casi a costo.",
  "SIC:AMAT": "Se sustituyó por NVDA, XOM y NVAX al día siguiente del inicio; salió con pérdida menor.",
  "SIC:SLV": "Cobertura con plata de una semana; no aportó y se cerró.",
  "FONDO:ACTDUAL": "Fondo de 1 título sin peso en la cartera; se liquidó para simplificar.",
  "SIC:MU": "Tendencia bajista (precio bajo medias de 20 y 50 días, MACD negativo) y casi 50 % del portafolio: se vendió para cortar la concentración, con la mayor pérdida (−29.5 %).",
  "BMV:GMEXICO": "Se vendió para financiar la rotación a consumo; salió con pérdida menor (−3.3 %).",
  "SIC:AMD": "Misma tesis de semiconductores que MU; se cerró con −16.2 % al reducir tecnología.",
  "SIC:NVDA": "Entró el 6-oct como apuesta de IA; la corrección del sector la llevó a −27.6 % y se vendió.",
  "BMV:ALPEK": "Química con resultados débiles; se vendió con −14.0 % para concentrar el efectivo en consumo.",
};

// 4.6 Portafolio idóneo: markowitz.generar + guardar (data/medios/propuesta/{idoneo,resultado}.json, privados).
function propuesta() {
  const P = path.join(RAIZ, "data", "medios", "propuesta");
  if (!fs.existsSync(path.join(P, "idoneo.json"))) return [];
  const id = JSON.parse(fs.readFileSync(path.join(P, "idoneo.json"), "utf8"));
  const doce = fs.existsSync(path.join(P, "resultado.json")) ? JSON.parse(fs.readFileSync(path.join(P, "resultado.json"), "utf8")) : null;
  const m = id.metricas, n1 = id.metricas_1n, s = id.especificacion, oos = id.fuera_de_muestra, py = id.proyeccion.elegido;
  const antes = Object.fromEntries(fin.posiciones.map((x) => [x.instrumento, x.peso]));
  const filas = [...id.activos].filter((a) => a.peso > 0.0005 || antes[a.id] != null).sort((a, b) => b.peso - a.peso);
  const nuevos = id.generador.sugeridos.filter((x) => id.activos.find((a) => a.id === x)?.peso > 0.0005).map(sym);
  const mrna = id.activos.find((a) => a.id === "SIC:MRNA");
  const fila = (nom, r) => [nom, pct(r.metricas.rend, 1), pct(r.metricas.riesgo, 1), r.metricas.sharpe.toFixed(2),
    r.fuera_de_muestra.propuesta.sharpe.toFixed(2), pct(r.fuera_de_muestra.propuesta.rend_total, 1), pct(r.fuera_de_muestra.propuesta.caida_maxima, 1)];
  return [h2("4.6 Portafolio idóneo tras el último registro (plantilla de Markowitz)"),
    p(`Partimos del último registro confirmado (captura del 12-nov-2026, valor ${mxn(fin.valor)}) y usamos las funciones de Lynx Market y su plantilla de Markowitz (Teoría Moderna de Portafolios): el Solver busca el máximo Sharpe con covarianza muestral de ${id.datos.sesiones} sesiones (${id.datos.inicio} a ${id.datos.fin}) y la tasa libre de riesgo de CETES 28 de Banxico (${pct(s.rf)}). Al generador le dimos los 12 instrumentos del registro y le pedimos completar hasta ${s.activos.length} con los mejores del Ranking que no se mueven igual (correlación ≤ 0.85). Propuso ${id.generador.sugeridos.map(sym).join(", ")}; el Solver decide cuánto pesa cada uno. Aplicamos la lección del Reto con un tope de ${pct(s.peso_max, 0)} por emisora.`),
    p("Probamos varias configuraciones (de 12 a 20 instrumentos, topes de 10 % a 40 %, covarianza muestral o Ledoit-Wolf y con o sin ETF) y las comparamos fuera de muestra contra 1/N. Esta es la que mejor equilibra rendimiento, riesgo y diversificación con el mismo cálculo del Excel. Como la elegimos entre varias, su resultado fuera de muestra es algo optimista."),
    p("Con Gemini generamos el código de optimización (Python) y el Excel del portafolio óptimo: le dimos los cierres en pesos de los 16 instrumentos (253 sesiones, 3-dic-2025 a 25-nov-2026) y las reglas (máximo Sharpe, tope de 10 % por emisora, CETES 28 de 6.19 %, solo posiciones largas). Gemini armó el libro con COVARIANCE.S, MMULT y Solver, comprobó con 500 puntos de inicio que es el máximo global (Sharpe 3.13) y llegó a los mismos pesos que el Solver de Lynx Market (diferencia menor a 0.0001). Ese portafolio lo capturamos en Lynx Market como «Portafolio óptimo de Gemini» (id 8), sin modificar el programa."),
    imagen("propuesta_markowitz.png", 520, 347),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: "Figura 10. Pesos del último registro frente al portafolio idóneo.", italics: true, size: 16, color: GRIS })] }),
    tabla(["Instrumento", "Peso 12-nov", "Peso idóneo", "Títulos", "Monto", "E(r) anual", "σ anual"],
      filas.map((a) => [sym(a.id), antes[a.id] != null ? pct(antes[a.id], 1) : "nuevo", pct(a.peso, 1), String(a.titulos), mxn(a.invertido), pct(a.rend, 1), pct(a.riesgo, 1)]),
      [1250, 1150, 1300, 900, 1538, 1350, 1350]),
    fuente(`Lynx Market, «Mis portafolios» (portafolio «${s.nombre}»); capital ${mxn(s.capital)}; efectivo sin invertir por títulos enteros ${mxn(id.efectivo_restante)}. El Excel Lynx_Market_Portafolio_Optimo_Markowitz_Gemini.xlsx (generado con Gemini) y Propuesta_Markowitz_Lynx_Market.xlsx traen este modelo con Solver.`),
    tabla(["Portafolio", "E(r) anual", "σ anual", "Sharpe", "Sharpe fuera de muestra", "Rend. fuera de muestra", "Caída máx. fuera de muestra"],
      [fila("Idóneo (16, tope 10 %)", id), ...(doce ? [fila("Mismos 12, tope 40 %", doce)] : []),
       ["1/N (16 en partes iguales)", pct(n1.rend, 1), pct(n1.riesgo, 1), n1.sharpe.toFixed(2), oos["1/N"].sharpe.toFixed(2), pct(oos["1/N"].rend_total, 1), pct(oos["1/N"].caida_maxima, 1)]],
      [2238, 1000, 1000, 900, 1300, 1200, 1200]),
    fuente(`ventana de un año para las tres primeras columnas; prueba fuera de muestra de ${oos.inicio} a ${oos.fin}, rebalanceo cada 21 sesiones y comisión de ${(oos.comision * 100).toFixed(3)} % por peso operado.`),
    vineta([b("Por qué es el idóneo: "), `ninguna emisora pasa de ${pct(s.peso_max, 0)}; el riesgo anual baja a ${pct(m.riesgo, 1)} (1/N: ${pct(n1.riesgo, 1)}), y suma consumo defensivo de EE. UU. (${nuevos.join(", ")}) a la rotación que hicimos en el Reto. Con el tope, el Sharpe fuera de muestra subió de ${doce ? doce.fuera_de_muestra.propuesta.sharpe.toFixed(2) : "—"} (mismos 12 con tope de 40 %) a ${oos.propuesta.sharpe.toFixed(2)}.`]),
    vineta([b("Qué cambia: "), "FEMSA, KOF y Target bajan a 10 %. AbbVie, Exxon, Chevron y Arca Continental suben a 10 %. Merck y Pfizer salen porque, con estos datos, no mejoran el portafolio."]),
    vineta([b("Riesgo a vigilar: "), `Moderna pesa ${pct(mrna.peso, 1)} pero aporta ${pct(mrna.contribucion_riesgo, 0)} del riesgo. Caída máxima en la ventana: ${pct(id.caida_maxima, 1)}. Peor día: ${pct(id.peor_dia, 1)}.`]),
    vineta([b("Honestidad: "), `fuera de muestra rindió ${pct(oos.propuesta.rend_total, 1)} contra ${pct(oos["1/N"].rend_total, 1)} de 1/N, pero con un Sharpe menor (${oos.propuesta.sharpe.toFixed(2)} contra ${oos["1/N"].sharpe.toFixed(2)}). Más rendimiento no es lo mismo que más rendimiento por unidad de riesgo. Un periodo de seis meses no demuestra ventaja.`]),
    vineta([b("Proyección a un año: "), `valor esperado de ${mxn(py.valor)}; rango del 90 % de ${mxn(py.valor_bajo)} a ${mxn(py.valor_alto)}. Es una extrapolación de un año muy bueno para estas emisoras, no una promesa.`]),
    p("Seguimiento: en Lynx Market este portafolio está en «Mis portafolios» y puede marcarse como principal. Así, el plan de acción y los avisos de Telegram indican si hay un movimiento significativo o algo que cambiar. Los avisos solo informan: las decisiones y las órdenes son del equipo. No es asesoría de inversión.")];
}

// 4.7 Plantilla oficial del portafolio (2-dic-2026): scripts/plantilla_oficial.py → data/medios/propuesta/plantilla_oficial.json.
const RUTA_PO = path.join(RAIZ, "data", "medios", "propuesta", "plantilla_oficial.json");
const po = fs.existsSync(RUTA_PO) ? JSON.parse(fs.readFileSync(RUTA_PO, "utf8")) : null;
const fcorta = (iso) => { const [a, m, dd] = iso.split("-"); return `${Number(dd)}-${["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][m - 1]}-${a}`; };
const pesosTxt = (o) => Object.entries(o).filter(([, w]) => w > 0.0005).sort((a, b) => b[1] - a[1]).map(([n, w]) => `${n} ${pct(w, 1)}`).join(", ");
function plantillaOficial() {
  if (!po) return [];
  const def = po.definitivo.max_sharpe_25, mr = po.definitivo.min_riesgo, g = po.gemini, pl = po.plantilla;
  return [h2("4.7 Plantilla oficial del portafolio y revisión de Gemini"),
    p("Después del Reto el equipo armó la plantilla oficial del portafolio en Excel: 10 emisoras (FEMSA, KOF, Target, Merck, Arca Continental, Chevron, Eli Lilly, Exxon, Novavax y AbbVie) con los cierres mensuales de enero a diciembre de 2026 de Investing.com, la matriz de rendimientos, la matriz de varianza y covarianza y las proporciones calculadas con Solver para un rendimiento meta de 3 % mensual. Comprobamos que los 120 precios coinciden con Investing.com."),
    p(`Le pedimos a Gemini que confirmara o corrigiera la plantilla sin cambiar su estructura. Confirmó los rendimientos, los promedios y la matriz de covarianza. Corrigió las proporciones: las de la plantilla (${pesosTxt(pl.pesos)}) sí dan ${pct(pl.re)} mensual, pero con un riesgo de ${pct(pl.ri)}; el mínimo riesgo para ese mismo rendimiento reparte ${pesosTxt(g.pesos)} y baja el riesgo a ${pct(g.ri_p)} (${pct(g.ri_m)} con la fórmula muestral). Además señaló cuatro puntos de método: diciembre tiene un solo día, se mezclan pesos y dólares, la desviación usa STDEVA (muestral) y la covarianza es poblacional y fija. Sus correcciones van como comentarios dentro del Excel y las verificamos con Python.`),
    tabla(["Versión", "Proporciones", "Re mensual", "Riesgo mensual", "Sharpe"], [
      ["Plantilla original (Re 3 %)", pesosTxt(pl.pesos), pct(pl.re), pct(pl.ri), "—"],
      ["Corrección de Gemini (Re 3 %)", pesosTxt(g.pesos), pct(g.re), pct(g.ri_m), "—"],
      ["Definitivo, mínimo riesgo sin tope (MXN)", pesosTxt(mr.pesos), pct(mr.re), pct(mr.ri), mr.sharpe.toFixed(2)],
      ["Definitivo, máximo Sharpe con tope de 25 % (MXN)", pesosTxt(def.pesos), pct(def.re), pct(def.ri), def.sharpe.toFixed(2)]],
      [2000, 3638, 1000, 1200, 1000]),
    fuente(`Investing.com (cierres de fin de mes); cálculos de la plantilla y de Lynx Market; Sharpe con CETES 28 de ${pct(po.rf_anual)} anual. Riesgo de la plantilla original con la fórmula poblacional, como en el Excel.`),
    p(`La versión definitiva aplica esas correcciones: convierte las emisoras de EE. UU. a pesos con el tipo de cambio de cada mes, usa los 10 meses completos (sin el diciembre parcial), calcula la covarianza con fórmulas muestrales y agrega la tasa libre de riesgo y el Sharpe. Con un tope de 25 % por emisora, el Solver reparte ${pesosTxt(def.pesos)}: rendimiento esperado de ${pct(def.re)} mensual, riesgo de ${pct(def.ri)} y Sharpe de ${def.sharpe.toFixed(2)}.`),
    p(`Para ponderar mejor, el libro trae también los cierres diarios de Investing.com del ${fcorta(po.desde)} al ${fcorta(po.hasta)} de ${po.universo.n} emisoras de la cronología del Reto y de algunas candidatas (Walmart, Costco, Procter & Gamble y Disney), comparados contra los datos que ya tenía Lynx Market. Con ${po.universo.dias} días y un tope de 10 %, el portafolio de máximo Sharpe de todo ese universo tiene un rendimiento esperado anual de ${pct(po.universo.e, 1)} y un riesgo de ${pct(po.universo.s, 1)}. Son cifras del pasado: un año muy bueno para estas emisoras no se repite por sí solo.`),
    vineta([b("Archivos: "), "Plantilla_Oficial_Lynx_Market.xlsx (la plantilla del equipo con el diseño de Lynx Market), Revision_Gemini_Plantilla_Oficial.xlsx (confirmaciones y correcciones de Gemini en comentarios) y Portafolio_Definitivo_Lynx_Market.xlsx (versión definitiva con Solver precargado). Ver el anexo F."]),
    vineta([b("Quién hizo qué: "), "la plantilla la armó el equipo; Gemini la revisó; los libros con el diseño y los cierres diarios los generó Lynx Market, programado con Claude y Codex. Codex revisó además el cálculo de la ponderación."])];
}

const portada = [
  // Párrafo vacío primero: el ajuste del logo del encabezado acorta la primera línea del cuerpo y descentraba el título.
  new Paragraph({ spacing: { before: 1100, after: 0 }, children: [] }),
  new Paragraph({ spacing: { before: 0, after: 300 }, alignment: AlignmentType.CENTER, indent: { left: 0, right: 0, firstLine: 0 },
    children: [new TextRun({ text: "Finanzas en la Era de la IA", bold: true, size: 40, color: ROJO }),
      new TextRun({ text: "Reto Actinver 2026", bold: true, size: 40, color: ROJO, break: 1 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, indent: { left: 0, right: 0, firstLine: 0 }, spacing: { after: 600 },
    children: [new TextRun({ text: "Informe escrito", size: 30 })] }),
  ...[["Nombre del concurso", "Concurso «Finanzas en la Era de la IA» — Reto Actinver 2026"],
    ["Nombre del equipo", eq.equipo],
    ["Nombres completos de los integrantes", eq.integrantes && eq.integrantes.join(", ").replace(/, ([^,]+)$/, " y $1")],
    ["Carrera", eq.carrera], ["Matrículas", eq.matriculas && Object.entries(eq.matriculas).map(([n, m]) => `${n}: ${m}`).join("; ")],
    ["Campus", eq.campus], ["Fecha de entrega", eq.fecha_entrega],
    ["Nombre del docente", eq.docente], ["Asignatura", eq.asignatura]].map(([k, v]) =>
    new Paragraph({ spacing: { after: 140 }, children: [b(`${k}: `), v ? new TextRun(v) : pend("completar (dato del equipo; no se inventa)")] })),
  new Paragraph({ children: [new PageBreak()] }),
];

const indice = [h1("Índice"), new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({ children: [new PageBreak()] })];

const resumen = [h1("1. Resumen ejecutivo"),
  p(`Este informe documenta la participación del equipo ${eq.equipo || ""} en el Reto Actinver 2026 (5 de octubre al 13 de noviembre), en el simulador de la plataforma Reto Actinver, con ${mxn(d.capital_inicial)} simulados. La estrategia fue de crecimiento agresivo: semiconductores e inteligencia artificial (Micron, AMD, AMAT y el ETF QQQ) más Grupo México y Alpek. Las decisiones se apoyaron en Lynx Market, una herramienta propia construida con IA que optimiza con Markowitz y mide el riesgo; no envía órdenes.`),
  p(`Hallazgos: el portafolio cerró en ${mxn(fin.valor)} (${pct(fin.rend)}) mientras el NAFTRAC subió ${pct(bm?.rendimiento)}. La pérdida se explica por la concentración en tecnología, con MU cerca de la mitad de la cartera durante la corrección del sector. La rotación a consumo y salud llegó tarde. Lección: medir y limitar la concentración antes de buscar rendimiento.`),
  new Paragraph({ children: [new PageBreak()] })];

const plan = [h1("2. Plan de inversión inicial (Entregable 1)"),
  h2("2.1 Justificación de la selección de acciones"),
  p(`Cartera registrada en la primera captura de la competencia (${fecha(ini.hora)}).`),
  tabla(["Instrumento", "Sector", "Argumento clave"], ini.posiciones.map((x) => [sym(x.instrumento), x.sector, ARGUMENTO[x.instrumento] || "PENDIENTE: argumento"]), [1300, 2300, 5238]),
  fuente("captura del portal del Reto registrada en Lynx Market; sector de SEC EDGAR (SIC) para emisoras de EE. UU."),
  h2("2.2 Estrategia general de inversión"),
  vineta([b("Perfil: "), "agresivo (máximo rendimiento esperado, aceptando riesgo de cola)."]),
  vineta([b("Horizonte y tolerancia: "), "seis semanas de competencia; tolerancia alta a la volatilidad, con la regla del Reto de un máximo de 50 % por emisora."]),
  vineta([b("Diversificación: "), "seis instrumentos (el Reto exigía al menos cinco), dos mercados (BMV y SIC) y tres sectores; la concentración en semiconductores fue la decisión de mayor riesgo."]),
  h2("2.3 Distribución del capital"),
  tabla(["Instrumento", "Títulos", "Valor (MXN)", "Peso"], ini.posiciones.map((x) => [sym(x.instrumento), num(x.titulos), mxn(x.valor), pct(x.peso, 1)]), [2400, 1600, 2638, 2200]),
  p(`Monto base simulado: ${mxn(d.capital_inicial)} (actipesos). Valor del portafolio en la captura: ${mxn(ini.valor)}; efectivo sin invertir: ${mxn(ini.efectivo)}.`),
  imagen("distribucion_inicial.png", 400, 277),
  fuente("captura del portal del 5-oct-2026; gráfica generada por la terminal."),
  h2("2.4 Simulación y monitoreo"),
  p("Capturas iniciales del portal del Reto (primer día de la competencia):"),
  ...captura("p068_0.png", "Figura 1. Portafolio al 5-oct-2026, 15:08: valuación $999,136.55 (corte O07, evidencia E012)."),
  ...captura("p069_0.png", "Figura 2. Detalle de posiciones al 5-oct-2026 (corte O07, evidencia E013)."),
  p(`Observaciones: en el primer día el portafolio pasó de ${mxn(ini.valor)} a ${mxn(d.serie[1]?.valor)}; MU concentraba ${pct(ini.posiciones[0].peso, 1)} del valor, cerca del tope de 50 % del Reto. El 6 y 7 de octubre se vendieron QQQ y AMAT y se compraron NVIDIA, Exxon Mobil y Novavax para ajustar la tesis.`),
  new Paragraph({ children: [new PageBreak()] })];

const seg = [h1("3. Informe de seguimiento intermedio (Entregable 2)"),
  h2("3.1 Resumen del desempeño de la cartera"),
  p("Movimientos realizados entre el 6 y el 31 de octubre (cambios de títulos entre capturas consecutivas del portal):"),
  tabla(["Fecha", "Instrumento", "Operación", "Títulos antes → después"], d.movimientos_octubre.map((m) => [m.fecha, sym(m.instrumento), m.tipo, `${num(m.de)} → ${num(m.a)}`]), [1800, 2000, 1800, 3238]),
  p([b("Valor de la cartera al corte: "), `${mxn(oct.valor)} (${fecha(oct.hora)}). `, b("Rentabilidad acumulada: "), pct(oct.rend), "."]),
  tabla(["Instrumento", "Títulos", "Costo prom.", "Precio", "Valor", "Rend."], oct.posiciones.map((x) => [sym(x.instrumento), num(x.titulos), mxn(x.costo_promedio), mxn(x.precio), mxn(x.valor), pct(x.rend, 1)]), [1300, 1000, 1550, 1550, 1838, 1600]),
  fuente("captura del portal del 30-oct-2026 registrada en la terminal (precios en MXN; SIC convertido por el portal)."),
  ...captura("p114_0.png", "Figura 3. Portafolio al 30-oct-2026, 14:00 (corte O32, evidencia E058)."),
  ...captura("p115_0.png", "Figura 4. Posiciones al 30-oct-2026 (corte O32, evidencia E059)."),
  h2("3.2 Análisis fundamental — Micron Technology (MU)"),
  p(`Se eligió MU por ser la mayor posición. Las razones se calcularon con el reporte anual 10-K del ejercicio terminado el ${fm.ejercicio} (presentado ante la SEC el ${fm.presentado}): ventas de ${usd(fm.ventas)} y utilidad neta de ${usd(fm.utilidad_neta)}.`),
  tabla(["Indicador", "Valor", "Cálculo"], [
    ["Liquidez (razón circulante)", `${fm.razon_circulante.toFixed(2)} veces`, `activo circulante ${usd(fm.activo_circulante)} ÷ pasivo circulante ${usd(fm.pasivo_circulante)}`],
    ["Apalancamiento (pasivo/capital)", `${fm.pasivo_capital.toFixed(2)} veces`, `pasivo total ${usd(fm.pasivos)} ÷ capital contable ${usd(fm.capital)}; deuda de largo plazo ${usd(fm.deuda_largo_plazo)}`],
    ["Operatividad (rotación de activos)", `${fm.rotacion_activos.toFixed(2)} veces`, "ventas ÷ activo total promedio de los dos últimos cierres"],
    ["Rentabilidad: margen neto", pct(fm.margen_neto, 1), "utilidad neta ÷ ventas"],
    ["Rentabilidad: ROE", pct(fm.roe, 1), "utilidad neta ÷ capital contable promedio"],
    ["P/E", `${(t.cierre / fm.bpa_diluido_usd).toFixed(1)} veces`, `cierre de ${num(t.cierre)} USD (${t.hasta}) ÷ utilidad diluida por acción de ${num(fm.bpa_diluido_usd)} USD`],
    ["Crecimiento en ventas", pct(fm.crec_ventas, 1), `ejercicio ${fm.ejercicio.slice(0, 4)} frente a ${fm.ejercicio_anterior.slice(0, 4)}`],
    ["Crecimiento en utilidad neta", pct(fm.crec_utilidad, 1), `de ${usd(fm.utilidad_anterior)} a ${usd(fm.utilidad_neta)}`],
    ["Relación costo-beneficio", pct(fm.bpa_diluido_usd / t.cierre, 1), `rendimiento por utilidades (1 ÷ P/E): por cada peso pagado por la acción, la empresa generó ${(fm.bpa_diluido_usd / t.cierre).toFixed(2)} de utilidad; CETES 28 pagaban ${d.cetes28 ? pct(d.cetes28.valor) : "—"} sin riesgo`]], [2700, 1500, 4638]),
  fuente(`${fm.fuente}, número de acceso ${fm.accn}; cierre de MU guardado por Lynx Market (Tiingo/Alpaca).`),
  p("Interpretación: Micron tenía liquidez holgada (más de tres dólares de activo circulante por cada dólar de deuda de corto plazo), apalancamiento bajo y una rentabilidad excepcional por el auge de la memoria para inteligencia artificial; con un P/E cercano a 10 veces, la acción no se veía cara por utilidades. El problema no fue la empresa sino el precio: un negocio cíclico en su punto más alto de utilidades suele cotizar con múltiplos bajos justo antes de una corrección, y la cartera dependía demasiado de esa sola acción."),
  h2("3.3 Análisis técnico — MU, últimos 3 meses"),
  imagen("tecnico_mu.png", 560, 420),
  fuente(`${t.fuente}; ${t.desde} a ${t.hasta}.`),
  tabla(["Indicador", "Valor al " + t.hasta, "Lectura"], [
    ["Cierre", `${num(t.cierre)} USD`, `Variación de 3 meses: ${pct(t.variacion_3m, 1)}`],
    ["Media móvil 20 / 50", `${num(t.sma20)} / ${num(t.sma50)} USD`, t.cierre < t.sma20 && t.sma20 < t.sma50 ? "Precio debajo de ambas medias y la de 20 bajo la de 50: tendencia bajista" : "Tendencia mixta"],
    ["RSI 14 (Wilder)", num(t.rsi14), t.rsi14 < 30 ? "Sobreventa" : t.rsi14 > 70 ? "Sobrecompra" : "Zona neutral, sin sobreventa"],
    ["MACD (12-26-9)", `${num(t.macd)} / señal ${num(t.senal)}`, t.macd < t.senal ? "MACD bajo su señal: impulso negativo" : "MACD sobre su señal: impulso positivo"]], [2600, 2600, 3638]),
  p("La ficha de Actinver (TechRules) del 13-nov-2026 coincide con esta lectura: tendencia de corto y mediano plazo «muy bajista», riesgo «extremo», volatilidad de 73.74 %, beta de 1.80 frente al índice de mercados desarrollados, VaR a una semana de −15.60 % y un retroceso de −32.11 % desde el máximo anual."),
  fuente("Catálogo de fichas Actinver / TechRules, recopilación del 18-nov-2026 (ficha de MU, datos al cierre del 13-nov-2026)."),
  p("Interpretación: a mediados de noviembre MU seguía en tendencia bajista (precio bajo sus medias y MACD negativo), sin señal de sobreventa extrema; técnicamente no había razón para aumentar la posición, lo que respalda la decisión de reducir la concentración en tecnología."),
  new Paragraph({ children: [new PageBreak()] })];

const cerradas = [...new Set(d.movimientos_todos.filter((m) => m.a === 0).map((m) => m.instrumento))];
const final = [h1("4. Informe final (Entregable 3)"),
  h2("4.1 Resumen final del portafolio"),
  tabla(["Concepto", "Valor"], [
    ["Valor final del portafolio", `${mxn(fin.valor)} (${fecha(fin.hora)})`],
    ["Rentabilidad total", `${pct(fin.rend)} sobre ${mxn(d.capital_inicial)}`],
    ["Desviación estándar diaria (anualizada)", `${pct(r.desv_diaria)} (${pct(r.desv_anual, 1)})`],
    ["VaR histórico 95 % a un día", `${pct(r.var95_historico_diario)}: en 19 de cada 20 días la pérdida no superó este porcentaje`],
    ["Peor día / mejor día", `${pct(r.peor_dia)} / ${pct(r.mejor_dia)}`],
    ["Benchmark: " + (bm?.instrumento || "—"), `${pct(bm?.rendimiento)} del ${bm?.inicio} al ${bm?.fin}`]], [3600, 5238]),
  p(`Las métricas de riesgo usan ${r.observaciones} rendimientos diarios calculados con la última captura de cada día; es una muestra corta, por lo que el VaR es aproximado. Frente al mercado mexicano, el portafolio quedó ${pct(fin.rend - (bm?.rendimiento || 0))} por debajo del NAFTRAC.`),
  ...(d.fx ? [p(`Riesgo cambiario: las emisoras del SIC cotizan en pesos, pero su valor sigue al dólar. Del ${d.fx.inicio[0]} al ${d.fx.fin[0]} el tipo de cambio FIX pasó de ${d.fx.inicio[1].toFixed(4)} a ${d.fx.fin[1].toFixed(4)} pesos por dólar (${pct(d.fx.variacion)}). La depreciación del peso amortiguó en esa proporción la caída en dólares de MU, AMD y NVDA; sin ella, la pérdida del portafolio habría sido mayor. Es la ventaja de diversificar en otra moneda: protege cuando el peso se debilita y resta cuando se fortalece.`), fuente("Banxico, tipo de cambio FIX (SIE), guardado por Lynx Market.")] : []),
  imagen("evolucion.png", 560, 252),
  fuente("capturas del portal (34) y cierres EOD de NAFTRAC (EODHD) guardados en Lynx Market."),
  h2("4.2 Análisis de resultados por acción"),
  p("Posiciones al cierre: se mantuvieron hasta el final del Reto. La justificación y la conclusión de cada una:"),
  tabla(["Instrumento", "Costo prom.", "Precio final", "Rend.", "Justificación y conclusión"], fin.posiciones.map((x) => [sym(x.instrumento), mxn(x.costo_promedio), mxn(x.precio), pct(x.rend, 1), CONCLUSION[x.instrumento] || "Mantener: posición pequeña de la última semana."]), [1100, 1300, 1300, 900, 4238]),
  fuente("captura final del portal (12-nov-2026)."),
  p("Posiciones vendidas durante el concurso. El precio es el de la última captura en que aparecían, no el de la venta exacta:"),
  tabla(["Instrumento", "Salida", "Costo prom.", "Último precio", "Rend.", "Justificación de la venta"], d.cerradas.map((x) => [sym(x.instrumento), x.salida || "—", mxn(x.costo_promedio), mxn(x.precio), x.rend != null && Math.abs(x.rend) < 5 ? pct(x.rend, 1) : "s/d", VENTA[x.instrumento] || "—"]), [1100, 1100, 1250, 1250, 800, 3338]),
  fuente("capturas del portal registradas en Lynx Market; s/d: el costo registrado del fondo (1 título) no es consistente."),
  p(`Posiciones cerradas durante el concurso: ${cerradas.map(sym).join(", ")}. La salida de MU, NVDA, AMD y Grupo México del 10 y 11 de noviembre liberó efectivo que se reinvirtió en consumo básico (FEMSA, KOF, Arca Continental, Target) y salud (Merck, Eli Lilly, AbbVie, Moderna), con Chevron y Exxon en energía.`),
  vineta([b("Ganadoras: "), "Exxon Mobil (+7.5 % sobre costo), Arca Continental y Chevron (≈ +2 %)."]),
  vineta([b("Perdedoras: "), "Novavax (−19.3 %) y Moderna (−8.1 %). En tecnología, MU era la posición de mayor peso cuando cayó el sector (ver la caída del 3 al 5 de noviembre en la serie del anexo C)."]),
  h2("4.3 Capturas y evidencias"),
  ...captura("p131_0.png", "Figura 5. Portafolio final al 12-nov-2026, 22:54: valuación $784,440.07, −21.56 % (corte O40, evidencia E075)."),
  ...captura("p132_0.png", "Figura 6. Posiciones finales al 12-nov-2026 (corte O40, evidencia E076)."),
  ...captura("p133_0.png", "Figura 7. Continuación de las posiciones finales (corte O40, evidencia E077)."),
  ...captura("p124_0.png", "Figura 8. Portafolio el 10-nov-2026 tras iniciar la rotación (corte O37, evidencia E068)."),
  ...captura("p126_0.png", "Figura 9. Portafolio el 11-nov-2026, 10:36 (corte O38, evidencia E070)."),
  p("Nota: las pantallas del portal no muestran el nombre del equipo; el código y el nickname se anotan en el anexo B."),
  p("La gráfica general del comportamiento del portafolio está en la sección 4.1. Los videos del proyecto no se incluyen en este documento: se consultan desde la hoja de recursos con códigos QR que acompaña la entrega."),
  h2("4.4 Reflexión final"),
  vineta([b("Decisiones clave: "), "concentrar casi 50 % en MU al inicio (mayor impacto negativo) y rotar a consumo y salud en la última semana (redujo la volatilidad, pero tarde)."]),
  vineta([b("Errores: "), "no limitar el peso por emisora por debajo del tope del Reto; reaccionar a la caída del sector después y no antes; tomar posiciones pequeñas de bajo valor informativo (SLV, ACTDUAL, PFE)."]),
  vineta([b("Lecciones: "), "el riesgo de concentración se mide antes de buscar rendimiento; comparar siempre contra una referencia simple (1/N o el índice); un modelo sin ventaja demostrada fuera de muestra no debe decidir solo."]),
  vineta([b("Aprendizaje con IA: "), "para el concurso usamos Gemini: generó el código de optimización en Python y el Excel con Solver del portafolio óptimo, y verificó el resultado. Lynx Market, nuestra terminal (programada antes con Claude y Codex), recibió ese portafolio sin modificarse. Con ella medimos: optimización de Markowitz, VaR/CVaR, validación fuera de muestra y registro de cada captura. La IA aceleró el análisis, pero también mostró sus límites: ningún modelo superó a la cartera equiponderada fuera de muestra, y así lo declaramos."]),
  ...(eq.constancias ? [vineta([b("Formación: "), `durante el Reto completamos ${eq.constancias.cursos.length} cursos de ${eq.constancias.emisor} (análisis técnico, ETFs, fondos, portafolios y planeación financiera); las constancias están en el anexo D.`])] : []),
  h2("4.5 Nota sobre el uso de la inteligencia artificial"),
  p("La inteligencia artificial fue una herramienta de apoyo, no la autora del trabajo. El equipo definió el perfil de inversión, eligió las emisoras, decidió cada compra y venta, y la capturó a mano en el simulador del Reto; ninguna operación la ejecutó una IA. Para el concurso usamos Gemini: con los cierres de los 16 instrumentos generó el código de optimización en Python (SciPy, 500 puntos de inicio) y el Excel con Solver del portafolio óptimo de Markowitz, y comprobó que es el máximo global. Ese portafolio lo ingresamos en Lynx Market sin modificar el programa. Lynx Market se programó antes con los asistentes Claude y Codex; ahí calculamos indicadores y ordenamos los datos del Reto."),
  p("Todas las cifras de este informe se comprobaron contra las capturas del portal y fuentes oficiales (SEC EDGAR, Banxico y la ficha de Actinver), y las interpretaciones, conclusiones y errores son responsabilidad del equipo. Usamos la IA para trabajar más rápido y con más orden, no para sustituir nuestro criterio. La declaratoria completa, con cada modelo utilizado, está en la sección 5."),
  ...propuesta(),
  ...plantillaOficial(),
  new Paragraph({ children: [new PageBreak()] })];

// APA 7: orden alfabético, sangría francesa y cursivas marcadas con *…*.
// Declaratoria de uso de IA (formato UVM): modelos con cita, proceso con el humano en el ciclo, reflexión y comprobación de fuentes.
const declaratoria = [h1("5. Declaratoria de uso de inteligencia artificial"),
  p("El equipo Lynx Market declara que utilizó herramientas de inteligencia artificial generativa como apoyo en este trabajo, en los términos que se describen a continuación. Ninguna IA tomó decisiones de inversión ni ejecutó operaciones: todas las compras y ventas del Reto las decidió y capturó el equipo a mano en el simulador de Actinver."),
  h2("5.1 Modelos utilizados y cita en formato institucional"),
  tabla(["Modelo", "Cita (APA 7)", "Para qué se usó"], [
    ["Gemini, modo «Hydrogen» (Google), plan Plus", "Google. (2026). Gemini [Modelo de lenguaje de gran tamaño]. https://gemini.google.com. Consultado del 28 de noviembre al 8 de diciembre de 2026.", "Revisó celda por celda la plantilla oficial de Excel; generó el código de optimización en Python y el Excel con Solver del portafolio óptimo; es la Gema «lynx-market-portafolio-optimo» de la repentina (fases 1 a 5)."],
    ["Claude Opus 5.5 (Anthropic), en Claude Code", "Anthropic. (2026). Claude Opus 5.5 [Modelo de lenguaje de gran tamaño]. https://claude.ai. Consultado de septiembre al 8 de diciembre de 2026.", "Programó la mayor parte de la terminal Lynx Market. Como apoyo al equipo: borradores del informe, los guiones y el pitch; edición del video; hoja de códigos QR; verificación de cifras y enlaces."],
    ["Claude Sonnet 5 y Claude Fable 5.2 (Anthropic)", "Anthropic. (2026). Claude Sonnet 5; Claude Fable 5.2 [Modelos de lenguaje de gran tamaño]. https://claude.ai. Consultados en octubre y noviembre de 2026.", "Partes del código de la terminal y una revisión de mejoras (validación fuera de muestra de las reglas de riesgo)."],
    ["Codex (OpenAI)", "OpenAI. (2026). Codex [Agente de programación basado en modelos de lenguaje]. https://openai.com/codex. Consultado de octubre a diciembre de 2026.", "Programó y revisó módulos de la terminal y revisó el script que arma la plantilla oficial del portafolio."]],
    [2100, 3500, 3238]),
  h2("5.2 Descripción del proceso (humano en el ciclo)"),
  p("Construimos el proyecto en tres pasos, de lo manual a lo automático, y en cada uno la IA propuso y el equipo decidió:"),
  vineta([b("Paso 1 · Excel: "), "llenamos la plantilla oficial con los precios de Investing.com y calculamos rendimientos, covarianza y el portafolio con Solver. Le pedimos a Gemini que revisara cada celda; marcó correcciones en comentarios (por ejemplo, el riesgo del portafolio bajó de 9.06 % a 2.21 % al corregir los pesos). Revisamos cada corrección, recalculamos el libro y decidimos cuáles aceptar."]),
  vineta([b("Paso 2 · Gema de Gemini: "), "escribimos las instrucciones de la Gema y le dimos el archivo de precios. Ejecutó las fases 1 a 4 y la usamos como simulador (tope de 25 % por emisora y $1,000,000). No le creímos a ciegas: recalculamos todo con nuestro propio código en Python y las 19 cifras comparadas coincidieron. Cuando Google convirtió las Gems en habilidades, adaptamos la Gema a ese formato."]),
  vineta([b("Paso 3 · Terminal Lynx Market: "), "le dimos a Claude y a Codex los requisitos (solo informar y simular, datos legales y gratuitos, nunca enviar órdenes) y revisamos lo que programaron con pruebas automáticas. Cuando los modelos no mostraron ventaja fuera de muestra frente a repartir en partes iguales, lo declaramos en vez de ocultarlo."]),
  vineta([b("Apoyo al equipo: "), "Claude preparó borradores del informe, del guion, del pitch y del video. El equipo los leyó, corrigió errores (por ejemplo, el guion decía 12 instrumentos y lo corregimos a 16) y aprobó la versión final de cada texto."]),
  p("En todo momento el equipo dirigió el proceso, validó la información, decidió qué incluir o descartar y asume la responsabilidad de la coherencia y la veracidad del trabajo final."),
  h2("5.3 Reflexión sobre ventajas, limitaciones y aprendizajes"),
  p("La principal ventaja fue la velocidad: la IA convirtió en minutos tareas de horas, como revisar una plantilla completa o recalcular la frontera eficiente con otro tope. También nos dio una segunda opinión: usar modelos distintos (Gemini, Claude y Codex) nos permitió que uno revisara el trabajo del otro. Las limitaciones fueron reales: Gemini entregó un Excel con funciones que fallaban en otros programas y hubo que corregirlas; las herramientas cambian sin aviso (las Gems pasaron a ser habilidades); y ningún modelo pudo predecir el mercado: con 11 meses de datos el error de estimación es grande y ningún modelo superó con claridad a la cartera equiponderada fuera de muestra. Aprendimos que la IA amplifica el trabajo solo cuando el equipo entiende lo que pide y comprueba lo que recibe; el criterio, las decisiones y los errores siguen siendo nuestros."),
  h2("5.4 Comprobación de fuentes"),
  p("Verificamos lo que generó la IA contra fuentes académicas y oficiales:"),
  vineta([b("Markowitz (1952): "), "el modelo de media y varianza, la frontera eficiente y la diversificación que calcula la Gema siguen su planteamiento original."]),
  vineta([b("DeMiguel, Garlappi y Uppal (2009): "), "justifica comparar siempre contra la cartera 1/N; con esa referencia evaluamos fuera de muestra lo que propuso cada modelo."]),
  vineta([b("Ledoit y Wolf (2004): "), "respalda el ajuste de la matriz de covarianza que usa la terminal cuando hay pocos datos."]),
  vineta([b("Datos: "), "precios de Investing.com, tasa de CETES 28 de Banxico y reportes de la SEC (EDGAR); cada cifra del informe se cotejó con las capturas del portal del Reto, y los resultados de la Gema se recalcularon de forma independiente en Python."]),
  new Paragraph({ children: [new PageBreak()] })];

const refs = [h1("6. Referencias"),
  ...["Actinver. (2026). *Reto Actinver 2026: bases y mecánica*. https://www.retoactinver.com/web/reto-actinver/bases-y-mecanica",
    "DeMiguel, V., Garlappi, L., & Uppal, R. (2009). Optimal versus naive diversification: How inefficient is the 1/N portfolio strategy? *The Review of Financial Studies, 22*(5), 1915–1953. https://doi.org/10.1093/rfs/hhm075",
    "Investing.com. (2026). *Datos históricos de acciones, ETF y USD/MXN* [Base de datos]. https://www.investing.com/equities/",
    "Ledoit, O., & Wolf, M. (2004). Honey, I shrunk the sample covariance matrix. *The Journal of Portfolio Management, 30*(4), 110–119. https://doi.org/10.3905/jpm.2004.110",
    "Markowitz, H. (1952). Portfolio selection. *The Journal of Finance, 7*(1), 77–91. https://doi.org/10.2307/2975974",
    "Micron Technology, Inc. (2026). *Form 10-K for the fiscal year ended September 3, 2026*. U.S. Securities and Exchange Commission. https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0000723125",
    "TechRules & Actinver. (2026). *Ficha de análisis de Micron Technology (MU), datos al cierre del 13 de noviembre de 2026* [Ficha de instrumento]. Catálogo de instrumentos del Reto Actinver.",
    "U.S. Securities and Exchange Commission. (2026). *EDGAR: Company filings*. https://www.sec.gov/edgar",
    "Wilder, J. W. (1978). *New concepts in technical trading systems*. Trend Research."]
    .map((x) => new Paragraph({ spacing: { after: 120 }, indent: { left: 720, hanging: 720 },
      children: x.split("*").map((t, k) => new TextRun({ text: t, italics: k % 2 === 1 })) })),
  new Paragraph({ children: [new PageBreak()] })];

const anexos = [h1("Anexos"),
  h2("A. Capturas completas de la plataforma Actinver"),
  p("El expediente completo está en la «Cronología integral de mi portafolio» (277 páginas): 40 cortes fechados del 30-sep al 12-nov-2026, con 77 imágenes originales del portal (evidencias E001 a E077), el calendario diario y las fichas de los 31 instrumentos. Aquí se incluyen las capturas del 12-nov por la mañana, antes del cierre final."),
  ...captura("p128_0.png", "Figura A1. Portafolio al 12-nov-2026, 09:15 (corte O39, evidencia E072)."),
  ...captura("p129_0.png", "Figura A2. Posiciones al 12-nov-2026, 09:15 (corte O39, evidencia E073)."),
  ...captura("p130_0.png", "Figura A3. Continuación de las posiciones al 12-nov-2026, 09:15 (corte O39, evidencia E074)."),
  h2("B. Códigos de equipo y nickname"),
  p([b("Nombre del equipo: "), eq.equipo || pend("nombre del equipo")]),
  p([b("Nickname en el Reto: "), eq.nickname || pend("nickname del Reto")]),
  p([b("Código del equipo: "), eq.codigo || pend("código del equipo en el Reto")]),
  ...(eq.matriculas ? [tabla(["Integrante", "Matrícula"], Object.entries(eq.matriculas), [5838, 3000])] : []),
  h2("C. Serie del valor del portafolio (última captura de cada día)"),
  tabla(["Fecha", "Valor (MXN)", "Rend. acumulado"], d.serie.map((x) => [x.fecha, mxn(x.valor), pct(x.valor / d.capital_inicial - 1)]), [2800, 3200, 2838]),
  fuente("capturas del portal registradas en Lynx Market (data/archivo/reto-actinver-2026-20261117.db)."),
  h2("D. Evidencias de asesorías y cursos"), ...(eq.constancias ? [
    p(`Durante el Reto el equipo tomó cursos de ${eq.constancias.emisor}. ${eq.constancias.titular} obtuvo ${eq.constancias.cursos.length} constancias:`),
    tabla(["#", "Curso", "Certificado n.º"], eq.constancias.cursos.map(([c, n], i) => [String(i + 1), c, `n.º ${n}`]), [600, 6238, 2000]),
    fuente(`constancias en PDF emitidas por ${eq.constancias.emisor}; no muestran la fecha de emisión.`),
    cuadricula(eq.constancias.cursos.map(([c], k) => [`c${k}.png`, `${k + 1}. ${c}`]))]
    : [p("Sección opcional según el formato; el equipo no incluye evidencias de asesorías.")]),
  h2("E. Herramienta de apoyo"), p("Lynx Market (proyecto independiente, sin afiliación con Grupo Actinver): https://github.com/Maikolv/lynx-market. Solo informa y simula; no envía órdenes."),
  p("Demo en línea, sin instalar nada y con datos simulados: https://maikolv.github.io/lynx-market/terminal/. Tiene las secciones de la terminal local y permite probar el generador de portafolios con Markowitz, las simulaciones, el backtesting y el asistente."),
  ...(po ? [h2("F. Plantilla oficial del portafolio (Excel)"),
    p("Tres libros con el diseño de Lynx Market, en la carpeta «Plantilla oficial del portafolio» de Drive y en la carpeta plantilla_oficial del ZIP:"),
    tabla(["Archivo", "Contenido"], [
      ["Plantilla_Oficial_Lynx_Market.xlsx", "La plantilla del equipo tal como se entregó: precios de Investing.com, rendimientos, covarianza, proporciones y Re, Var y RI del portafolio."],
      ["Revision_Gemini_Plantilla_Oficial.xlsx", "Revisión de Gemini: cada celda confirmada o corregida tiene un comentario; proporciones de mínimo riesgo para Re 3 %, Rf y Sharpe; Solver precargado. Incluye la hoja «Revisión de Gemini» con la tabla de hallazgos."],
      ["Portafolio_Definitivo_Lynx_Market.xlsx", "Versión definitiva en pesos: guía, portafolio con Solver (máximo Sharpe con tope), cierres mensuales, cierres diarios del Reto de Investing.com y de Lynx Market, comparación de fuentes y ponderación de todas las emisoras."]],
      [3200, 5638]),
    fuente(`Investing.com, tablas públicas «Historical Data» (${po.investing_series} series); el fondo ACTDUAL B no cotiza ahí y su precio viene de los estados de cuenta de Actinver.`)] : [])];

const doc = new Document({
  creator: "Equipo Reto Actinver 2026", title: "Informe escrito — Finanzas en la Era de la IA",
  styles: { default: { document: { run: { font: FUENTE, size: 20 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 28, bold: true, color: ROJO }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 23, bold: true, color: "1F2229" }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 1 } }] },
  numbering: { config: [{ reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
  sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1417, right: 1701, bottom: 1417, left: 1701, header: 708, footer: 708 } } },
    headers: { default: new Header({ children: [new Paragraph("ENCABEZADO")] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT] })] })] }) },
    children: [...portada, ...indice, ...resumen, ...plan, ...seg, ...final, ...declaratoria, ...refs, ...anexos] }],
});

(async () => {
  // El encabezado y el pie se reemplazan por los de la plantilla UVM (logos anclados), sin tocar el cuerpo.
  const gen = await JSZip.loadAsync(await Packer.toBuffer(doc));
  const pla = await JSZip.loadAsync(fs.readFileSync(PLANTILLA));
  const rels = await gen.file("word/_rels/document.xml.rels").async("string");
  const objetivo = (tipo) => rels.match(new RegExp(`Type="[^"]+/${tipo}" Target="([^"]+)"`))[1];
  const hdr = objetivo("header"), ftr = objetivo("footer");
  gen.file(`word/${hdr}`, await pla.file("word/header1.xml").async("string"));
  gen.file(`word/_rels/${hdr}.rels`, (await pla.file("word/_rels/header1.xml.rels").async("string")).replace(/media\/image(\d)\.png/g, "media/uvm$1.png"));
  gen.file(`word/${ftr}`, await pla.file("word/footer1.xml").async("string"));
  gen.file(`word/_rels/${ftr}.rels`, (await pla.file("word/_rels/footer1.xml.rels").async("string")).replace(/media\/image(\d)\.png/g, "media/uvm$1.png"));
  for (const i of [1, 2, 3]) gen.file(`word/media/uvm${i}.png`, await pla.file(`word/media/image${i}.png`).async("nodebuffer"));
  let tipos = await gen.file("[Content_Types].xml").async("string");
  if (!tipos.includes('Extension="png"')) tipos = tipos.replace("<Types ", "<Types ").replace(/(<Types[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>');
  gen.file("[Content_Types].xml", tipos);
  fs.mkdirSync(path.dirname(SALIDA), { recursive: true });
  fs.writeFileSync(SALIDA, await gen.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log(SALIDA);
})().catch((e) => { console.error(e); process.exit(1); });
