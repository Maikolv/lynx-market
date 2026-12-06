"""Tres libros a partir de la plantilla oficial del equipo (Downloads/PORTAFOLIO DE INVERSIÓN FINAL.xlsx, 1-dic-2026):

1. Plantilla_Oficial_Lynx_Market.xlsx      — la plantilla tal cual (mismo contenido y fórmulas) con el diseño de Lynx Market.
2. Revision_Gemini_Plantilla_Oficial.xlsx  — la misma plantilla confirmada o corregida según la revisión de Gemini
                                             (chat «Auditoría de Portafolio Markowitz», 2-dic-2026), con un comentario en
                                             cada celda que se confirmó o corrigió.
3. Portafolio_Definitivo_Lynx_Market.xlsx  — versión definitiva: estructura oficial, todo en pesos, estadísticos muestrales,
                                             covarianza con fórmulas, Solver precargado, más los cierres de Investing.com
                                             (diarios del Reto y mensuales de 2026), los cierres que ya tenía Lynx Market,
                                             la comparación entre ambos y la ponderación de todas las emisoras.

Uso: uv run python scripts/plantilla_oficial.py
Entradas privadas: entregables/plantilla_oficial/Plantilla_oficial_original.xlsx, data/investing/*, data/terminal.db.
"""
from __future__ import annotations

import copy
import json
import sqlite3
import sys
from datetime import date
from pathlib import Path

import numpy as np
import openpyxl
import pandas as pd
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.formula import ArrayFormula
from scipy.optimize import minimize

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))
from terminal.excel_markowitz import (  # noqa: E402  mismo diseño que el Excel anterior de la terminal
    BORDE, CABECERA, ENTRADA, FUENTE, FUENTE_CAB, GRIS_RESULTADO, MARCA, NEGRO, RESULTADO, ROJO_TEXTO, SECCION, SUAVE,
    TEXTO, TEXTO_2, _encabezado, _entrada, _resultado)

CARPETA = RAIZ / "entregables" / "plantilla_oficial"
ORIGINAL = CARPETA / "Plantilla_oficial_original.xlsx"
INV = RAIZ / "data" / "investing"
CHAT_GEMINI = "https://gemini.google.com/app/d416aeb3a76b4d36"
HOY = date(2026, 12, 2)
RF_ANUAL = 0.0619  # CETES 28 de Banxico (SF43936), la misma tasa del informe
AUTOR_G, AUTOR_L = "Gemini (revisión 2-dic-2026)", "Lynx Market"
LINEA = Side(style="thin", color=BORDE)
CAJA = Border(left=LINEA, right=LINEA, top=LINEA, bottom=LINEA)
TITULO_ROJO = PatternFill("solid", fgColor=MARCA)
BLANCO_NEG = Font(name=FUENTE, bold=True, color="FFFFFF")
NORMAL = Font(name=FUENTE, color=TEXTO)
NEG = Font(name=FUENTE, bold=True, color=TEXTO)
PARCIAL = PatternFill("solid", fgColor="F1F1EF")
PCT, PCT4, NUM, COV = "0.00%", "0.0000%", "#,##0.00", "0.000000"

# Emisoras de la plantilla y su clave en los datos de Investing.com
PLANTILLA = ["FEMSA UBD", "KOF UBL", "TGT", "MRK", "AC", "CVX", "LLY", "XOM", "NVAX", "ABBV"]
CLAVE = {"FEMSA UBD": "FEMSA", "KOF UBL": "KOF", "AC": "AC"} | {k: k for k in ["TGT", "MRK", "CVX", "LLY", "XOM", "NVAX", "ABBV"]}
BMV = {"FEMSA", "KOF", "AC", "ALPEK", "BBAJIO", "FIBRAMQ", "FIBRAPL", "FUNO", "GMEXICO", "NAFTRAC"}
CANDIDATAS = {"WMT", "COST", "PG", "DIS"}  # del portafolio idóneo; no estuvieron en la cronología

# Revisión de Gemini (respuesta del 2-dic-2026), resumida sin cambiar su sentido. Verificada aparte con SciPy.
GEMINI_TABLA = [
    ("A5:K5 y N5:W5", "El dato de dic-2026 es el cierre del 1-dic: un mes de 1 día mezclado con meses completos.",
     "Quitar dic-2026 del cálculo (10 rendimientos completos, feb a nov) o esperar al cierre del mes."),
    ("B5:K16", "Mezcla emisoras en MXN (FEMSA UBD, KOF UBL, AC) y en USD sin el efecto del tipo de cambio.",
     "Convertir todo a una sola moneda: precios en USD × USD/MXN de cada fecha."),
    ("B24:K24", "STDEVA es muestral (N−1) y no coincide con la matriz poblacional (N); además cuenta texto como 0.",
     "Usar DESVEST.M (muestral) o DESVEST.P (poblacional), igual que la matriz."),
    ("B28:K37", "Diagonal con VARP y el resto con valores fijos de Análisis de datos: correctos, pero no se actualizan.",
     "Hacerla dinámica y muestral: COVARIANZA.M en cada celda y VAR.S en la diagonal."),
    ("N22:W22", "Las proporciones (TGT 0.5081, NVAX 0.4919) dan Re(P) = 3 % pero no el mínimo riesgo: RI(P) = 9.0597 % "
     "contra 2.1064 % del óptimo.",
     "Volver a correr Solver: minimizar N28 cambiando N22:W22, con X22 = 1, N27 = 0.03 y N22:W22 ≥ 0 (opcional ≤ 0.25), "
     "método GRG Nonlinear."),
    ("N27:N29", "Solo evalúa un punto de la frontera y no usa la tasa libre de riesgo.",
     "Agregar Rf = 6.19 %/12 = 0.5158 % mensual y el Sharpe = (N27 − Rf)/N29 para optimizar también el máximo Sharpe."),
]
GEMINI_MIN_RIESGO = [0.4290, 0.0529, 0.2589, 0, 0, 0.0255, 0, 0.1173, 0.0984, 0.0179]  # Re 3 %, RI 2.1064 %
GEMINI_MAX_SHARPE = [0.3846, 0, 0.4278, 0, 0, 0.0635, 0.0449, 0, 0.0792, 0]          # Re 3.4945 %, RI 1.9473 %


