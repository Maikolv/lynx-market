"""Recoloreo de Excel a la paleta de Lynx Market: solo cambian colores; fórmulas y forma quedan igual."""
import importlib.util
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill

_spec = importlib.util.spec_from_file_location("recolorear_excel", Path(__file__).parents[1] / "scripts" / "recolorear_excel.py")
rx = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(rx)


def _neutro(h):
    return h[0:2] == h[2:4] == h[4:6]


def test_paleta():
    assert rx.paleta("FFFFFF") == "FFFFFF" and rx.paleta("111318") == "111318"   # blanco y token negro se conservan
    assert rx.paleta("FF0000") in (rx.ROJO, rx.ROJO_OSCURO) and rx.paleta("C00000") == rx.ROJO_OSCURO
    for otro in ("1B365D", "00FF00", "FEF9E7", "E97132", "0F9ED5", "FFF5F5"):  # azul, verde, amarillo, naranja, rosa claro
        assert _neutro(rx.paleta(otro)), otro


def test_recolorear_conserva_formulas(tmp_path):
    p = tmp_path / "libro.xlsx"
    wb = Workbook(); ws = wb.active
    ws["A1"], ws["A2"], ws["A3"] = 1, 2, "=SUM(A1:A2)"
    ws["A3"].fill = PatternFill("solid", fgColor="1B365D"); ws["A3"].font = Font(color="00B050")
    ws.column_dimensions["A"].width = 17
    wb.save(p)
    assert rx.recolorear(p) > 0
    ws = load_workbook(p).active
    assert ws["A3"].value == "=SUM(A1:A2)" and ws.column_dimensions["A"].width == 17
    assert _neutro(ws["A3"].fill.fgColor.rgb[-6:]) and _neutro(ws["A3"].font.color.rgb[-6:])
