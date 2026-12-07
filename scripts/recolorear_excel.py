"""Lleva los colores de un .xlsx a la paleta de Lynx Market (blanco, rojo, negro y gris) sin tocar nada más.

Edita solo los valores de color dentro del XML (estilos, hojas, gráficas, dibujos, comentarios y tema): fórmulas,
valores, celdas combinadas, anchos y gráficas quedan igual byte a byte fuera de esos valores; `verificar` lo comprueba.
Regla: neutros (blanco, negro, grises) se conservan; rojos pasan a #D94848 (medio) o #B42626 (oscuro); cualquier otro
tono se vuelve el gris con la misma luminancia relativa, así el contraste con el texto no cambia.

Uso: uv run python scripts/recolorear_excel.py libro1.xlsx [libro2.xlsx ...]
"""
from __future__ import annotations

import colorsys
import re
import shutil
import sys
import zipfile
from pathlib import Path

ROJO, ROJO_OSCURO = "D94848", "B42626"
# Tokens de DESIGN.md (negros y grises con el matiz frío de la terminal, rojos de marca): se conservan tal cual.
TOKENS = {"090A0C", "121419", "1B1E24", "111318", "4A505A", "B4BAC4", "343942", "6B7280", "6E747E", "C9CBD0", "D4D4D0",
          "ECECE9", "F1F1EF", "F5F5F4", "F3F4F6", ROJO, ROJO_OSCURO, "F06A6A"}
PARTES = re.compile(r"^xl/(styles\.xml|worksheets/.+\.xml|charts/.+\.xml|drawings/.+\.(xml|vml)|theme/.+\.xml|comments.*\.xml)$")
# Atributo rgb de SpreadsheetML (AARRGGBB o RRGGBB), srgbClr/sysClr de DrawingML y colores «#rrggbb» de VML.
EXPR = re.compile(r'(rgb="(?:[0-9A-Fa-f]{2})?)([0-9A-Fa-f]{6})(")|(srgbClr val=")([0-9A-Fa-f]{6})(")|(lastClr=")([0-9A-Fa-f]{6})(")'
                  r'|((?:fillcolor|strokecolor|color2?)="#)([0-9A-Fa-f]{6})(")')


def _lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _srgb(y: float) -> int:
    v = 12.92 * y if y <= 0.0031308 else 1.055 * y ** (1 / 2.4) - 0.055
    return max(0, min(255, round(v * 255)))


def paleta(hexa: str) -> str:
    hexa = hexa.upper()
    r, g, b = (int(hexa[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    if hexa in TOKENS or max(r, g, b) - min(r, g, b) <= 4 / 255:
        return hexa  # token de DESIGN.md o gris puro: ya es de la paleta
    y = 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)
    if (h < 15 / 360 or h > 340 / 360) and 0.05 < y < 0.45:
        return ROJO if y > 0.12 else ROJO_OSCURO
    gris = _srgb(y)
    return f"{gris:02X}" * 3


def _sustituir(m: re.Match) -> str:
    g = [x for x in m.groups() if x is not None]
    return g[0] + paleta(g[1]) + g[2]


def _tema(texto: str) -> str:
    """accent1 del tema pasa a rojo de marca para que lo que use el tema por omisión salga rojo, no gris."""
    return re.sub(r'(<a:accent1>\s*<a:srgbClr val=")[0-9A-Fa-f]{6}', rf"\g<1>{ROJO}", texto)


def recolorear(ruta: Path) -> int:
    tmp = ruta.with_suffix(".tmp")
    cambios = 0
    with zipfile.ZipFile(ruta) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for info in zin.infolist():
            datos = zin.read(info)
            if PARTES.match(info.filename):
                texto = datos.decode("utf-8")
                nuevo = EXPR.sub(_sustituir, texto)
                if info.filename.startswith("xl/theme/"):
                    nuevo = _tema(nuevo)
                cambios += nuevo != texto
                datos = nuevo.encode("utf-8")
            zout.writestr(info, datos, compress_type=info.compress_type)
    verificar(ruta, tmp)
    tmp.replace(ruta)
    return cambios


def verificar(original: Path, nuevo: Path) -> None:
    """Falla si algo distinto de un valor de color cambió (mismas partes, mismo texto con los colores enmascarados)."""
    mascara = lambda t: EXPR.sub(lambda m: "".join("·" if i % 3 == 1 else x for i, x in enumerate(m.groups()) if x is not None), t)
    with zipfile.ZipFile(original) as a, zipfile.ZipFile(nuevo) as b:
        assert a.namelist() == b.namelist(), "cambió la lista de partes"
        for n in a.namelist():
            x, y = a.read(n), b.read(n)
            if x == y:
                continue
            assert PARTES.match(n), f"cambió una parte que no es de color: {n}"
            assert mascara(x.decode()) == mascara(y.decode()), f"cambió algo distinto de un color en {n}"


if __name__ == "__main__":
    for nombre in sys.argv[1:]:
        p = Path(nombre)
        respaldo = p.with_name(p.stem + "_antes_colores" + p.suffix)
        if not respaldo.exists():
            shutil.copy2(p, respaldo)
        print(f"{recolorear(p):>3} partes recoloreadas · {p}")
