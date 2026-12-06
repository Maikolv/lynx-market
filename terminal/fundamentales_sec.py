"""Fundamentales estructurados de la SEC (XBRL `companyfacts`, API oficial gratuita) para la Ficha.

Solo emisoras de EE. UU. que presentan 10-K (los extranjeros con 20-F usan otra taxonomía y quedan SIN DATO). Se
guardan las cifras anuales tal como las reporta la emisora, con su fecha de cierre, formulario y fecha de
presentación; las razones (márgenes, ROE, apalancamiento y P/U) se calculan al leer y siempre declaran de qué año
salen. Exige SEC_USER_AGENT (nombre y correo) en .env; nunca se imprime.

    uv run python -m terminal.fundamentales_sec MU NVDA AMD XOM     # descarga (1 consulta por emisora)
"""
from __future__ import annotations

import os
import sqlite3
import sys
import time
from datetime import UTC, datetime

import httpx

TICKERS = "https://www.sec.gov/files/company_tickers.json"
HECHOS = "https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json"
# Concepto propio → conceptos US-GAAP aceptados en orden de preferencia (las emisoras usan nombres distintos).
CONCEPTOS = {
    "ingresos": ["RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues", "SalesRevenueNet",
                 "RevenueFromContractWithCustomerIncludingAssessedTax"],
    "utilidad_bruta": ["GrossProfit"],
    "utilidad_operativa": ["OperatingIncomeLoss"],
    "utilidad_neta": ["NetIncomeLoss", "ProfitLoss"],
    "activos": ["Assets"],
    "pasivos": ["Liabilities"],
    "capital": ["StockholdersEquity", "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"],
    "flujo_operativo": ["NetCashProvidedByUsedInOperatingActivities"],
    "bpa_diluido": ["EarningsPerShareDiluted"],
}
FLUJO = {"ingresos", "utilidad_bruta", "utilidad_operativa", "utilidad_neta", "flujo_operativo", "bpa_diluido"}
ESQUEMA = """CREATE TABLE IF NOT EXISTS fundamentales_sec (
    simbolo TEXT NOT NULL, concepto TEXT NOT NULL, fin TEXT NOT NULL, anio_fiscal INTEGER, valor REAL NOT NULL,
    unidad TEXT, formulario TEXT, presentado TEXT, etiqueta_gaap TEXT, obtenido_en TEXT NOT NULL,
    PRIMARY KEY (simbolo, concepto, fin))"""


def _anuales(hechos: dict, concepto: str) -> list[dict]:
    """Valores anuales (10-K) de un concepto: duración ≈ 1 año para resultados y flujo; saldo al cierre para balance."""
    gaap = (hechos.get("facts") or {}).get("us-gaap") or {}
    union: dict[str, dict] = {}  # por fecha de cierre; gana la etiqueta preferida si dos la reportan
    for etiqueta in CONCEPTOS[concepto]:
        unidades = (gaap.get(etiqueta) or {}).get("units") or {}
        for unidad, filas in unidades.items():
            if concepto == "bpa_diluido" and unidad != "USD/shares":
                continue
            if concepto != "bpa_diluido" and unidad != "USD":
                continue
            out = {}
            for f in filas:
                if not str(f.get("form", "")).startswith("10-K") or f.get("fp") != "FY":
                    continue
                if concepto in FLUJO:
                    if not f.get("start"):
                        continue
                    dias = (datetime.fromisoformat(f["end"]) - datetime.fromisoformat(f["start"])).days
                    if not 350 <= dias <= 380:
                        continue
                previo = out.get(f["end"])
                if previo is None or str(f.get("filed", "")) > str(previo.get("filed", "")):
                    out[f["end"]] = f  # la presentación más reciente corrige a la anterior
            for k, v in out.items():
                union.setdefault(k, {"fin": k, "valor": float(v["val"]), "unidad": unidad, "formulario": v.get("form"),
                                     "presentado": v.get("filed"), "anio_fiscal": v.get("fy"), "etiqueta_gaap": etiqueta})
    return [union[k] for k in sorted(union)]


def extraer(hechos: dict) -> dict[str, list[dict]]:
    return {c: _anuales(hechos, c) for c in CONCEPTOS}


def guardar(con: sqlite3.Connection, simbolo: str, datos: dict[str, list[dict]], ahora: datetime | None = None) -> int:
    con.execute(ESQUEMA)
    ahora = (ahora or datetime.now(UTC)).isoformat(timespec="seconds")
    n = 0
    for concepto, filas in datos.items():
        for f in filas[-6:]:  # últimos seis ejercicios
            con.execute("INSERT OR REPLACE INTO fundamentales_sec VALUES (?,?,?,?,?,?,?,?,?,?)",
                        (simbolo.upper(), concepto, f["fin"], f["anio_fiscal"], f["valor"], f["unidad"], f["formulario"],
                         f["presentado"], f["etiqueta_gaap"], ahora))
            n += 1
    con.commit()
    return n


