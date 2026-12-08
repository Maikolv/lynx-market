"""Video de fondo de la Repentina (8-dic-2026): cómo se construyó Lynx Market, de Excel a la Gema de Gemini y a la terminal.

Dura 5:00 y sigue los bloques del pitch (scripts/pitch_bloques.cjs). Sin voz: se proyecta detrás del equipo.
Fuentes de imagen (todas reales, nada simulado):
  - Excel: hojas de entregables/plantilla_oficial convertidas con LibreOffice (_renders/excel/*_pN.png).
  - Gema: capturas de Gemini en entregables/repentina/evidencia.
  - Terminal: grabaciones de scripts/grabar_terminal.cjs (horizontal del 28-nov y completo del 8-dic).

  uv run --no-project --with pillow python scripts/video_fondo_repentina.py
  → entregables/repentina/Video_fondo_Lynx_Market_Excel_Gema_Terminal.mp4 y Miniatura_video_fondo.png
"""
import math
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[1]
TMP = RAIZ / "data" / "medios" / "video" / "fondo"
EXC = RAIZ / "_renders" / "excel"
EVI = RAIZ / "entregables" / "repentina" / "evidencia"
GRA = RAIZ / "data" / "medios" / "video" / "grabaciones"
SALIDA = RAIZ / "entregables" / "repentina" / "Video_fondo_Lynx_Market_Excel_Gema_Terminal.mp4"
MINI = RAIZ / "entregables" / "repentina" / "Miniatura_video_fondo.png"
W, H, BARRA = 1920, 1080, 140
AW, AH = W, H - BARRA
NEGRO, ROJO, GRIS, BLANCO = (10, 11, 13), (180, 38, 38), (120, 126, 136), (240, 240, 240)
F = lambda n, b=False: ImageFont.truetype(f"C:/Windows/Fonts/{'GOTHICB' if b else 'GOTHIC'}.TTF", n)
PASOS = ["EXCEL", "GEMA DE GEMINI", "TERMINAL LYNX MARKET"]


def recortar(im):
    """Quita el margen blanco de una página exportada."""
    fondo = Image.new(im.mode, im.size, (255, 255, 255))
    caja = ImageChops.difference(im, fondo).getbbox()
    return im.crop(caja) if caja else im


