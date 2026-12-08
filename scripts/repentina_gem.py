"""Repentina «Finanzas en la Era de la IA» (8-dic-2026): fases 1 a 4 con los activos de las etapas 1 y 2 del Reto.

Fase 1  universo: los 10 activos que tuvo la cartera del Reto (etapa 1: plan inicial; etapa 2: seguimiento), cierres
        mensuales de 2026 en pesos (Investing.com, `data/investing/`; los de EE. UU. se convierten con USD/MXN del mismo día).
Fase 2  cambio porcentual mensual, rendimiento promedio y volatilidad anualizados (×12 y ×√12) y matriz de covarianza.
Fase 3  10,000 portafolios aleatorios (pesos Dirichlet: suman 100 %, sin ventas en corto), semilla fija.
Fase 4  frontera eficiente (mínimo riesgo por rendimiento) y máximo Sharpe con CETES 28 (6.19 %), sin tope por emisora.
ACTDUAL B (fondo, sin serie de precios pública) queda fuera; se dice en el documento.

    uv run python scripts/repentina_gem.py   → entregables/repentina/ (CSV para la Gema, resultados.json)
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.optimize import minimize

RAIZ = Path(__file__).resolve().parents[1]
SALIDA = RAIZ / "entregables" / "repentina"
RF = 0.0619  # CETES 28 (Banxico SF43936), la misma tasa del informe
N_SIM, SEMILLA = 10_000, 2026
ETAPA1 = ["MU", "GMEXICO", "AMD", "QQQ", "ALPEK", "AMAT"]  # plan inicial
ETAPA2 = ["NVDA", "XOM", "NVAX", "PFE"]  # entraron en el seguimiento
MXN = {"GMEXICO", "ALPEK"}


def precios_mensuales() -> pd.DataFrame:
    df = pd.read_csv(RAIZ / "data" / "investing" / "investing_cierres_2026.csv", parse_dates=["fecha"]).set_index("fecha")
    df = df.ffill()  # festivos: se conserva el último cierre
    act = ETAPA1 + ETAPA2
    px = df[act].copy()
    for k in act:
        if k not in MXN:
            px[k] = px[k] * df["USDMXN"]
    m = px.resample("ME").last()
    # El mes en curso (diciembre) solo tiene un día: no es un cierre mensual.
    return m[m.index <= "2026-11-30"].round(4)


def max_sharpe(mu, cov, tope=1.0):
    n = len(mu)
    f = lambda w: -(w @ mu - RF) / np.sqrt(w @ cov @ w)
    mejor = None
    for s in range(200):
        r = minimize(f, np.random.default_rng(s).dirichlet(np.ones(n)), bounds=[(0, tope)] * n,
                     constraints=[{"type": "eq", "fun": lambda w: w.sum() - 1}], method="SLSQP", options={"ftol": 1e-14, "maxiter": 2000})
        if abs(r.x.sum() - 1) < 1e-8 and r.x.min() > -1e-9 and r.x.max() < tope + 1e-9 and (mejor is None or r.fun < mejor.fun):
            mejor = r
    w = np.where(mejor.x < 1e-6, 0, mejor.x)
    return w / w.sum()


def min_riesgo(mu, cov, meta):
    n = len(mu)
    restr = [{"type": "eq", "fun": lambda w: w.sum() - 1}, {"type": "eq", "fun": lambda w: w @ mu - meta}]
    r = minimize(lambda w: w @ cov @ w, np.ones(n) / n, bounds=[(0, 1)] * n, constraints=restr, method="SLSQP",
                 options={"ftol": 1e-14, "maxiter": 2000})
    return r.x if r.success else None


def main() -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)
    m = precios_mensuales()
    m.index = m.index.strftime("%Y-%m")
    m.to_csv(SALIDA / "precios_cierre_mensual_2026_mxn.csv", index_label="mes")
    r = m.pct_change().dropna()  # Fase 2
    act = list(m.columns)
    mu, cov = r.mean().values * 12, r.cov().values * 12
    vol = np.sqrt(np.diag(cov))
    # Fase 3
    W = np.random.default_rng(SEMILLA).dirichlet(np.ones(len(act)), N_SIM)
    rs, vs = W @ mu, np.sqrt(np.einsum("ij,jk,ik->i", W, cov, W))
    sh = (rs - RF) / vs
    k = int(sh.argmax())
    # Fase 4
    w = max_sharpe(mu, cov)
    e, s = float(w @ mu), float(np.sqrt(w @ cov @ w))
    wmin = None
    metas = np.linspace(mu.min(), mu.max(), 40)
    frontera = []
    for meta in metas:
        x = min_riesgo(mu, cov, meta)
        if x is not None:
            frontera.append({"rend": float(x @ mu), "riesgo": float(np.sqrt(x @ cov @ x))})
    frontera = [p for p in frontera if p["rend"] >= min(frontera, key=lambda p: p["riesgo"])["rend"] - 1e-12]
    w1n = np.ones(len(act)) / len(act)
    res = {
        "activos": act, "etapa1": ETAPA1, "etapa2": ETAPA2, "meses": list(m.index), "n_rendimientos": len(r), "rf": RF,
        "estadistica": [{"activo": a, "rend_anual": float(mu[i]), "vol_anual": float(vol[i]),
                         "rend_mensual": float(r[a].mean()), "vol_mensual": float(r[a].std())} for i, a in enumerate(act)],
        "rend_mensual": {a: [float(x) for x in r[a]] for a in act},
        "covarianza_anual": np.round(cov, 6).tolist(), "correlacion": np.round(r.corr().values, 4).tolist(),
        "simulacion": {"n": N_SIM, "semilla": SEMILLA, "mejor": {"rend": float(rs[k]), "riesgo": float(vs[k]), "sharpe": float(sh[k]),
                       "pesos": dict(zip(act, np.round(W[k], 4).tolist()))},
                       "muestra": [[round(float(vs[i]), 4), round(float(rs[i]), 4), round(float(sh[i]), 3)] for i in range(0, N_SIM, 4)]},
        "optimo": {"rend": e, "riesgo": s, "sharpe": (e - RF) / s, "pesos": dict(zip(act, np.round(w, 4).tolist()))},
        "uno_n": {"rend": float(w1n @ mu), "riesgo": float(np.sqrt(w1n @ cov @ w1n)), "sharpe": float((w1n @ mu - RF) / np.sqrt(w1n @ cov @ w1n))},
        "frontera": frontera,
    }
    w25 = max_sharpe(mu, cov, 0.25)  # el «modo simulador» de la Gema: tope de 25 % por emisora y $1,000,000
    e25, s25 = float(w25 @ mu), float(np.sqrt(w25 @ cov @ w25))
    res["optimo_tope25"] = {"rend": e25, "riesgo": s25, "sharpe": (e25 - RF) / s25, "pesos": dict(zip(act, np.round(w25, 4).tolist())),
                            "montos": {a: round(float(x) * 1_000_000, 2) for a, x in zip(act, w25) if x > 0}}
    # Comprobaciones: los pesos suman 1, no hay cortos y el óptimo exacto no es peor que el mejor de la simulación.
    assert abs(w.sum() - 1) < 1e-9 and w.min() >= 0 and np.allclose(W.sum(1), 1) and W.min() >= 0
    assert res["optimo"]["sharpe"] >= res["simulacion"]["mejor"]["sharpe"] - 1e-9
    (SALIDA / "resultados.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print("meses", m.index[0], "a", m.index[-1], "| rendimientos", len(r))
    print("óptimo: E", round(e, 4), "σ", round(s, 4), "Sharpe", round(res["optimo"]["sharpe"], 3))
    print("pesos", {a: round(x, 4) for a, x in res["optimo"]["pesos"].items() if x > 0})
    print("tope 25 %", {k: round(v, 4) for k, v in res["optimo_tope25"].items() if k in ("rend", "riesgo", "sharpe")}, {a: x for a, x in res["optimo_tope25"]["pesos"].items() if x > 0})
    print("simulación mejor Sharpe", round(sh[k], 3), "| 1/N Sharpe", round(res["uno_n"]["sharpe"], 3))


if __name__ == "__main__":
    main()
