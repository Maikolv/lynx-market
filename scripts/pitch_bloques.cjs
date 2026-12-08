// Bloques del pitch de 5 minutos (Repentina, 8-dic-2026): una sola fuente para scripts/pitch_5min.cjs (guion completo)
// y scripts/repentina_pdf.cjs (tabla de la fase 6). Progresión del proyecto: 1) Excel, 2) Gema de Gemini, 3) terminal.
"use strict";
const pct = (x, n = 1) => `${(x * 100).toFixed(n)} %`;

module.exports = (r) => {
  const o = r.optimo, u = r.uno_n, t = r.optimo_tope25, s = r.simulacion.mejor;
  // [tiempo, quién, título, lo que se dice, lo que se muestra, resumen para la tabla del PDF]
  const bloques = [
    ["0:00–0:35", "Miguel", "Apertura: el problema y la ruta",
      `Somos el equipo Lynx Market. El reto de hoy es lograr el mejor equilibrio entre riesgo y rendimiento sin depender de una sola apuesta. Lo decimos con experiencia: en el Reto Actinver pusimos casi 50 % en Micron y cerramos en −21.56 %. Para no repetirlo construimos el proyecto en tres pasos, de lo manual a lo automático: primero en Excel, después con una Gema de Gemini y por último en nuestra propia terminal, Lynx Market.`,
      "Video de fondo: portada «Excel → Gema → Terminal».",
      "Apertura: la lección del Reto (casi 50 % en Micron, −21.56 %) y la ruta del proyecto en tres pasos: Excel → Gema → terminal."],
    ["0:35–1:35", "Daniela", "Paso 1 · Excel: universo y estadística (fases 1 y 2)",
      `Empezamos donde empieza cualquier analista: en Excel. En la plantilla oficial del equipo bajamos los precios de Investing.com y calculamos a mano el cambio porcentual de cada mes, el rendimiento y la volatilidad anualizados y la matriz de covarianza; Solver buscó la mejor combinación y Gemini revisó cada celda con comentarios. Para hoy usamos los 10 activos de las etapas 1 y 2 del Reto: Micron, Grupo México, AMD, el ETF QQQ, Alpek, Applied Materials, NVIDIA, Exxon, Novavax y Pfizer, con sus cierres mensuales de 2026 en pesos. El dato clave: Exxon y Pfizer se mueven al revés que Micron, AMD y Applied Materials.`,
      "Video de fondo: bloque «Paso 1 · Excel» (precios, covarianza y Solver).",
      "Paso 1 · Excel (fases 1 y 2): plantilla oficial con precios de Investing.com, rendimientos, covarianza y Solver; Gemini revisó cada celda. Universo de hoy: 10 activos de las etapas 1 y 2 en pesos. XOM y PFE se mueven al revés que MU, AMD y AMAT."],
    ["1:35–2:35", "Valeria", "Paso 2 · La Gema: simulación y frontera (fases 3 y 4)",
      `Excel funciona, pero es lento y fácil de romper. Por eso el segundo paso fue una Gema de Gemini con instrucciones claras: le damos el archivo de precios y ella hace las fases 1 a 4. Generó 10,000 portafolios al azar, todos suman 100 % y sin ventas en corto; trazó la frontera eficiente y encontró el de mayor Sharpe con CETES 28 de 6.19 % como tasa libre de riesgo. El óptimo rinde ${pct(o.rend)} esperado con ${pct(o.riesgo)} de riesgo y Sharpe de ${o.sharpe.toFixed(2)}. Repartir en partes iguales tiene ${pct(u.riesgo)} de riesgo y Sharpe de ${u.sharpe.toFixed(2)}: con casi el mismo rendimiento, la mitad del riesgo.`,
      "Video de fondo: bloque «Paso 2 · Gema» (instrucciones, frontera y pesos).",
      `Paso 2 · Gema (fases 3 y 4): 10,000 portafolios sin cortos, frontera eficiente y máximo Sharpe: ${pct(o.rend)} de rendimiento, ${pct(o.riesgo)} de riesgo, Sharpe ${o.sharpe.toFixed(2)} contra ${u.sharpe.toFixed(2)} de 1/N.`],
    ["2:35–3:35", "Miguel", "Paso 2 en vivo · La Gema como simulador (fase 5)",
      `Esta es la Gema, «lynx-market-portafolio-optimo»; Google acaba de convertir las Gems en habilidades y ahí vive la nuestra. Funciona como simulador: le pedimos un tope de 25 % por emisora y un millón de pesos, y recalcula al momento: Sharpe de ${t.sharpe.toFixed(2)} con ${pct(t.riesgo)} de riesgo, mucho más repartido. Comprobamos todo con nuestro propio código en Python y salió idéntico.`,
      "Pantalla: Gemini, conversación «Portafolio Óptimo Lynx Market». Plan B: video de fondo o capturas del documento.",
      "Paso 2 en vivo (fase 5): la Gema como simulador; con tope de 25 % y $1,000,000 recalcula y explica. Coincide con nuestro Python."],
    ["3:35–4:25", "Camila", "Paso 3 · La terminal Lynx Market",
      `El último paso fue llevarlo a un programa propio: Lynx Market, que programamos con Claude y Codex. Recibe el portafolio de la Gema y hace lo que Excel y un chat no pueden sostener: recalcula Markowitz con cada cambio, mide el riesgo con VaR y CVaR, compara fuera de muestra contra repartir en partes iguales y guarda cada portafolio. Corre en nuestra computadora y tiene una demo en línea; solo informa y simula, nunca envía órdenes.`,
      "Video de fondo: bloque «Paso 3 · Terminal» (Mis portafolios, frontera y riesgo).",
      "Paso 3 · Terminal Lynx Market (programada con Claude y Codex): recibe el portafolio, recalcula Markowitz, mide VaR/CVaR y compara fuera de muestra contra 1/N. Solo informa y simula."],
    ["4:25–5:00", "Camila", "Cierre",
      `Tres ideas. Una: diversificar baja el riesgo más que cualquier acción sola. Dos: cada paso, del Excel a la Gema y a la terminal, hizo el análisis más rápido y verificable, pero la IA no adivina el futuro; son solo 11 meses de datos. Tres: la decisión sigue siendo nuestra. Esto es un ejercicio escolar y no es asesoría de inversión. Gracias, somos Lynx Market.`,
      "Pantalla: resumen y hoja de QR de los recursos.",
      "Cierre: diversificar baja el riesgo; Excel → Gema → terminal hizo el análisis más rápido y verificable, pero la IA no adivina el futuro (11 meses de datos). No es asesoría de inversión."],
  ];
  const preguntas = [
    ["¿Por qué tanto Pfizer y Exxon?", "Porque se mueven al revés que Micron, AMD y Applied Materials (correlación de −0.38 a −0.58): cuando esos chips caen, ellos sostienen la cartera."],
    ["¿Por qué el mejor simulado no es el óptimo?", `Diez mil intentos al azar se acercan (Sharpe ${s.sharpe.toFixed(2)}), pero el optimizador encuentra la punta exacta (${o.sharpe.toFixed(2)}).`],
    ["¿Es confiable con 11 meses?", "No para predecir: el error de estimación es grande. Sirve para mostrar el método y comparar contra 1/N."],
    ["¿Por qué tres pasos y no solo la Gema?", "Excel nos obligó a entender cada fórmula; la Gema lo automatiza y explica; la terminal lo vuelve repetible y lo compara fuera de muestra. Cada paso verifica al anterior."],
    ["¿Qué hizo Gemini y qué hicieron ustedes?", "Gemini es la Gema y los Excel del portafolio óptimo; Lynx Market lo programamos con Claude y Codex; las decisiones fueron nuestras. Todo está en la declaratoria de uso de IA."],
  ];
  return { bloques, preguntas };
};