def resumen(con: sqlite3.Connection, simbolo: str, precio_usd: float | None = None, anios: int = 3) -> dict:
    """Últimos ejercicios con márgenes y razones. Sin filas: SIN DATO con el motivo."""
    simbolo = (simbolo or "").split(":")[-1].upper()
    try:
        filas = con.execute("SELECT * FROM fundamentales_sec WHERE simbolo=? ORDER BY fin", (simbolo,)).fetchall()
    except sqlite3.OperationalError:
        filas = []
    if not filas:
        return {"disponible": False, "simbolo": simbolo,
                "motivo": "Sin fundamentales de la SEC guardados (solo emisoras de EE. UU. con 10-K). "
                          "Se descargan con «uv run python -m terminal.fundamentales_sec " + simbolo + "»."}
    por_fin: dict[str, dict] = {}
    for f in filas:
        por_fin.setdefault(f["fin"], {"fin": f["fin"], "anio_fiscal": f["anio_fiscal"]})[f["concepto"]] = f["valor"]
    div = lambda a, b: (a / b) if a is not None and b not in (None, 0) else None  # noqa: E731
    ejercicios = []
    for fin in sorted(por_fin)[-anios:][::-1]:
        e = por_fin[fin]
        e.update(margen_bruto=div(e.get("utilidad_bruta"), e.get("ingresos")),
                 margen_operativo=div(e.get("utilidad_operativa"), e.get("ingresos")),
                 margen_neto=div(e.get("utilidad_neta"), e.get("ingresos")),
                 roe=div(e.get("utilidad_neta"), e.get("capital")),
                 pasivo_capital=div(e.get("pasivos"), e.get("capital")))
        ejercicios.append(e)
    ultimo = ejercicios[0]
    bpa = ultimo.get("bpa_diluido")
    pu = div(precio_usd, bpa) if bpa and bpa > 0 else None
    previo = ejercicios[1] if len(ejercicios) > 1 else {}
    return {"disponible": True, "simbolo": simbolo, "ejercicios": ejercicios,
            "crecimiento_ingresos": (div(ultimo.get("ingresos"), previo.get("ingresos")) - 1)
            if div(ultimo.get("ingresos"), previo.get("ingresos")) is not None else None,
            "pu": pu, "precio_usd": precio_usd,
            "obtenido_en": max(f["obtenido_en"] for f in filas),
            "nota": f"SEC XBRL (10-K, cifras anuales en USD tal como se reportaron). P/U = precio de la terminal entre el "
                    f"BPA diluido del ejercicio cerrado el {ultimo['fin']}; no es una estimación ni una recomendación."}


def actualizar(con: sqlite3.Connection, simbolos: list[str], env: dict | None = None,
               cliente: httpx.Client | None = None) -> dict:
    env = os.environ if env is None else env
    ua = env.get("SEC_USER_AGENT", "")
    if not ua:
        return {"estado": "sin_credencial", "mensaje": "Defina SEC_USER_AGENT (nombre y correo) en .env."}
    propio = cliente is None
    cliente = cliente or httpx.Client(timeout=30, headers={"User-Agent": ua, "Accept-Encoding": "gzip, deflate"})
    try:
        mapa = {v["ticker"].upper(): int(v["cik_str"]) for v in cliente.get(TICKERS).raise_for_status().json().values()}
        out = {}
        for s in simbolos:
            s = s.split(":")[-1].upper()
            cik = mapa.get(s) or mapa.get(s.replace(".", "-"))
            if cik is None:
                out[s] = "sin_cik"
                continue
            r = cliente.get(HECHOS.format(cik=cik))
            if r.status_code == 404:
                out[s] = "sin_xbrl"
                continue
            datos = extraer(r.raise_for_status().json())
            out[s] = guardar(con, s, datos) if any(datos.values()) else "sin_10k"
            time.sleep(0.15)  # muy por debajo del límite de 10 consultas por segundo de la SEC
        return {"estado": "ok", "emisoras": out}
    finally:
        if propio:
            cliente.close()


if __name__ == "__main__":
    from . import db
    from .config import cargar_ajustes
    cargar_ajustes()  # carga .env local
    print(actualizar(db.conectar(), sys.argv[1:] or ["MU", "NVDA", "AMD", "XOM"]))
