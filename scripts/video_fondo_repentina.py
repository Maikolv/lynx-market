"""Video de fondo de la Repentina (8-dic-2026): cómo se construyó Lynx Market, de Excel a la Gema de Gemini y a la terminal.

Dura 5:00 y sigue los bloques del pitch (scripts/pitch_bloques.cjs). Sin voz: se proyecta detrás del equipo.

Reglas de esta versión (v2, 8-dic tarde):
  - Nada sensible: Gemini se capturó sin la barra lateral (sin historial de chats ni nombre de la cuenta) y sin
    pestañas del navegador ni barra de tareas; la terminal se graba solo dentro de la página (Playwright).
  - Calidad: ninguna imagen se amplía. Todo entra a una tarjeta del mismo tamaño (1600×880) a escala 1:1 o menor:
    Gemini 1:1 (capturas nativas), Excel renderizado desde su PDF a 300 ppp, terminal 1920×1080 reducida a 1600×900.
  - Codificación x264 CRF 14, 30 cps, yuv420p (compatible con cualquier reproductor y con YouTube).

Fuentes (todas reales, nada simulado):
  - Excel: _renders/excel/*.pdf (LibreOffice desde los Excel de la entrega).
  - Gema: data/medios/video/fondo2/gemini_chat_completo.png y gemini_instrucciones.png (capturas nativas cosidas).
  - Terminal: data/medios/video/grabaciones/completo/*.webm (FORMATO=completo node scripts/grabar_terminal.cjs).

  uv run --no-project --with pillow --with pymupdf python scripts/video_fondo_repentina.py
  → entregables/repentina/Video_fondo_Lynx_Market_Excel_Gema_Terminal.mp4 y Miniatura_video_fondo.png
"""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

RAIZ = Path(__file__).resolve().parents[1]
TMP = RAIZ / "data" / "medios" / "video" / "fondo2"
EXC = RAIZ / "_renders" / "excel"
GRA = RAIZ / "data" / "medios" / "video" / "grabaciones" / "completo"
SALIDA = RAIZ / "entregables" / "repentina" / "Video_fondo_Lynx_Market_Excel_Gema_Terminal.mp4"
MINI = RAIZ / "entregables" / "repentina" / "Miniatura_video_fondo.png"
W, H, FPS, TOTAL = 1920, 1080, 30, 300
CX, CY, CW, CH = 160, 150, 1600, 880          # tarjeta de contenido, igual en todos los tramos
NEGRO, ROJO, GRIS, BLANCO = (10, 11, 13), (200, 40, 40), (120, 126, 136), (242, 242, 244)
GEM_FONDO = (15, 15, 15)
F = lambda n, b=False: ImageFont.truetype(f"C:/Windows/Fonts/{'GOTHICB' if b else 'GOTHIC'}.TTF", n)
PASOS = ["EXCEL", "GEMA DE GEMINI", "TERMINAL"]
SAL = ["-c:v", "libx264", "-preset", "slow", "-crf", "14", "-profile:v", "high", "-pix_fmt", "yuv420p",
       "-r", str(FPS), "-an"]
FONDO = None