# ───────────────────────────── datos ─────────────────────────────
def investing() -> tuple[pd.DataFrame, dict]:
    df = pd.read_csv(INV / "investing_cierres_2026.csv", parse_dates=["fecha"]).set_index("fecha").sort_index()
    meta = json.loads((INV / "investing_fuentes.json").read_text(encoding="utf-8"))
    return df, meta


def moneda(k: str) -> str:
    return "MXN" if k in BMV else ("MXN por USD" if k == "USDMXN" else "USD")


def en_mxn(df: pd.DataFrame) -> pd.DataFrame:
    """Precios en pesos: USD × USD/MXN del mismo día (el tipo de cambio de Investing también cotiza en días festivos)."""
    fx = df["USDMXN"].ffill()
    out = df.drop(columns=["USDMXN"]).copy()
    for k in out.columns:
        if moneda(k) == "USD":
            out[k] = out[k] * fx
    return out


def lynx_diario(claves: list[str], desde: str, hasta: str) -> pd.DataFrame:
    """Cierres que ya tenía Lynx Market: Tiingo (EE. UU., USD) y EODHD (BMV, MXN)."""
    con = sqlite3.connect(RAIZ / "data" / "terminal.db")
    cols = {}
    for k in claves:
        iid, prov, tipo = (("FONDO:ACTDUAL", "actinver_pdf", "nav") if k == "ACTDUAL" else
                           (f"BMV:{k}", "eodhd", "cierre") if k in BMV else (f"SIC:{k}", "tiingo", "cierre"))
        filas = con.execute("SELECT fecha, cierre FROM precios WHERE instrumento_id=? AND proveedor=? AND fecha BETWEEN ? AND ?"
                            " AND tipo_dato=?", (iid, prov, desde, hasta, tipo)).fetchall()
        cols[k] = pd.Series({pd.Timestamp(f): c for f, c in filas}, dtype=float)
    return pd.DataFrame(cols).sort_index()


def optimiza(mu, cov, objetivo: str, tope: float = 1.0, meta: float | None = None, rf: float = 0.0) -> np.ndarray:
    """Solo largos, suma 1, pesos ≤ tope. objetivo: «riesgo» (mínimo, con Re = meta) o «sharpe» (máximo)."""
    n = len(mu)
    restr = [{"type": "eq", "fun": lambda x: x.sum() - 1, "jac": lambda x: np.ones(n)}]
    if meta is not None:
        restr.append({"type": "eq", "fun": lambda x: x @ mu - meta, "jac": lambda x: mu})
    f = (lambda x: x @ cov @ x) if objetivo == "riesgo" else (lambda x: -(x @ mu - rf) / np.sqrt(x @ cov @ x))
    mejor = None
    for s in range(120):  # varios puntos de inicio: el Solver de Excel se atoró justo por arrancar de un solo punto
        x0 = np.random.default_rng(s).dirichlet(np.ones(n))
        r = minimize(f, x0, bounds=[(0, tope)] * n, constraints=restr, method="SLSQP", options={"ftol": 1e-15, "maxiter": 3000})
        # SLSQP a veces termina con «Positive directional derivative» en un óptimo válido: basta que cumpla las restricciones.
        factible = all(abs(c["fun"](r.x)) < 1e-8 for c in restr) and r.x.min() > -1e-9 and r.x.max() < tope + 1e-9
        if factible and (mejor is None or r.fun < mejor.fun):
            mejor = r
    x = np.where(mejor.x < 1e-7, 0, mejor.x)
    return x / x.sum()


# ───────────────────────────── estilo ─────────────────────────────
def celda(ws, ref, fmt=None, fuente=NORMAL, relleno=None, borde=CAJA, alin=None):
    c = ws[ref]
    c.font = fuente
    if fmt:
        c.number_format = fmt
    if relleno:
        c.fill = relleno
    if borde:
        c.border = borde
    if alin:
        c.alignment = alin
    return c


def rango(ws, ref, **kw):
    for fila in ws[ref]:
        for c in fila:
            celda(ws, c.coordinate, **kw)


def titulo(ws, ref):
    """Títulos de bloque de la plantilla: banda roja con texto blanco."""
    for fila in ws[ref]:
        for c in fila:
            c.fill, c.font, c.border = TITULO_ROJO, BLANCO_NEG, CAJA
            c.alignment = Alignment(horizontal="center", vertical="center")


def cabeceras(ws, ref):
    for fila in ws[ref]:
        for c in fila:
            c.font, c.fill, c.border = FUENTE_CAB, CABECERA, Border(bottom=Side(style="thin", color=MARCA), left=LINEA, right=LINEA)
            c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)


def estilo_plantilla(ws, titulo_hoja: str, subtitulo: str) -> None:
    """Diseño de Lynx Market sobre la hoja de la plantilla, sin mover ni cambiar ninguna celda con contenido."""
    _encabezado(ws, titulo_hoja, 24, subtitulo)
    ws.sheet_view.showGridLines = False
    titulo(ws, "M3:W3"), titulo(ws, "N20:W20"), titulo(ws, "A21:K21"), titulo(ws, "A26:K26"), titulo(ws, "M26:N26")
    titulo(ws, "O26:Q26")
    cabeceras(ws, "A4:K4"), cabeceras(ws, "M4:W4"), cabeceras(ws, "N21:W21"), cabeceras(ws, "B22:K22")
    cabeceras(ws, "B27:K27"), cabeceras(ws, "A28:A37"), cabeceras(ws, "M27:M29")
    rango(ws, "A5:A16", fmt="mmm-yyyy", fuente=NEG, alin=Alignment(horizontal="center"))
    rango(ws, "B5:K16", fmt=NUM)
    rango(ws, "M5:M15", fuente=NEG, alin=Alignment(horizontal="center"))
    rango(ws, "N5:W15", fmt=PCT)
    for c in ws["N22:W22"][0]:
        _entrada(c, PCT)
    _resultado(ws["X22"]), setattr(ws["X22"], "number_format", PCT)
    rango(ws, "A23:A24", fuente=NEG)
    rango(ws, "B23:K24", fmt=PCT)
    rango(ws, "B28:K37", fmt=COV)
    for ref, fmt in (("N27", PCT4), ("N28", COV), ("N29", PCT4)):
        _resultado(ws[ref]), setattr(ws[ref], "number_format", fmt)
    rango(ws, "O27:Q29", fuente=SUAVE)
    ws.column_dimensions["A"].width = 24
    for c in range(2, 25):
        ws.column_dimensions[L(c)].width = 12.5
    ws.column_dimensions["L"].width = 3
    ws.column_dimensions["M"].width = 18
    ws.row_dimensions[4].height = 30
    ws.freeze_panes = "B5"