def barra(paso, texto):
    """Barra superior transparente: marca, ruta de 3 pasos (el actual en rojo) y qué se ve."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, BARRA], fill=NEGRO + (255,))
    d.rectangle([0, BARRA - 4, W, BARRA], fill=ROJO + (255,))
    d.rectangle([40, 34, 66, 60], fill=ROJO + (255,))
    d.text((80, 28), "LYNX MARKET", font=F(30, True), fill=BLANCO)
    x = 520
    for i, nom in enumerate(PASOS):
        actual = i + 1 == paso
        etiqueta = f"{i + 1}  {nom}"
        ancho = d.textlength(etiqueta, font=F(26, True)) + 40
        if actual:
            d.rounded_rectangle([x, 20, x + ancho, 70], 10, fill=ROJO + (255,))
        else:
            d.rounded_rectangle([x, 20, x + ancho, 70], 10, outline=GRIS + (255,), width=2)
        d.text((x + 20, 30), etiqueta, font=F(26, True), fill=BLANCO if actual or paso == 0 else GRIS)
        x += ancho + 16
        if i < 2:
            d.text((x, 28), "→", font=F(30, True), fill=GRIS)
            x += 44
    d.text((40, 86), texto, font=F(30), fill=BLANCO)
    return im


def tarjeta(titulo, sub, nota=""):
    im = Image.new("RGB", (W, H), NEGRO)
    d = ImageDraw.Draw(im)
    d.rectangle([0, H - 12, W, H], fill=ROJO)
    d.rectangle([160, 430, 176, 650], fill=ROJO)
    d.text((210, 420), titulo, font=F(96, True), fill=BLANCO)
    d.text((214, 560), sub, font=F(44), fill=(200, 200, 205))
    if nota:
        d.text((214, 640), nota, font=F(30), fill=GRIS)
    d.text((160, 120), "LYNX MARKET · FINANZAS EN LA ERA DE LA IA", font=F(30, True), fill=ROJO)
    return im


def ff(args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


SAL = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30", "-an"]


def seg_tarjeta(n, im, dur):
    p = TMP / f"{n}.png"; im.save(p)
    # Acercamiento lento (3 %) para que la tarjeta no quede inmóvil.
    vf = (f"scale=2112:1188,crop={W}:{H}:x='96*t/{dur}':y='54*t/{dur}',"
          f"fade=t=in:st=0:d=0.6,fade=t=out:st={dur - 0.6}:d=0.6")
    ff(["-loop", "1", "-framerate", "30", "-t", str(dur), "-i", str(p), "-vf", vf, *SAL, str(TMP / f"{n}.mp4")])


def seg_imagen(n, ruta, dur, paso, texto, trim=False, dir_="diag"):
    im = Image.open(ruta).convert("RGB")
    if trim:
        im = recortar(im)
    s = max(1.3 * AW / im.width, 1.3 * AH / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    p = TMP / f"{n}_img.png"; im.save(p)
    b = TMP / f"{n}_barra.png"; barra(paso, texto).save(b)
    e = f"(0.5-0.5*cos(PI*t/{dur}))"  # avance suave al inicio y al final
    x, y = {"diag": (f"(iw-{AW})*{e}", f"(ih-{AH})*{e}"), "inv": (f"(iw-{AW})*(1-{e})", f"(ih-{AH})*{e}")}[dir_]
    fc = (f"[0:v]crop={AW}:{AH}:x='{x}':y='{y}',pad={W}:{H}:0:{BARRA}:color=0x0a0b0d[c];[c][1:v]overlay=0:0,"
          f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur - 0.5}:d=0.5[v]")
    ff(["-loop", "1", "-framerate", "30", "-t", str(dur), "-i", str(p), "-i", str(b), "-filter_complex", fc,
        "-map", "[v]", *SAL, "-t", str(dur), str(TMP / f"{n}.mp4")])


def seg_video(n, ruta, ini, dur, paso, texto):
    b = TMP / f"{n}_barra.png"; barra(paso, texto).save(b)
    fc = (f"[0:v]fps=30,scale={AW}:{AH}:force_original_aspect_ratio=decrease,pad={AW}:{AH}:(ow-iw)/2:(oh-ih)/2:color=0x0a0b0d,"
          f"pad={W}:{H}:0:{BARRA}:color=0x0a0b0d[c];[c][1:v]overlay=0:0,"
          f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur - 0.5}:d=0.5[v]")
    ff(["-ss", str(ini), "-t", str(dur), "-i", str(ruta), "-i", str(b), "-filter_complex", fc,
        "-map", "[v]", *SAL, "-t", str(dur), str(TMP / f"{n}.mp4")])


def miniatura():
    """1280x720: tres pasos con capturas reales y el título grande."""
    m = Image.new("RGB", (1280, 720), NEGRO)
    d = ImageDraw.Draw(m)
    fotos = [recortar(Image.open(EXC / "Revision_Gemini_Plantilla_Oficial_p2.png").convert("RGB")),
             Image.open(EVI / "03_gema_frontera.jpg").convert("RGB").crop((600, 140, 1225, 540)),
             Image.open(TMP / "cuadro_terminal.png").convert("RGB")]
    for i, f in enumerate(fotos):
        x0 = 40 + i * 410
        f = f.resize((380, round(380 * f.height / f.width)))
        f = f.crop((0, 0, 380, min(f.height, 250)))
        m.paste(f, (x0, 400))
        d.rectangle([x0, 400, x0 + 379, 400 + f.height - 1], outline=ROJO, width=4)
        d.text((x0, 660), f"{i + 1} · {['EXCEL', 'GEMA DE GEMINI', 'TERMINAL'][i]}", font=F(30, True), fill=BLANCO)
        if i < 2:
            d.text((x0 + 386, 490), "→", font=F(44, True), fill=ROJO)
    d.text((40, 40), "DE EXCEL A NUESTRA", font=F(84, True), fill=BLANCO)
    d.text((40, 140), "PROPIA TERMINAL", font=F(84, True), fill=ROJO)
    d.text((44, 262), "Markowitz + IA · cómo construimos Lynx Market", font=F(38), fill=(210, 210, 215))
    d.text((44, 318), "Reto Actinver 2026 · UVM", font=F(30), fill=GRIS)
    m.save(MINI)


def main():
    TMP.mkdir(parents=True, exist_ok=True)
    H_, C_ = GRA / "horizontal", GRA / "completo"
    ex = lambda n: EXC / f"{n}.png"
    plan = [  # (nombre, tipo, args) en el orden del pitch; total 300 s
        ("t00", "tarjeta", (tarjeta("De Excel a la terminal", "Cómo construimos Lynx Market en tres pasos", "1 Excel  →  2 Gema de Gemini  →  3 Terminal Lynx Market"), 8)),
        ("a01", "imagen", (ex("Portafolio_Definitivo_Lynx_Market_p2"), 9, 0, "Paso 1 · Excel: el portafolio con Solver", True)),
        ("a02", "imagen", (EVI / "03_gema_frontera.jpg", 9, 0, "Paso 2 · Gema de Gemini: la frontera eficiente", False)),
        ("a03", "video", (H_ / "portafolios.webm", 33, 9, 0, "Paso 3 · Terminal Lynx Market: Mis portafolios")),
        ("t10", "tarjeta", (tarjeta("Paso 1 · Excel", "Fases 1 y 2: universo, rendimientos y covarianza", "Plantilla oficial del equipo · precios de Investing.com · Solver"), 5)),
        ("e01", "imagen", (ex("Plantilla_Oficial_Lynx_Market_p1"), 10, 1, "Plantilla oficial: precios, rendimientos y covarianza", True)),
        ("e02", "imagen", (ex("Revision_Gemini_Plantilla_Oficial_p2"), 9, 1, "Gemini revisa cada celda de la plantilla", True, "inv")),
        ("e03", "imagen", (ex("Revision_Gemini_Plantilla_Oficial_p1"), 9, 1, "Tabla de hallazgos y correcciones de Gemini", True)),
        ("e04", "imagen", (ex("Portafolio_Definitivo_Lynx_Market_p2"), 10, 1, "Portafolio definitivo con Solver: máximo Sharpe", True, "inv")),
        ("e05", "imagen", (ex("Portafolio_Definitivo_Lynx_Market_p3"), 8, 1, "Cierres mensuales 2026 en pesos", True)),
        ("e06", "imagen", (ex("Portafolio_Definitivo_Lynx_Market_p8"), 9, 1, "Ponderación de todas las emisoras", True)),
        ("t20", "tarjeta", (tarjeta("Paso 2 · Gema de Gemini", "Fases 3, 4 y 5: simulación, frontera y simulador", "«lynx-market-portafolio-optimo» · comprobada con Python"), 5)),
        ("g00", "imagen", (EVI / "00_aviso_gems_ahora_habilidades.jpg", 10, 2, "Google convirtió las Gems en habilidades", False)),
        ("g01", "imagen", (EVI / "01_habilidad_instrucciones.jpg", 12, 2, "Instrucciones de la Gema", False, "inv")),
        ("g02", "imagen", (EVI / "02_habilidad_instalada.jpg", 10, 2, "La Gema instalada", False)),
        ("g04", "imagen", (EVI / "04_gema_estadistica.jpg", 12, 2, "Fases 1 y 2: estadística anualizada", False, "inv")),
        ("g05", "imagen", (EVI / "05_gema_covarianza.jpg", 11, 2, "Matriz de covarianza", False)),
        ("g03", "imagen", (EVI / "03_gema_frontera.jpg", 14, 2, "Fases 3 y 4: 10,000 portafolios y frontera eficiente", False, "inv")),
        ("g06", "imagen", (EVI / "06_gema_pesos.jpg", 12, 2, "Pesos del portafolio de máximo Sharpe", False)),
        ("g07", "imagen", (EVI / "07_gema_interpretacion.jpg", 11, 2, "La Gema explica los resultados", False, "inv")),
        ("g08", "imagen", (EVI / "08_gema_simulador_montos.jpg", 12, 2, "Fase 5 · simulador: tope de 25 % y $1,000,000", False)),
        ("g09", "imagen", (EVI / "09_gema_simulador_metricas.jpg", 11, 2, "Métricas del simulador", False, "inv")),
        ("t30", "tarjeta", (tarjeta("Paso 3 · Terminal Lynx Market", "El portafolio en un programa propio", "Programada con Claude y Codex · solo informa y simula"), 5)),
        ("v01", "video", (H_ / "portafolios.webm", 32.5, 24, 3, "Mis portafolios: Markowitz se recalcula con cada cambio")),
        ("v02", "video", (H_ / "guardados.webm", 15.6, 11, 3, "Portafolios guardados")),
        ("v03", "video", (C_ / "riesgo.webm", 9.5, 10, 3, "Propuestas: riesgo, escenarios y plan")),
        ("v04", "video", (C_ / "tecnico.webm", 25.5, 10, 3, "Ficha técnica con indicadores")),
        ("v05", "video", (C_ / "mesa.webm", 9.0, 6, 3, "Mesa de investigación")),
        ("v06", "video", (H_ / "propuestas.webm", 11.7, 9, 3, "Prueba fuera de muestra frente a repartir en partes iguales")),
        ("t40", "tarjeta", (tarjeta("Excel → Gema → Terminal", "Lynx Market · gracias", "Ejercicio escolar · no es asesoría de inversión"), 10)),
    ]
    total = sum(a[1] if t == "tarjeta" else (a[1] if t == "imagen" else a[2]) for _, t, a in plan)
    assert abs(total - 300) < 0.01, total  # mismo largo que el pitch
    for n, t, a in plan:
        if (TMP / f"{n}.mp4").exists():
            continue
        print(n, flush=True)
        if t == "tarjeta":
            seg_tarjeta(n, *a)
        elif t == "imagen":
            seg_imagen(n, *a)
        else:
            seg_video(n, *a)
    lista = TMP / "lista.txt"
    lista.write_text("".join(f"file '{(TMP / f'{n}.mp4').as_posix()}'\n" for n, _, _ in plan), encoding="utf-8")
    ff(["-f", "concat", "-safe", "0", "-i", str(lista), "-c", "copy", "-movflags", "+faststart", str(SALIDA)])
    ff(["-ss", "40", "-i", str(H_ / "portafolios.webm"), "-frames:v", "1", str(TMP / "cuadro_terminal.png")])
    miniatura()
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(SALIDA)],
                               capture_output=True, text=True).stdout)
    assert abs(dur - 300) < 1.5, dur
    print(SALIDA, round(dur, 2), "s;", MINI)


if __name__ == "__main__":
    main()