def ff(args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


def fondo():
    """Fondo de marca: negro con un brillo rojo tenue y una retícula fina."""
    im = Image.new("RGB", (W, H), NEGRO)
    brillo = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(brillo)
    d.ellipse([-500, 500, 900, 1500], fill=90)
    d.ellipse([1300, -600, 2500, 400], fill=55)
    brillo = brillo.filter(ImageFilter.GaussianBlur(220))
    im = Image.composite(Image.new("RGB", (W, H), (70, 12, 14)), im, brillo)
    d = ImageDraw.Draw(im)
    for x in range(0, W, 80):
        d.line([(x, 0), (x, H)], fill=(18, 19, 22))
    for y in range(0, H, 80):
        d.line([(0, y), (W, y)], fill=(18, 19, 22))
    return im


def capa(paso, texto):
    """Capa superior: fondo con hueco redondeado para la tarjeta, cabecera con los 3 pasos y el texto del tramo."""
    im = FONDO.convert("RGBA")
    hueco = Image.new("L", (W, H), 0)
    ImageDraw.Draw(hueco).rounded_rectangle([CX, CY, CX + CW - 1, CY + CH - 1], 18, fill=255)
    im.putalpha(ImageChops.invert(hueco))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([CX - 2, CY - 2, CX + CW + 1, CY + CH + 1], 20, outline=(60, 62, 68, 255), width=2)
    d.rectangle([CX + 24, CY - 3, CX + 260, CY + 1], fill=ROJO + (255,))
    d.rectangle([60, 40, 92, 72], fill=ROJO + (255,))
    d.text((106, 36), "LYNX MARKET", font=F(34, True), fill=BLANCO)
    x = 560
    for i, nom in enumerate(PASOS):
        actual, hecho = i + 1 == paso, i + 1 < paso
        et = f"{i + 1}  {nom}"
        ancho = d.textlength(et, font=F(26, True)) + 44
        if actual:
            d.rounded_rectangle([x, 30, x + ancho, 82], 26, fill=ROJO + (255,))
        else:
            d.rounded_rectangle([x, 30, x + ancho, 82], 26, outline=(ROJO if hecho else GRIS) + (255,), width=2)
        d.text((x + 22, 41), et, font=F(26, True), fill=BLANCO if actual or hecho or paso == 0 else GRIS)
        x += ancho + 14
        if i < 2:
            d.text((x, 34), "›", font=F(34, True), fill=GRIS)
            x += 30
    lema = "Finanzas en la Era de la IA"
    d.text((1860 - d.textlength(lema, font=F(24)), 46), lema, font=F(24), fill=GRIS)
    d.text((CX, 100), texto, font=F(30), fill=BLANCO)
    d.rectangle([0, 1054, W, 1060], fill=(34, 35, 40, 255))
    for s in (35, 95, 215):  # inicio de cada paso sobre la barra de avance
        xm = round(s / TOTAL * W)
        d.rectangle([xm - 1, 1046, xm + 1, 1068], fill=(110, 112, 118, 255))
    return im


def tarjeta(titulo, sub, nota="", paso=0):
    """Tarjeta de título dibujada a 2× para el acercamiento sin perder nitidez."""
    k = 2
    im = FONDO.resize((W * k, H * k), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    d.rectangle([160 * k, 420 * k, 176 * k, 660 * k], fill=ROJO)
    if paso:
        d.text((210 * k, 340 * k), f"PASO {paso} DE 3", font=F(34 * k, True), fill=ROJO)
    d.text((206 * k, 400 * k), titulo, font=F(100 * k, True), fill=BLANCO)
    d.text((212 * k, 548 * k), sub, font=F(44 * k), fill=(205, 205, 210))
    if nota:
        d.text((212 * k, 624 * k), nota, font=F(30 * k), fill=GRIS)
    d.text((160 * k, 110 * k), "LYNX MARKET · FINANZAS EN LA ERA DE LA IA", font=F(30 * k, True), fill=ROJO)
    return im


def barra_avance(inicio):
    """Barra roja de avance de los 5 minutos: se desliza desde la izquierda (overlay evaluado en cada cuadro)."""
    return f"overlay=x='-{W}+({inicio}+t)/{TOTAL}*{W}':y=1054:eval=frame"


def seg_tarjeta(n, im, dur, inicio):
    p = TMP / f"{n}.png"; im.save(p)
    cuadros = dur * FPS
    # Acercamiento de 3 % sobre la imagen 2× y reducción a 1920×1080: nunca se amplía un píxel.
    vf = (f"zoompan=z='1+0.03*on/{cuadros}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps={FPS},"
          f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur - 0.5}:d=0.5")
    ff(["-loop", "1", "-framerate", str(FPS), "-t", str(dur), "-i", str(p), "-vf", vf, *SAL, "-t", str(dur),
        str(TMP / f"{n}.mp4")])


def componer(n, entrada, cont, dur, paso, texto, inicio):
    """Une fondo + contenido (dentro de la tarjeta) + capa superior y barra de avance."""
    c = TMP / f"{n}_capa.png"; capa(paso, texto).save(c)
    fc = (f"{cont},format=rgba,fade=t=in:st=0:d=0.45:alpha=1,fade=t=out:st={dur - 0.45}:d=0.45:alpha=1[c];"
          f"[1:v][c]overlay={CX}:{CY}:shortest=1[b];[b][2:v]overlay=0:0[b2];[b2][3:v]{barra_avance(inicio)},"
          f"format=yuv420p[v]")
    ff([*entrada, "-loop", "1", "-framerate", str(FPS), "-t", str(dur), "-i", str(TMP / "fondo.png"),
        "-loop", "1", "-framerate", str(FPS), "-t", str(dur), "-i", str(c),
        "-f", "lavfi", "-t", str(dur), "-i", f"color=c=0xC82828:s={W}x6:r={FPS}",
        "-filter_complex", fc, "-map", "[v]", *SAL, "-t", str(dur), str(TMP / f"{n}.mp4")])


def preparar(ruta, color=(255, 255, 255)):
    """Imagen para la tarjeta: si es más angosta o baja que la tarjeta se rellena; nunca se amplía."""
    im = Image.open(ruta).convert("RGB")
    w, h = max(im.width, CW), max(im.height, CH)
    lienzo = Image.new("RGB", (w, h), color)
    lienzo.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
    return lienzo


def seg_imagen(n, im, dur, paso, texto, inicio, desde, hasta):
    """Recorrido suave (coseno) de la esquina de la tarjeta «desde» → «hasta» dentro de la imagen."""
    p = TMP / f"{n}_img.png"; im.save(p)
    (x0, y0), (x1, y1) = desde, hasta
    lx, ly = im.width - CW, im.height - CH
    x0, x1, y0, y1 = min(x0, lx), min(x1, lx), min(y0, ly), min(y1, ly)
    e = f"(0.5-0.5*cos(PI*t/{dur}))"
    cont = f"[0:v]crop={CW}:{CH}:x='{x0}+({x1}-{x0})*{e}':y='{y0}+({y1}-{y0})*{e}'"
    componer(n, ["-loop", "1", "-framerate", str(FPS), "-t", str(dur), "-i", str(p)], cont, dur, paso, texto, inicio)


def seg_video(n, ruta, ini, dur, paso, texto, inicio):
    cont = f"[0:v]fps={FPS},scale=1600:900:flags=lanczos,crop={CW}:{CH}:0:10"
    componer(n, ["-ss", str(ini), "-t", str(dur), "-i", str(ruta)], cont, dur, paso, texto, inicio)


def excel(nombre, pagina, dpi=300):
    """Página del PDF del Excel a 300 ppp (la hoja viene ajustada a la página), sin márgenes; se recorre sin ampliar."""
    import fitz
    destino = TMP / f"x_{nombre}_p{pagina}_{dpi}.png"
    if not destino.exists():
        fitz.open(EXC / f"{nombre}.pdf")[pagina - 1].get_pixmap(dpi=dpi).save(destino)
        im = Image.open(destino).convert("RGB")
        caja = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).getbbox()
        if caja:
            m = 24
            im.crop((max(caja[0] - m, 0), max(caja[1] - m, 0), min(caja[2] + m, im.width),
                     min(caja[3] + m, im.height))).save(destino)
    return preparar(destino)


def miniatura(chat, cuadro_terminal):
    """1280×720: tres capturas reales en abanico, título enorme y cifras del resultado."""
    m = Image.new("RGB", (1280, 720), (8, 8, 10))
    brillo = Image.new("L", (1280, 720), 0)
    ImageDraw.Draw(brillo).ellipse([520, 120, 1500, 1000], fill=150)
    brillo = brillo.filter(ImageFilter.GaussianBlur(120))
    m = Image.composite(Image.new("RGB", (1280, 720), (150, 20, 24)), m, brillo)
    d = ImageDraw.Draw(m)
    d.polygon([(0, 600), (1280, 500), (1280, 548), (0, 648)], fill=(200, 40, 40))
    fotos = [excel("Portafolio_Definitivo_Lynx_Market", 2).crop((0, 0, 1600, 880)),
             chat.crop((0, 380, 1600, 1260)),
             Image.open(cuadro_terminal).convert("RGB")]
    for f, (x, y, ang) in zip(fotos, [(600, 300, -8), (790, 150, 2), (880, 360, 7)]):
        f = f.resize((400, round(400 * f.height / f.width)), Image.LANCZOS)
        marco = Image.new("RGB", (f.width + 10, f.height + 10), (200, 40, 40))
        marco.paste(f, (5, 5))
        capa_f = Image.new("RGBA", (marco.width + 60, marco.height + 60), (0, 0, 0, 0))
        ImageDraw.Draw(capa_f).rectangle([30, 38, marco.width + 30, marco.height + 38], fill=(0, 0, 0, 200))
        capa_f = capa_f.filter(ImageFilter.GaussianBlur(14))
        capa_f.paste(marco, (30, 30))
        r = capa_f.rotate(ang, resample=Image.BICUBIC, expand=True)
        m.paste(r, (x - 30, y - 30), r)
    d = ImageDraw.Draw(m)
    g = lambda n: ImageFont.truetype("C:/Windows/Fonts/impact.ttf", n)
    for txt, y in (("DE EXCEL A", 30), ("NUESTRA PROPIA", 134)):
        d.text((48, y + 5), txt, font=g(104), fill=(0, 0, 0))
        d.text((44, y), txt, font=g(104), fill=(255, 255, 255))
    d.rounded_rectangle([38, 252, 470, 372], 16, fill=(200, 40, 40))
    d.text((60, 254), "TERMINAL", font=g(104), fill=(255, 255, 255))
    d.text((50, 392), "CON IA", font=g(84), fill=(0, 0, 0))
    d.text((46, 388), "CON IA", font=g(84), fill=(255, 210, 70))
    d.text((48, 494), "Markowitz · Gemini · Claude", font=F(30, True), fill=(240, 240, 244))
    d.rounded_rectangle([40, 664, 500, 706], 10, fill=(14, 14, 18), outline=(255, 210, 70), width=2)
    d.text((58, 671), "SHARPE 2.72 · 10,000 PORTAFOLIOS", font=F(24, True), fill=(255, 255, 255))
    d.text((1060, 676), "LYNX MARKET", font=F(26, True), fill=(255, 255, 255))
    m.save(MINI)


def main():
    global FONDO
    TMP.mkdir(parents=True, exist_ok=True)
    FONDO = fondo(); FONDO.save(TMP / "fondo.png")
    chat = preparar(TMP / "gemini_chat_completo.png", color=GEM_FONDO)          # Gemini a 1:1
    inst = preparar(TMP / "gemini_instrucciones.png", color=GEM_FONDO)
    marcas = json.loads((GRA / "marcas.json").read_text(encoding="utf-8"))
    v = lambda nom, extra=0: (GRA / f"{nom}.webm", round(marcas[nom] + extra, 2))
    X = excel
    plan = [  # (nombre, tipo, argumentos, duración); el inicio se acumula para la barra de avance
        # 0:00–0:35 · Apertura (Miguel)
        ("t00", "tarjeta", lambda: (tarjeta("De Excel a la terminal", "Cómo construimos Lynx Market en tres pasos",
                                             "1 Excel  ›  2 Gema de Gemini  ›  3 Terminal Lynx Market"),), 8),
        ("a01", "imagen", lambda: (X("Portafolio_Definitivo_Lynx_Market", 2), 1, "Paso 1 · Excel: el portafolio con Solver", (0, 0), (400, 300)), 9),
        ("a02", "imagen", lambda: (chat, 2, "Paso 2 · Gema de Gemini: 10,000 portafolios y la frontera eficiente", (0, 300), (0, 420)), 9),
        ("a03", "video", lambda: (*v("riesgo"), 3, "Paso 3 · Terminal Lynx Market: propuestas, riesgo y escenarios"), 9),
        # 0:35–1:35 · Paso 1 · Excel (Daniela)
        ("t10", "tarjeta", lambda: (tarjeta("Excel", "Fases 1 y 2: universo, rendimientos y covarianza",
                                             "Plantilla oficial del equipo · precios de Investing.com · Solver", 1),), 4),
        ("e01", "imagen", lambda: (X("Plantilla_Oficial_Lynx_Market", 1), 1, "Plantilla oficial: precios, rendimientos y covarianza", (0, 0), (600, 400)), 11),
        ("e02", "imagen", lambda: (X("Revision_Gemini_Plantilla_Oficial", 2), 1, "Gemini revisa cada celda de la plantilla", (600, 0), (0, 400)), 10),
        ("e03", "imagen", lambda: (X("Revision_Gemini_Plantilla_Oficial", 1), 1, "Hallazgos y correcciones de la revisión", (0, 0), (600, 400)), 9),
        ("e04", "imagen", lambda: (X("Portafolio_Definitivo_Lynx_Market", 2), 1, "Portafolio definitivo con Solver: máximo Sharpe", (600, 300), (0, 0)), 11),
        ("e05", "imagen", lambda: (X("Portafolio_Definitivo_Lynx_Market", 3), 1, "Cierres mensuales 2026 en pesos", (0, 0), (600, 400)), 7),
        ("e06", "imagen", lambda: (X("Portafolio_Definitivo_Lynx_Market", 8), 1, "Ponderación de todas las emisoras", (600, 0), (0, 400)), 8),
        # 1:35–2:35 · Paso 2 · Gema (Valeria): creación y fases 1–4
        ("t20", "tarjeta", lambda: (tarjeta("Gema de Gemini", "Fases 3 y 4: simulación y frontera eficiente",
                                             "«lynx-market-portafolio-optimo» · comprobada con Python", 2),), 4),
        ("g00", "imagen", lambda: (inst, 2, "Así creamos la Gema: nombre, descripción e instrucciones", (0, 0), (0, 456)), 12),
        ("g01", "imagen", lambda: (chat, 2, "La Gema ejecuta Python y grafica 10,000 portafolios", (0, 0), (0, 420)), 11),
        ("g02", "imagen", lambda: (chat, 2, "Fases 1 y 2: universo de 10 activos y estadística anualizada", (0, 420), (0, 1050)), 11),
        ("g03", "imagen", lambda: (chat, 2, "Matriz de covarianza y correlación", (0, 1050), (0, 1750)), 11),
        ("g04", "imagen", lambda: (chat, 2, "Óptimo exacto, mejor simulado y repartir en partes iguales (1/N)", (0, 1750), (0, 2560)), 11),
        # 2:35–3:35 · Gema en vivo (Miguel): interpretación y fase 5, simulador
        ("g05", "imagen", lambda: (chat, 2, "Rendimiento 55.60 %, riesgo 18.18 % y Sharpe 2.72", (0, 2560), (0, 3150)), 8),
        ("g06", "imagen", lambda: (chat, 2, "La Gema explica por qué diversificar baja el riesgo", (0, 3150), (0, 3900)), 8),
        ("g07", "imagen", lambda: (chat, 2, "Fase 5 · simulador: tope de 25 % por emisora y $1,000,000", (0, 3900), (0, 4600)), 20),
        ("g08", "imagen", lambda: (chat, 2, "Con el tope de 25 % el Sharpe pasa de 2.72 a 2.61", (0, 4600), (0, 5508)), 24),
        # 3:35–4:50 · Paso 3 · Terminal (Camila) y cierre
        ("t30", "tarjeta", lambda: (tarjeta("Terminal Lynx Market", "El portafolio en un programa propio",
                                             "Programada con Claude y Codex · solo informa y simula", 3),), 4),
        ("v01", "video", lambda: (*v("propuestas"), 3, "Mis portafolios: frontera eficiente y comparación con 1/N"), 18),
        ("v02", "video", lambda: (*v("guardados"), 3, "Portafolios guardados"), 9),
        ("v03", "video", lambda: (*v("backtesting"), 3, "Backtesting reproducible"), 14),
        ("v04", "video", lambda: (*v("riesgo", 9), 3, "Propuestas: riesgo, escenarios y plan"), 10),
        ("v05", "video", lambda: (*v("tecnico"), 3, "Ficha técnica con indicadores"), 10),
        ("v06", "video", lambda: (*v("mesa"), 3, "Mesa de investigación"), 10),
        ("t40", "tarjeta", lambda: (tarjeta("Excel › Gema › Terminal", "Lynx Market · gracias",
                                             "Ejercicio escolar · no es asesoría de inversión"),), 10),
    ]
    assert sum(d for *_, d in plan) == TOTAL  # mismo largo que el pitch
    inicio = 0
    for n, t, args, dur in plan:
        if not (TMP / f"{n}.mp4").exists():
            print(n, flush=True)
            a = args()
            if t == "tarjeta":
                seg_tarjeta(n, a[0], dur, inicio)
            elif t == "imagen":
                seg_imagen(n, a[0], dur, a[1], a[2], inicio, a[3], a[4])
            else:
                seg_video(n, a[0], a[1], dur, a[2], a[3], inicio)
        inicio += dur
    lista = TMP / "lista.txt"
    lista.write_text("".join(f"file '{(TMP / f'{n}.mp4').as_posix()}'\n" for n, *_ in plan), encoding="utf-8")
    ff(["-f", "concat", "-safe", "0", "-i", str(lista), "-c", "copy", "-movflags", "+faststart", str(SALIDA)])
    cuadro = TMP / "cuadro_terminal.png"
    ruta, ini = v("propuestas", 6)
    ff(["-ss", str(ini), "-i", str(ruta), "-frames:v", "1", "-vf", "scale=1600:900:flags=lanczos,crop=1600:880:0:10",
        str(cuadro)])
    miniatura(chat, cuadro)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                str(SALIDA)], capture_output=True, text=True).stdout)
    assert abs(dur - TOTAL) < 1.0, dur
    print(SALIDA, round(dur, 2), "s;", MINI)


if __name__ == "__main__":
    main()