def solver(ws, objetivo: str, tipo: int, pesos: str, restricciones: list[tuple[str, int, str]]) -> None:
    """Modelo de Solver guardado en la hoja (los nombres ocultos que Excel escribe). tipo 1 = máx., 2 = mín.
    rel: 1 ≤, 2 =, 3 ≥."""
    h = f"'{ws.title}'!"
    ab = lambda r: "$" + "$".join(__import__("re").findall(r"[A-Z]+|\d+", r.split(":")[0])) + (
        ":$" + "$".join(__import__("re").findall(r"[A-Z]+|\d+", r.split(":")[1])) if ":" in r else "")
    nombres = {"solver_adj": h + ab(pesos), "solver_opt": h + ab(objetivo), "solver_typ": str(tipo), "solver_val": "0",
               "solver_num": str(len(restricciones)), "solver_eng": "1", "solver_neg": "1", "solver_ver": "3",
               "solver_lin": "2", "solver_cvg": "0.0001", "solver_drv": "1", "solver_est": "1", "solver_itr": "2147483647",
               "solver_mip": "2147483647", "solver_msl": "1", "solver_nod": "2147483647", "solver_nwt": "1",
               "solver_pre": "0.000001", "solver_rbv": "1", "solver_rlx": "2", "solver_rsd": "0", "solver_scl": "1",
               "solver_sho": "2", "solver_ssz": "100", "solver_tim": "2147483647", "solver_tol": "0.01"}
    for k, (izq, rel, der) in enumerate(restricciones, start=1):
        der = h + ab(der) if der[0].isalpha() else der
        nombres |= {f"solver_lhs{k}": h + ab(izq), f"solver_rel{k}": str(rel), f"solver_rhs{k}": der}
    for n, v in nombres.items():
        ws.defined_names[n] = DefinedName(n, attr_text=v, hidden=True)


def nota(ws, ref: str, texto: str, autor: str = AUTOR_G) -> None:
    c = Comment(texto, autor)
    c.width, c.height = 360, 170
    ws[ref].comment = c


def hoja_tabla(wb, nombre: str, titulo_hoja: str, subtitulo: str, cab: list[str], filas: list[list], anchos: list[int],
               formatos: dict[int, str] | None = None):
    ws = wb.create_sheet(nombre)
    ws.sheet_view.showGridLines = False
    _encabezado(ws, titulo_hoja, len(cab), subtitulo)
    for j, t in enumerate(cab, start=1):
        ws.cell(4, j, t)
    cabeceras(ws, f"A4:{L(len(cab))}4")
    for i, f in enumerate(filas, start=5):
        for j, v in enumerate(f, start=1):
            c = ws.cell(i, j, None if (isinstance(v, float) and np.isnan(v)) else v)
            c.font, c.border = NORMAL, CAJA
            if formatos and j in formatos:
                c.number_format = formatos[j]
            if isinstance(v, str) and len(v) > 40:
                c.alignment = Alignment(wrap_text=True, vertical="top")
    for j, a in enumerate(anchos, start=1):
        ws.column_dimensions[L(j)].width = a
    ws.freeze_panes = "B5"
    return ws


# ───────────────────────────── libro 1 ─────────────────────────────
def libro_oficial() -> Path:
    wb = openpyxl.load_workbook(ORIGINAL)
    ws = wb.active
    estilo_plantilla(ws, "Portafolio de inversión · plantilla oficial",
                     "Plantilla oficial del equipo (1-dic-2026), sin cambios de contenido: solo el diseño de Lynx Market. "
                     "Cierres mensuales de Investing.com.")
    destino = CARPETA / "Plantilla_Oficial_Lynx_Market.xlsx"
    wb.calculation.fullCalcOnLoad = True  # Excel recalcula al abrir (openpyxl no guarda valores)
    wb.save(destino)
    return destino


