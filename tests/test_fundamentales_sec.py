import sqlite3

from terminal import fundamentales_sec as fs


def _f(val, start, end, filed, form="10-K", fp="FY"):
    return {"val": val, "start": start, "end": end, "filed": filed, "form": form, "fp": fp, "fy": int(end[:4])}


HECHOS = {"facts": {"us-gaap": {
    # La etiqueta preferida solo cubre años viejos; la otra cubre los recientes: se combinan por fecha de cierre.
    "RevenueFromContractWithCustomerExcludingAssessedTax": {"units": {"USD": [_f(80, "2021-01-01", "2021-12-31", "2022-02-01")]}},
    "Revenues": {"units": {"USD": [
        _f(100, "2022-01-01", "2022-12-31", "2023-02-01"),
        _f(150, "2023-01-01", "2023-12-31", "2024-02-01"),
        _f(155, "2023-01-01", "2023-12-31", "2024-05-01", form="10-K/A"),  # la enmienda posterior corrige
        _f(40, "2023-10-01", "2023-12-31", "2024-02-01", fp="Q4"),  # trimestre: fuera
    ]}},
    "NetIncomeLoss": {"units": {"USD": [_f(20, "2022-01-01", "2022-12-31", "2023-02-01"), _f(31, "2023-01-01", "2023-12-31", "2024-02-01")]}},
    "StockholdersEquity": {"units": {"USD": [{"val": 310, "end": "2023-12-31", "filed": "2024-02-01", "form": "10-K", "fp": "FY", "fy": 2023}]}},
    "EarningsPerShareDiluted": {"units": {"USD/shares": [_f(3.1, "2023-01-01", "2023-12-31", "2024-02-01")]}},
}}}


def test_extraer_combina_etiquetas_y_respeta_enmiendas():
    d = fs.extraer(HECHOS)
    assert [x["fin"] for x in d["ingresos"]] == ["2021-12-31", "2022-12-31", "2023-12-31"]
    assert d["ingresos"][-1]["valor"] == 155 and d["ingresos"][0]["etiqueta_gaap"].startswith("RevenueFromContract")
    assert d["capital"][0]["valor"] == 310 and d["utilidad_bruta"] == []


def test_resumen_calcula_razones_y_declara_sin_dato():
    con = sqlite3.connect(":memory:"); con.row_factory = sqlite3.Row
    assert fs.resumen(con, "SIC:XYZ")["disponible"] is False
    fs.guardar(con, "XYZ", fs.extraer(HECHOS))
    r = fs.resumen(con, "SIC:XYZ", precio_usd=62.0)
    e = r["ejercicios"][0]
    assert e["fin"] == "2023-12-31" and abs(e["margen_neto"] - 31 / 155) < 1e-12 and abs(e["roe"] - 0.1) < 1e-12
    assert abs(r["pu"] - 20.0) < 1e-12 and abs(r["crecimiento_ingresos"] - 0.55) < 1e-12
    assert "no es una estimación" in r["nota"]