# ───────────────────────────── libro 2 ─────────────────────────────
def libro_gemini(mu, cov_m, verificado: dict) -> Path:
    wb = openpyxl.load_workbook(ORIGINAL)
    ws = wb.active
    estilo_plantilla(ws, "Revisión de Gemini · plantilla oficial",
                     "Confirmación y corrección de la plantilla oficial hechas por Gemini (2-dic-2026). Cada celda corregida "
                     "o confirmada lleva un comentario. Verificado aparte por Lynx Market.")
    ws["O27"] = "Rendimiento del Portafolio"  # errata de la plantilla («Prtafolio»)
    # Confirmaciones
    nota(ws, "B5", "CONFIRMADO: los 12 cierres mensuales coinciden con Investing.com (cierre del último día de cada mes; "
                   "dic-2026 = cierre del 1-dic).")
    nota(ws, "N5", "CONFIRMADO: rendimientos (P_t − P_t−1)/P_t−1 correctos. Ojo: la fila 5 es diciembre con 1 día "
                   "(ver comentario en A5).")
    nota(ws, "B23", "CONFIRMADO: los promedios coinciden (p. ej. FEMSA UBD 0.0295, TGT 0.0464, NVAX 0.0131).")
    nota(ws, "A5", "PROPUESTA (no aplicada para no cambiar la estructura): diciembre es un mes de 1 día (cierre del 1-dic). "
                   "Conviene calcular con los 10 meses completos (feb a nov) o esperar al cierre de mes.")
    nota(ws, "B4", "PROPUESTA (no aplicada): FEMSA UBD, KOF UBL y AC están en MXN y el resto en USD. Conviene pasar todo a "
                   "una sola moneda: precio en USD × USD/MXN de la misma fecha. La versión definitiva ya lo hace.")
    # Correcciones aplicadas: estadísticos muestrales y covarianza dinámica
    col = [L(c) for c in range(14, 24)]  # N..W
    for j, c in enumerate(col):
        ws.cell(24, 2 + j, f"=_xlfn.STDEV.S({c}5:{c}15)")
        for i, c2 in enumerate(col):
            ws.cell(28 + i, 2 + j, f"=_xlfn.VAR.S({c}$5:{c}$15)" if i == j else f"=_xlfn.COVARIANCE.S({c2}$5:{c2}$15,{c}$5:{c}$15)")
            ws.cell(28 + i, 2 + j).number_format = COV
    nota(ws, "B24", "CORREGIDO: STDEVA → DESVEST.M (STDEV.S). Mismo criterio muestral (N−1) que la matriz y no cuenta texto "
                    "como 0. Riesgo muestral: FEMSA 0.0510 … NVAX 0.2039.")
    nota(ws, "B28", "CORREGIDO: la matriz ahora es dinámica y muestral: COVARIANZA.M fuera de la diagonal y VAR.S en la "
                    "diagonal. Los valores fijos anteriores eran correctos pero poblacionales (N = 11) y no se actualizaban.")
    # Pesos corregidos (mínimo riesgo con Re = 3 %) y Solver precargado
    for j, w in enumerate(verificado["w"]):  # pesos exactos (suman 1); la tabla de Gemini los redondea a 4 decimales
        ws.cell(22, 14 + j, float(w))
    nota(ws, "N22", "CORREGIDO: las proporciones anteriores (TGT 0.5081, NVAX 0.4919) daban Re(P) = 3 % pero RI(P) = 9.0597 %. "
                    "El mínimo riesgo para Re(P) = 3 % es: FEMSA 0.4290, KOF 0.0529, TGT 0.2589, CVX 0.0255, XOM 0.1173, "
                    "NVAX 0.0984, ABBV 0.0179 → RI(P) = 2.1064 % (poblacional) o 2.2092 % (muestral). Esos pesos "
                    "redondeados suman 0.9999; aquí van sin redondear (suman 1). Solver ya está cargado: Datos › Solver › Resolver.")
    nota(ws, "N27", f"Con los pesos corregidos Re(P) = {verificado['re']:.4%}. Verificado por Lynx Market con SciPy.", AUTOR_L)
    # Tasa libre de riesgo y Sharpe
    ws["M30"], ws["N30"], ws["O30"] = "Rf (mensual)", f"={RF_ANUAL}/12", "CETES 28 de 6.19 % anual / 12"
    ws["M31"], ws["N31"], ws["O31"] = "Sharpe (P)", "=(N27-N30)/N29", "Rendimiento extra por unidad de riesgo"
    cabeceras(ws, "M30:M31")
    _resultado(ws["N30"]), _resultado(ws["N31"])
    ws["N30"].number_format, ws["N31"].number_format = PCT4, "0.0000"
    rango(ws, "O30:Q31", fuente=SUAVE)
    nota(ws, "N30", "AGREGADO: tasa libre de riesgo (CETES 28) para calcular el Sharpe y el portafolio tangente.")
    ws["M24"], ws["M25"] = "Máx. Sharpe", "(Gemini)"
    for j, w in enumerate(GEMINI_MAX_SHARPE):
        c = ws.cell(24, 14 + j, w)
        c.number_format, c.font, c.border = PCT, NORMAL, CAJA
    cabeceras(ws, "M24:M24")
    nota(ws, "N24", "AGREGADO: portafolio de máximo Sharpe con Rf = 0.5158 % mensual: FEMSA 0.3846, TGT 0.4278, CVX 0.0635, "
                    "LLY 0.0449, NVAX 0.0792 → Re(P) = 3.4945 %, RI(P) = 1.9473 %, Sharpe mensual 1.5297. Para usarlo, "
                    "cópielo a N22:W22.")
    solver(ws, "N28", 2, "N22:W22", [("X22", 2, "1"), ("N27", 2, "0.03")])
    # Hoja con la tabla de Gemini
    filas = [list(r) for r in GEMINI_TABLA]
    filas += [["", "", ""], ["Verificación de Lynx Market", f"Pesos de Gemini: Re(P) = {verificado['re']:.4%}, RI(P) = "
              f"{verificado['ri_p']:.4%} (poblacional) y {verificado['ri_m']:.4%} (muestral). Coinciden con un optimizador "
              "independiente (SciPy, 120 puntos de inicio).", "Sin diferencias."],
              ["Fuente", f"Gemini, chat «Auditoría de Portafolio Markowitz» del 2-dic-2026: {CHAT_GEMINI}",
               "Gemini es una IA y puede cometer errores: cada número se verificó."]]
    hoja_tabla(wb, "Revisión de Gemini", "Tabla de revisión de Gemini",
               "Celda o rango | Hallazgo | Corrección. Respuesta de Gemini resumida sin cambiar su sentido.",
               ["Celda o rango", "Hallazgo", "Corrección propuesta"], filas, [20, 70, 70])
    wb.move_sheet("Revisión de Gemini", offset=-1)
    wb.active = 1
    destino = CARPETA / "Revision_Gemini_Plantilla_Oficial.xlsx"
    wb.calculation.fullCalcOnLoad = True  # Excel recalcula al abrir (openpyxl no guarda valores)
    wb.save(destino)
    return destino


# ───────────────────────────── libro 3 ─────────────────────────────
def libro_definitivo(df: pd.DataFrame, meta: dict) -> tuple[Path, dict]:
    mxn = en_mxn(df)
    fin_mes = df.resample("ME").last()
    fin_mes = fin_mes[fin_mes.index >= "2026-01-31"]
    fin_mes.index = [d.replace(day=1) for d in fin_mes.index]  # misma etiqueta que la plantilla (día 1 del mes)
    fin_mes = fin_mes.sort_index(ascending=False)               # dic arriba, como la plantilla

    wb = openpyxl.Workbook()
    # Hoja «Mensual 2026»: cierres de fin de mes en moneda local + USD/MXN
    cl = list(df.columns)
    wm = wb.active
    wm.title = "Mensual 2026"
    wm.sheet_view.showGridLines = False
    _encabezado(wm, "Cierres mensuales 2026 (Investing.com)", len(cl) + 1,
                "Último cierre de cada mes en la moneda de su mercado; dic-2026 = cierre del 1-dic (mes parcial).")
    wm.cell(4, 1, "Fecha")
    for j, k in enumerate(cl, start=2):
        wm.cell(4, j, f"{k}\n{moneda(k)}")
    cabeceras(wm, f"A4:{L(len(cl) + 1)}4")
    wm.row_dimensions[4].height = 32
    for i, (f, fila) in enumerate(fin_mes.iterrows(), start=5):
        wm.cell(i, 1, f).number_format = "mmm-yyyy"
        for j, k in enumerate(cl, start=2):
            c = wm.cell(i, j, None if pd.isna(fila[k]) else float(fila[k]))
            c.number_format, c.border, c.font = ("0.0000" if k == "USDMXN" else NUM), CAJA, NORMAL
            if i == 5:
                c.fill = PARCIAL
    wm.freeze_panes = "B5"
    for j in range(1, len(cl) + 2):
        wm.column_dimensions[L(j)].width = 11.5
    col_mensual = {k: L(j) for j, k in enumerate(cl, start=2)}

    # Hoja «Portafolio»: estructura oficial, en pesos, con fórmulas
    ws = wb.create_sheet("Portafolio", 0)
    plant = openpyxl.load_workbook(ORIGINAL).active
    for fila in plant.iter_rows():
        for c in fila:
            if c.value is not None:
                ws[c.coordinate] = c.value
    for m in plant.merged_cells.ranges:
        ws.merge_cells(str(m))
    fx = col_mensual["USDMXN"]
    for i in range(12):
        r = 5 + i
        ws.cell(r, 1, f"='Mensual 2026'!A{r}")
        for j, nom in enumerate(PLANTILLA):
            k = CLAVE[nom]
            ref = f"'Mensual 2026'!{col_mensual[k]}{r}"
            ws.cell(r, 2 + j, f"={ref}" if moneda(k) == "MXN" else f"={ref}*'Mensual 2026'!{fx}{r}")
    ws["A4"] = "Fecha (precios en MXN)"
    col = [L(c) for c in range(14, 24)]
    for j, c in enumerate(col):  # estadísticos con los 10 meses completos (filas 6 a 15): sin el diciembre parcial
        ws.cell(23, 2 + j, f"=AVERAGE({c}6:{c}15)")
        ws.cell(24, 2 + j, f"=_xlfn.STDEV.S({c}6:{c}15)")
        for i, c2 in enumerate(col):
            ws.cell(28 + i, 2 + j, f"=_xlfn.VAR.S({c}$6:{c}$15)" if i == j else f"=_xlfn.COVARIANCE.S({c2}$6:{c2}$15,{c}$6:{c}$15)")
    ws["N27"] = ArrayFormula("N27", "=MMULT(N22:W22,TRANSPOSE(B23:K23))")
    ws["N28"] = ArrayFormula("N28", "=MMULT(N22:W22,MMULT(B28:K37,TRANSPOSE(N22:W22)))")
    ws["N29"] = "=SQRT(N28)"
    ws["X22"] = "=SUM(N22:W22)"
    ws["M30"], ws["N30"], ws["O30"] = "Rf (mensual)", f"={RF_ANUAL}/12", "CETES 28 de 6.19 % anual / 12"
    ws["M31"], ws["N31"], ws["O31"] = "Sharpe (P)", "=(N27-N30)/N29", "Rendimiento extra por unidad de riesgo"
    ws["M32"], ws["N32"], ws["O32"] = "Tope por emisora", 0.25, "Límite de cada proporción (editable)"

    # Optimización con los mismos datos (en pesos, muestral, 10 meses completos)
    P = np.array([[fin_mes[CLAVE[n]].iloc[i] * (1 if moneda(CLAVE[n]) == "MXN" else fin_mes["USDMXN"].iloc[i])
                   for n in PLANTILLA] for i in range(12)])
    R = (P[:-1] - P[1:]) / P[1:]
    Rc = R[1:]  # sin diciembre parcial
    mu, cov = Rc.mean(0), np.cov(Rc.T, ddof=1)
    rf = RF_ANUAL / 12
    w_sh = optimiza(mu, cov, "sharpe", tope=0.25, rf=rf)
    w_mr = optimiza(mu, cov, "riesgo")  # en pesos el mínimo riesgo global ya rinde más de 3 %: la meta de 3 % sería ineficiente
    w_sh_libre = optimiza(mu, cov, "sharpe", rf=rf)
    for j, w in enumerate(w_sh):
        ws.cell(22, 14 + j, float(w))
    m = lambda w: (float(w @ mu), float(np.sqrt(w @ cov @ w)), float((w @ mu - rf) / np.sqrt(w @ cov @ w)))
    res = {"max_sharpe_25": (w_sh, *m(w_sh)), "min_riesgo": (w_mr, *m(w_mr)), "max_sharpe_libre": (w_sh_libre, *m(w_sh_libre))}

    estilo_plantilla(ws, "Portafolio definitivo",
                     "Estructura de la plantilla oficial, en pesos (USD × USD/MXN), estadísticos muestrales con los 10 meses "
                     "completos, covarianza con fórmulas y Solver precargado (máximo Sharpe con tope por emisora).")
    if ws["O27"].value == "Rendimiento del Prtafolio":
        ws["O27"] = "Rendimiento del Portafolio"  # errata de la plantilla
    rango(ws, "A5:K5", relleno=PARCIAL)
    rango(ws, "N5:W5", fmt=PCT, relleno=PARCIAL)
    cabeceras(ws, "M30:M32")
    for ref, fmt in (("N30", PCT4), ("N31", "0.0000")):
        _resultado(ws[ref]), setattr(ws[ref], "number_format", fmt)
    _entrada(ws["N32"], PCT)
    rango(ws, "O30:Q32", fuente=SUAVE)
    solver(ws, "N31", 1, "N22:W22", [("X22", 2, "1"), ("N22:W22", 1, "N32")])
    nota(ws, "A5", "Diciembre es parcial (cierre del 1-dic): se muestra pero no entra en promedios, riesgo ni covarianza "
                   "(rangos de la fila 6 a la 15, como propuso Gemini).", AUTOR_L)
    nota(ws, "B5", "Precios en pesos: emisoras de EE. UU. × USD/MXN del mismo cierre (hoja «Mensual 2026»). Así el riesgo "
                   "incluye el tipo de cambio, como lo vive un inversionista en México.", AUTOR_L)
    nota(ws, "N22", "Proporciones del máximo Sharpe con tope de 25 % por emisora (N32). Para otro objetivo: Datos › Solver. "
                    "Mínimo riesgo con Re = 3 %: cambie el objetivo a N28 (mín.) y agregue N27 = 0.03.", AUTOR_L)
    # Bloque de comparación de portafolios
    fila = 40
    ws.cell(fila, 1, "Comparación de portafolios (mismos datos: pesos mexicanos, 10 meses completos, muestral)").font = SECCION
    cab = ["Portafolio"] + PLANTILLA + ["Re(P)", "RI(P)", "Sharpe"]
    for j, t in enumerate(cab, start=1):
        ws.cell(fila + 1, j, t)
    cabeceras(ws, f"A{fila + 1}:{L(len(cab))}{fila + 1}")
    ws.column_dimensions["L"].width = 11  # Re(P) cae en la columna separadora: con 3 de ancho salía «###»
    orig = np.array([0, 0, 0.5080517765181313, 0, 0, 0, 0, 0, 0.49194822348186873, 0])
    filas = [("Plantilla oficial (Solver original)", orig, *m(orig)),
             ("Mínimo riesgo", *res["min_riesgo"]),
             ("Máximo Sharpe sin tope", *res["max_sharpe_libre"]),
             ("Máximo Sharpe, tope 25 % (definitivo)", *res["max_sharpe_25"]),
             ("1/N (partes iguales)", np.full(10, 0.1), *m(np.full(10, 0.1)))]
    for i, (nombre, w, re, ri, sh) in enumerate(filas, start=fila + 2):
        ws.cell(i, 1, nombre).font = NEG
        for j, v in enumerate(list(w) + [re, ri], start=2):
            c = ws.cell(i, j, float(v))
            c.number_format, c.border, c.font = PCT, CAJA, NORMAL
        c = ws.cell(i, 2 + len(w) + 2, sh)
        c.number_format, c.border = "0.00", CAJA
        if "definitivo" in nombre:
            for j in range(1, len(cab) + 1):
                _resultado(ws.cell(i, j))
            for j in range(2, 2 + len(w) + 2):
                ws.cell(i, j).number_format = PCT
            ws.cell(i, len(cab)).number_format = "0.00"
    ws.column_dimensions["A"].width = 34

    # Hojas de datos diarios del Reto y comparación de fuentes
    reto = df[(df.index >= "2026-09-30") & (df.index <= "2026-12-01")]
    claves = [k for k in df.columns if k != "USDMXN"]
    lx = lynx_diario(claves + ["ACTDUAL"], "2026-09-30", "2026-12-01")  # ACTDUAL no cotiza en Investing
    fechas = sorted(set(reto.index) | set(lx.index))
    filas_inv = [[f.date()] + [None if pd.isna(reto[k].get(f)) else float(reto[k].get(f)) for k in df.columns]
                 for f in fechas if f in reto.index]
    w_inv = hoja_tabla(wb, "Investing diario (Reto)", "Cierres diarios del Reto al día presente (Investing.com)",
                       "Del 30-sep-2026 (víspera del Reto) al 1-dic-2026. Moneda de cada mercado; USD/MXN en la última columna.",
                       ["Fecha"] + [f"{k}\n{moneda(k)}" for k in df.columns], filas_inv, [11] + [10] * len(df.columns),
                       {1: "dd/mm/yyyy"} | {j: NUM for j in range(2, len(df.columns) + 2)})
    w_inv.row_dimensions[4].height = 32
    cl_lx = claves + ["ACTDUAL"]
    filas_lx = [[f.date()] + [None if pd.isna(lx[k].get(f)) else float(lx[k].get(f)) for k in cl_lx] for f in lx.index]
    w_lx = hoja_tabla(wb, "Lynx Market diario (Reto)", "Cierres diarios que ya tenía Lynx Market",
                      "Tiingo para EE. UU. (USD), EODHD para la BMV (MXN) y precio del fondo ACTDUAL B de los estados de "
                      "cuenta de Actinver (MXN), guardados por la terminal; llegan hasta el 27-nov.",
                      ["Fecha"] + [f"{k}\n{'MXN' if k == 'ACTDUAL' else moneda(k)}" for k in cl_lx], filas_lx,
                      [11] + [10] * len(cl_lx),
                      {1: "dd/mm/yyyy"} | {j: NUM for j in range(2, len(cl_lx) + 1)} | {len(cl_lx) + 1: "0.000000"})
    w_lx.row_dimensions[4].height = 32

    comp = []
    for k in claves:
        a, b = reto[k].dropna(), lx[k].dropna()
        comunes = a.index.intersection(b.index)
        dif = ((a[comunes] - b[comunes]) / b[comunes]).abs() if len(comunes) else pd.Series(dtype=float)
        ini, fin = a.iloc[0], a.iloc[-1]
        en_pesos = mxn[k][(mxn.index >= "2026-09-30") & (mxn.index <= "2026-12-01")].dropna()
        vol = np.log(en_pesos).diff().std() * np.sqrt(252)
        grupo = "Candidata" if k in CANDIDATAS else ("Referencia" if k == "NAFTRAC" else "Cronología del Reto")
        comp.append([k, grupo, moneda(k), meta[k][2].split(" Currency")[0] if k in meta else "", float(ini), float(fin),
                     float(fin / ini - 1), float(en_pesos.iloc[-1] / en_pesos.iloc[0] - 1), float(vol), len(comunes),
                     float(dif.max()) if len(dif) else None, float(dif.mean()) if len(dif) else None,
                     "https://www.investing.com" + meta[k][0] if k in meta else ""])
    hoja_tabla(wb, "Comparación de fuentes", "Investing.com frente a los datos de Lynx Market",
               "Rendimiento del Reto = cierre del 1-dic contra el 30-sep. Diferencia = |Investing − Lynx| / Lynx en los días "
               "que ambas fuentes tienen. Volatilidad anualizada en pesos.",
               ["Emisora", "Grupo", "Moneda", "Mercado", "Cierre 30-sep", "Cierre 1-dic", "Rend. Reto (moneda local)",
                "Rend. Reto en MXN", "Volatilidad anual (MXN)", "Días comparados", "Dif. máx.", "Dif. promedio", "Fuente"],
               comp, [10, 18, 10, 10, 12, 12, 13, 13, 13, 11, 10, 10, 58],
               {5: NUM, 6: NUM, 7: PCT, 8: PCT, 9: PCT, 11: "0.000%", 12: "0.000%"})

    # Ponderación de todas las emisoras: datos diarios 2026 en pesos
    acc = [k for k in claves if k != "NAFTRAC"]
    # Quitar primero los días con algún mercado cerrado: así el rendimiento tras un festivo no se pierde.
    rd = np.log(mxn[acc][mxn.index >= "2025-12-31"].dropna()).diff().dropna()
    mu_a, cov_a = rd.mean().values * 252, rd.cov().values * 252
    w_all = optimiza(mu_a, cov_a, "sharpe", tope=0.10, rf=RF_ANUAL)
    sharpe_ind = (mu_a - RF_ANUAL) / np.sqrt(np.diag(cov_a))
    ret_reto = {r[0]: r[7] for r in comp}
    pond = sorted([[k, "Candidata" if k in CANDIDATAS else "Cronología del Reto", float(mu_a[i]), float(np.sqrt(cov_a[i, i])),
                    float(sharpe_ind[i]), ret_reto[k], float(w_all[i])] for i, k in enumerate(acc)],
                  key=lambda r: -r[6] * 100 - r[4] / 1000)
    e_p, s_p = float(w_all @ mu_a), float(np.sqrt(w_all @ cov_a @ w_all))
    n1 = np.full(len(acc), 1 / len(acc))
    pond += [["", "", None, None, None, None, None],
             ["Portafolio ponderado (tope 10 %)", "", e_p, s_p, (e_p - RF_ANUAL) / s_p, None, float(w_all.sum())],
             ["1/N (partes iguales)", "", float(n1 @ mu_a), float(np.sqrt(n1 @ cov_a @ n1)),
              float((n1 @ mu_a - RF_ANUAL) / np.sqrt(n1 @ cov_a @ n1)), None, 1.0]]
    wp = hoja_tabla(wb, "Ponderación", "Ponderación de todas las emisoras consideradas",
                    "Rendimientos diarios de 2026 en pesos (Investing.com, 31-dic-2025 al 1-dic-2026), anualizados. Máximo Sharpe "
                    "con CETES 28 y tope de 10 % por emisora. Datos históricos: no es pronóstico ni recomendación.",
                    ["Emisora", "Grupo", "E(r) anual", "σ anual", "Sharpe", "Rend. en el Reto (MXN)", "Peso sugerido"],
                    pond, [34, 20, 12, 12, 10, 14, 13], {3: PCT, 4: PCT, 5: "0.00", 6: PCT, 7: PCT})
    for j in range(1, 8):
        _resultado(wp.cell(4 + len(pond) - 1, j))
    for j, fmt in zip(range(3, 8), [PCT, PCT, "0.00", PCT, PCT]):
        wp.cell(4 + len(pond) - 1, j).number_format = fmt
    res["universo"] = {"pesos": dict(zip(acc, w_all)), "e": e_p, "s": s_p, "n": len(acc), "dias": len(rd)}

    # Guía
    wg = wb.create_sheet("Guía", 0)
    wg.sheet_view.showGridLines = False
    _encabezado(wg, "Portafolio definitivo · guía", 2, f"Generado el {HOY:%d/%m/%Y}. Datos históricos: no es pronóstico ni "
                                                       "recomendación de inversión.")
    pasos = [
        ("Qué es", ["Versión definitiva del portafolio sobre la plantilla oficial del equipo (1-dic-2026): misma estructura "
                    "(Matriz de rendimiento, Proporciones, Rendimiento y riesgo, Matriz de varianza y covarianza, Portafolio).",
                    "Incorpora la revisión de Gemini (libro «Revision_Gemini_Plantilla_Oficial.xlsx»): pesos en pesos mexicanos, "
                    "estadísticos muestrales, diciembre parcial fuera del cálculo, covarianza con fórmulas, tasa libre de "
                    "riesgo y Sharpe."]),
        ("Fuentes", ["Investing.com: cierres diarios del 31-dic-2025 al 1-dic-2026 de 33 emisoras (las 29 acciones, FIBRAs y "
                     "ETF de la cronología del Reto, más WMT, COST, PG y DIS como candidatas), el NAFTRAC y el USD/MXN. "
                     "Se leyeron de las tablas públicas «Historical Data» de cada emisora; la URL está en «Comparación de fuentes».",
                     "Lynx Market: cierres que la terminal ya tenía (Tiingo para EE. UU. y EODHD para la BMV), hasta el 27-nov.",
                     "El fondo ACTDUAL B no cotiza en Investing.com: su precio diario viene de los estados de cuenta de Actinver "
                     "(hoja Lynx Market diario) y no entra en la comparación de fuentes."]),
        ("Hojas", ["Portafolio: la plantilla oficial con los cálculos definitivos. Celdas con borde rojo punteado: entradas "
                   "(proporciones y tope). Gris con doble línea: resultados (Re, Var, RI, Sharpe).",
                   "Mensual 2026: cierres de fin de mes (moneda local) que alimentan la hoja Portafolio.",
                   "Investing diario (Reto) y Lynx Market diario (Reto): los cierres de cada fuente durante el Reto.",
                   "Comparación de fuentes: rendimiento del Reto por emisora y diferencias entre Investing.com y Lynx Market.",
                   "Ponderación: E(r), riesgo y Sharpe de todas las emisoras y el portafolio de máximo Sharpe con tope de 10 %."]),
        ("Cómo recalcular", ["Datos › Solver › Resolver: ya está cargado (maximizar N31 cambiando N22:W22, con X22 = 1 y "
                             "N22:W22 ≤ N32). Si no aparece Solver: Archivo › Opciones › Complementos › Solver.",
                             "Para el mínimo riesgo con un rendimiento meta: objetivo N28 (Mín.) y restricción N27 = meta."]),
    ]
    fila = 4
    wg.column_dimensions["A"].width, wg.column_dimensions["B"].width = 6, 120
    for enc, lista in pasos:
        wg.cell(fila, 1, enc).font = SECCION
        fila += 1
        for k, t in enumerate(lista, start=1):
            wg.cell(fila, 1, k).font = Font(name=FUENTE, bold=True, color=MARCA)
            c = wg.cell(fila, 2, t)
            c.alignment, c.font = Alignment(wrap_text=True, vertical="top"), NORMAL
            wg.row_dimensions[fila].height = 15 * max(1, -(-len(t) // 115))
            fila += 1
        fila += 1
    wb.active = 1
    destino = CARPETA / "Portafolio_Definitivo_Lynx_Market.xlsx"
    wb.calculation.fullCalcOnLoad = True  # Excel recalcula al abrir (openpyxl no guarda valores)
    wb.save(destino)
    return destino, res


def main() -> None:
    df, meta = investing()
    plant = openpyxl.load_workbook(ORIGINAL).active
    P = np.array([[plant.cell(r, c).value for c in range(2, 12)] for r in range(5, 17)], float)
    R = (P[:-1] - P[1:]) / P[1:]
    mu, cp, cm = R.mean(0), np.cov(R.T, ddof=0), np.cov(R.T, ddof=1)
    g = optimiza(mu, cp, "riesgo", meta=0.03)  # mismo problema que resolvió Gemini, sin redondeo
    assert np.allclose(g, GEMINI_MIN_RIESGO, atol=6e-4) and abs(g.sum() - 1) < 1e-12, g
    ver = {"w": g, "re": float(g @ mu), "ri_p": float(np.sqrt(g @ cp @ g)), "ri_m": float(np.sqrt(g @ cm @ g))}
    # La plantilla sigue siendo la de Investing: si un cierre cambia, avisar antes de construir nada.
    me = df.resample("ME").last()
    for i in range(12):
        f = plant.cell(5 + i, 1).value
        fila = me[(me.index.year == f.year) & (me.index.month == f.month)].iloc[0]
        for j, n in enumerate(PLANTILLA):
            assert abs(fila[CLAVE[n]] - P[i, j]) < 1e-9, f"{n} {f:%Y-%m}: plantilla {P[i, j]} vs Investing {fila[CLAVE[n]]}"
    rutas = [libro_oficial(), libro_gemini(mu, cm, ver)]
    ruta, res = libro_definitivo(df, meta)
    rutas.append(ruta)
    for r in rutas:
        print(r)
    print("Gemini verificado:", {k: round(v, 6) for k, v in ver.items() if k != "w"})
    for k, v in res.items():
        if k != "universo":
            print(k, "Re", round(v[1], 5), "RI", round(v[2], 5), "Sharpe", round(v[3], 3),
                  {n: round(float(w), 4) for n, w in zip(PLANTILLA, v[0]) if w > 1e-4})
    u = res["universo"]
    # Resumen para el informe y el guion (data/ es privado, fuera del repositorio).
    w0 = np.array([plant.cell(22, c).value or 0 for c in range(14, 24)], float)
    resumen = {"plantilla": {"pesos": dict(zip(PLANTILLA, w0.round(4).tolist())), "re": float(w0 @ mu), "ri": float(np.sqrt(w0 @ cp @ w0))},
               "gemini": {"pesos": dict(zip(PLANTILLA, g.round(4).tolist())), "re": ver["re"], "ri_p": ver["ri_p"], "ri_m": ver["ri_m"],
                          "max_sharpe": GEMINI_MAX_SHARPE, "chat": CHAT_GEMINI},
               "definitivo": {k: {"pesos": {n: round(float(w), 4) for n, w in zip(PLANTILLA, v[0]) if w > 1e-4},
                                  "re": float(v[1]), "ri": float(v[2]), "sharpe": float(v[3])} for k, v in res.items() if k != "universo"},
               "universo": {"n": u["n"], "dias": u["dias"], "e": float(u["e"]), "s": float(u["s"]),
                            "pesos": {k: round(float(w), 4) for k, w in u["pesos"].items() if w > 1e-3}},
               "rf_anual": RF_ANUAL, "investing_series": len(df.columns), "desde": str(df.index[0].date()), "hasta": str(df.index[-1].date())}
    destino = RAIZ / "data" / "medios" / "propuesta" / "plantilla_oficial.json"
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(resumen, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    print("universo", u["n"], "emisoras,", u["dias"], "días; E", round(u["e"], 4), "σ", round(u["s"], 4),
          {k: round(float(w), 3) for k, w in u["pesos"].items() if w > 1e-3})


if __name__ == "__main__":
    main()
