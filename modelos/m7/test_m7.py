"""Pruebas de M7 (sección 9 de M7_especificacion.md): 9.1 a 9.4. La 9.5 (tema 9) no es bloqueante y está en
m7_contraste_tema9.csv y docs/DISCREPANCIAS.md.

Uso: python -m pytest -q test_m7.py   (desde modelos/m7; necesita la salida del motor m7_pension_inicial_motor.csv,
que regenera python m7_cobrado_cotizado.py)
"""
from __future__ import annotations

import csv
import tempfile
from dataclasses import replace
from pathlib import Path
import json
import math
import re
import shutil
import subprocess

import numpy as np
import pandas as pd
import pytest

import m7_cobrado_cotizado as m
import m7b_cohorte2001 as b

AQUI = m.AQUI


def cerca(modelo: float, esperado: float, tol_rel: float, tol_abs: float) -> bool:
    return abs(modelo - esperado) <= max(tol_abs, tol_rel * abs(esperado))


# ------------------------------------------------------------------------------------------------
# Datos comunes
# ------------------------------------------------------------------------------------------------
@pytest.fixture(scope="module")
def ctx():
    return m.preparar(regenerar_motor=False)


@pytest.fixture(scope="module")
def lx_excel():
    lx = {}
    with open(AQUI / "lx_ine2020_hombres_excel_tema4.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            lx[int(r["edad"])] = float(r["lx"])
    return lx


@pytest.fixture(scope="module")
def q_h(lx_excel):
    return m.q_desde_lx(lx_excel)


@pytest.fixture(scope="module")
def tablas_coinciden(ctx, lx_excel):
    """9.1.4: ¿coincide la tabla INE 2020 hombres del repositorio con la del Excel (1e-9)?"""
    t = ctx.d.m1.mort
    t = t[(t.anio == 2020) & (t.edicion == "1991-2024") & (t.sexo == "hombres")].sort_values("edad")
    return all(abs(lx - lx_excel[int(e)]) <= 1e-9 * max(1.0, lx_excel[int(e)]) for e, lx in zip(t.edad, t.lx))


@pytest.fixture(scope="module")
def q_m(ctx):
    """Tabla INE 2020 mujeres del repositorio con el cierre del Excel (lx × 0,4 desde 101)."""
    return m.q_desde_lx(m.lx_excel(ctx.mort.periodo[(2020, "mujeres")]))


CASOS = list(csv.DictReader(open(AQUI / "m7_casos_oro.csv", newline="", encoding="utf-8")))
POR_ID = {c["id"]: c for c in CASOS}


def test_casos_oro_completos():
    assert len(CASOS) == 64
    assert len(POR_ID) == 64


# ------------------------------------------------------------------------------------------------
# Paso 1: comprobación independiente del error del Excel (9.1.3), con openpyxl en solo lectura
# ------------------------------------------------------------------------------------------------
XLSX = next(AQUI.glob("Tema 4*.xlsx"))


def test_error_excel_fila_39_confirmado():
    openpyxl = pytest.importorskip("openpyxl")
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=False)
        wv = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)
    ws, wsv = wb["Cálculo para ine 2020 h"], wv["Cálculo para ine 2020 h"]
    irregulares = []
    for r in range(9, 59):
        refs = [int(n) for _, n in re.findall(r"([A-Z]+)(\d+)", ws[f"AB{r}"].value)]
        if refs != list(range(r, 59)):
            irregulares.append((r, refs[0], refs[-1]))
    assert irregulares == [(39, 39, 57)]  # fila 39: AA39·…·AA57, sin AA58
    assert wsv["Y39"].value == 50 and wsv["AA58"].value == pytest.approx(1.02)
    # las otras dos hojas de cálculo (60 y 65) no tienen filas irregulares
    for col, fin, filas in (("E", 53, range(9, 54)), ("O", 48, range(9, 49))):
        for r in filas:
            refs = [int(n) for _, n in re.findall(r"([A-Z]+)(\d+)", ws[f"{col}{r}"].value)]
            assert refs == list(range(r, fin + 1)), (col, r)


def test_excel_reproducido_con_y_sin_error(q_h):
    """El modelo reproduce el Excel a 60 y 65; a 70, modelo − error = valor del Excel (con y sin dividendo)."""
    w = m.perfil_excel()
    a70 = m.anualidad(q_h, 70, 0.02)
    f70 = m.flujos_excel(q_h, 70)
    error = 0.24 * w[50] * (1.02 ** 20 - 1.02 ** 19)
    k_sin = f70.vcj(0.02)
    k_con = f70.vca(0.02)  # capital con dividendo = VC_A (2.4)
    k_con_excel = sum(0.24 * w[t] * 1.02 ** (70 - t) / m.tpx(q_h, t, 70 - t) for t in range(20, 70))
    assert k_con == pytest.approx(k_con_excel, rel=1e-12)
    excel = {"D3": 469554.670359906, "G3": 556770.0868546854, "D5": 36633.791595125855, "G5": 43438.17794976037}
    assert cerca(k_sin - error, excel["D3"], 1e-12, 0)
    assert cerca(k_con_excel - error / m.tpx(q_h, 50, 20), excel["G3"], 1e-12, 0)
    assert cerca((k_sin - error) / a70, excel["D5"], 1e-12, 0)
    assert cerca((k_con_excel - error / m.tpx(q_h, 50, 20)) / a70, excel["G5"], 1e-12, 0)


def test_script_de_referencia_coincide_con_el_csv():
    """m7_ref_excel.py --csv regenera exactamente los casos de oro (en una carpeta temporal)."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("m7_ref_excel", AQUI / "m7_ref_excel.py")
    ref = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ref)
    import tempfile
    with tempfile.TemporaryDirectory() as tmp:
        ruta = f"{tmp}/oro.csv"
        assert ref.casos_oro(ruta) == 64
        nuevos = {r["id"]: r for r in csv.DictReader(open(ruta, newline="", encoding="utf-8"))}
    for c in CASOS:
        assert float(nuevos[c["id"]]["valor_esperado"]) == pytest.approx(float(c["valor_esperado"]), rel=1e-13, abs=1e-15)


# ------------------------------------------------------------------------------------------------
# 9.1 Reproducción del Excel del tema 4 y 9.2 derivados, desde m7_casos_oro.csv
# ------------------------------------------------------------------------------------------------
def valor_modelo(caso_id: str, q_h, q_m, tablas_coinciden) -> tuple[float, float, float]:
    """(valor del modelo M7, tol_rel, tol_abs) para un caso de oro."""
    c = POR_ID[caso_id]
    tol_rel, tol_abs = float(c["tol_rel"]), float(c["tol_abs"])
    w = m.perfil_excel()
    mt = re.fullmatch(r"EX-A(\d+)", caso_id)
    if mt:
        return m.anualidad(q_h, int(mt[1]), 0.02), tol_rel, tol_abs
    mt = re.fullmatch(r"EX-(K|P)(\d+)(S|D)", caso_id)
    if mt:
        R, f = int(mt[2]), m.flujos_excel(q_h, int(mt[2]))
        K = f.vcj(0.02) if mt[3] == "S" else f.vca(0.02)
        if mt[1] == "K":
            return K, tol_rel, tol_abs
        return (f.pension_equiv_j(0.02) if mt[3] == "S" else f.pension_equiv_a(0.02)), tol_rel, tol_abs
    if caso_id == "EX-SM65":
        return sum(w[e] for e in range(20, 65)) / 45, tol_rel, tol_abs
    if caso_id == "EX-US65":
        return w[64], tol_rel, tol_abs
    mt = re.fullmatch(r"EX-DIV(\d+)", caso_id)
    if mt:
        R = int(mt[1])
        f = m.flujos_excel(q_h, R)
        return f.vca(0.02) / f.vcj(0.02) - 1, tol_rel, tol_abs
    if caso_id == "EX-ANT60":
        return m.flujos_excel(q_h, 60).pension_equiv_j(0.02) / m.flujos_excel(q_h, 65).pension_equiv_j(0.02), tol_rel, tol_abs
    if caso_id == "EX-EFAH60":
        return m.flujos_excel(q_h, 60).vcj(0.02) / m.flujos_excel(q_h, 65).vcj(0.02), tol_rel, tol_abs
    if caso_id == "EX-EFAC60":
        return m.anualidad(q_h, 65, 0.02) / m.anualidad(q_h, 60, 0.02), tol_rel, tol_abs
    mt = re.fullmatch(r"EX-PM(\d+)(S|D)", caso_id)
    if mt:
        # 9.1.4: tolerancia 1e-9 solo si la tabla de hombres del repositorio coincide con la del Excel; si no, 1e-3
        if not tablas_coinciden:
            tol_rel = 1e-3
        R = int(mt[1])
        fm = m.flujos_excel(q_m, R)
        P = fm.pension_equiv_j(0.02) if mt[2] == "S" else fm.pension_equiv_a(0.02)
        if caso_id == "EX-PM70D":  # valor del Excel con el error de la fila 39: modelo − ΔP(error)
            P -= 0.24 * w[50] * (1.02 ** 20 - 1.02 ** 19) / m.tpx(q_m, 50, 20) / m.anualidad(q_m, 70, 0.02)
        return P, tol_rel, tol_abs
    mt = re.fullmatch(r"DV-(TA|TJ|MA|MJ)(\d+)(S|D)(?:-(\d))?", caso_id)
    if mt:
        R = int(mt[2])
        base = m.flujos_excel(q_h, R)
        P = base.pension_equiv_j(0.02) if mt[3] == "S" else base.pension_equiv_a(0.02)
        f = m.flujos_excel(q_h, R, P)
        i = 0.02 if mt[4] is None else int(mt[4]) / 100
        return {"TA": f.tir_a, "TJ": f.tir_j}[mt[1]]() if mt[1] in ("TA", "TJ") else \
            {"MA": f.mwr_a, "MJ": f.mwr_j}[mt[1]](i), tol_rel, tol_abs
    if caso_id == "DV-VIU1":
        return m.anualidad_reversionaria(q_h, 65, q_h, 63, 0.02), tol_rel, tol_abs
    if caso_id == "DV-VIU2":
        P = m.flujos_excel(q_h, 65).pension_equiv_j(0.02)
        f = m.flujos_excel(q_h, 65, P)
        f.V, f.q_cony, f.y = 0.52 * P, q_h, 63
        return f.mwr_j(0.02), tol_rel, tol_abs
    mt = re.fullmatch(r"PN-K(TOT|Q1|Q4)", caso_id)
    if mt:
        P = {"TOT": 22111.75, "Q1": 23915.53, "Q4": 21113.69}[mt[1]]
        return m.calibrar_k(q_h, 65, m.flujos_excel(q_h, 65).vcj(0.02) / P), tol_rel, tol_abs
    raise KeyError(caso_id)


# Casos de oro que dependen de datos que no tenemos (fase DT; ver docs/PENDIENTE_DATOS.md): el valor esperado NO se toca.
# EX-PM70S y EX-PM70D: la especificación fija 1e-3 (9.1.4) porque la tabla INE 2020 de mujeres del Excel del tema 4
# (vínculo externo [1]) no está en el repositorio, que usa la edición 1991-2024. La desviación crece con la edad de
# jubilación (+7,5e-4, +9,3e-4 y +1,15e-3 en la pensión sin dividendo a 60, 65 y 70 años; con dividendo, +7,6e-4,
# +9,8e-4 y +1,29e-3), como corresponde a dos ediciones de la tabla que difieren más a edades altas. No es un error de
# código. strict=True: si se localiza la tabla y el caso pasa, la prueba avisa para quitar la marca.
XFAIL_TABLA_MUJERES = {
    caso: pytest.mark.xfail(
        strict=True,
        reason="Tabla INE 2020 de mujeres del Excel del tema 4 no localizada (docs/PENDIENTE_DATOS.md): "
        "desviación 1,1e-3 a 1,3e-3 frente a la tolerancia de 1e-3 de la especificación (9.1.4)",
    )
    for caso in ("EX-PM70S", "EX-PM70D")
}


@pytest.mark.parametrize(
    "caso_id",
    [pytest.param(c["id"], marks=XFAIL_TABLA_MUJERES.get(c["id"], ())) for c in CASOS],
)
def test_caso_de_oro(caso_id, q_h, q_m, tablas_coinciden):
    valor, tol_rel, tol_abs = valor_modelo(caso_id, q_h, q_m, tablas_coinciden)
    esperado = float(POR_ID[caso_id]["valor_esperado"])
    assert cerca(valor, esperado, tol_rel, tol_abs), (caso_id, valor, esperado, tol_rel, tol_abs)


def test_tablas_ine2020_repositorio_frente_al_excel(tablas_coinciden):
    """9.1.4: la tabla del repositorio (edición 1991-2024) no es la del Excel; se documenta en DISCREPANCIAS
    y los casos de mujeres usan 1e-3 (lo decide la propia especificación)."""
    assert tablas_coinciden is False


def test_k_mujeres_calibrados(ctx):
    """2.6 y A6: k de mujeres calibrado con la media de las tablas INE 2015-2019 reproduce las tres pensiones del tema 4."""
    q_m = m.tabla_media(ctx.mort, "mujeres", m.ANIOS_K)
    lx = {}
    with open(AQUI / "lx_ine2020_hombres_excel_tema4.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            lx[int(r["edad"])] = float(r["lx"])
    K65 = m.flujos_excel(m.q_desde_lx(lx), 65).vcj(0.02)
    for g, P in m.OBJETIVOS_PENSIONISTAS["mujeres"].items():
        k = ctx.k[("mujeres", g)]
        assert 0 < k < 1
        assert K65 / m.anualidad(m.con_pensionistas(q_m, k, 65), 65, 0.02) == pytest.approx(P, abs=0.005)


@pytest.mark.parametrize(
    "g,a",
    [
        ("total", 20.0733),
        ("bajo", 19.1317),
        pytest.param(
            "alto",
            20.7315,
            marks=pytest.mark.xfail(
                strict=True,
                reason="La especificación da 20,7315 con la P sin redondear de la hoja del autor; con la P de dos "
                "decimales (18.684,57) sale 20,7314496, 3,5e-7 por encima de la tolerancia de 5e-5 "
                "(test_a65_implicitos_compatibles_con_p_redondeada comprueba que son compatibles)",
            ),
        ),
    ],
)
def test_a65_implicitos_mujeres_de_la_especificacion(g, a):
    """2.6: ä65 implícitos que da la especificación (K65 / P, cuatro decimales)."""
    lx = {}
    with open(AQUI / "lx_ine2020_hombres_excel_tema4.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            lx[int(r["edad"])] = float(r["lx"])
    K65 = m.flujos_excel(m.q_desde_lx(lx), 65).vcj(0.02)
    assert K65 / m.OBJETIVOS_PENSIONISTAS["mujeres"][g] == pytest.approx(a, abs=5e-5)


@pytest.mark.parametrize("g,a", [("total", 20.0733), ("bajo", 19.1317), ("alto", 20.7315)])
def test_a65_implicitos_compatibles_con_p_redondeada(g, a):
    """2.6: la P de la especificación está a dos decimales; el ä65 de cuatro decimales es compatible con alguna P
    dentro de esa unidad de redondeo (±0,005 €) y de la media unidad del cuarto decimal (±5e-5). Cubre el cuartil alto,
    que no pasa con la P ya redondeada."""
    lx = {}
    with open(AQUI / "lx_ine2020_hombres_excel_tema4.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            lx[int(r["edad"])] = float(r["lx"])
    K65 = m.flujos_excel(m.q_desde_lx(lx), 65).vcj(0.02)
    P = m.OBJETIVOS_PENSIONISTAS["mujeres"][g]
    assert K65 / (P + 0.005) - 5e-5 <= a <= K65 / (P - 0.005) + 5e-5


# ------------------------------------------------------------------------------------------------
# 9.3 Propiedades sobre las personas tipo, todas las combinaciones
# ------------------------------------------------------------------------------------------------
@pytest.fixture(scope="module")
def res(ctx):
    return m.recorrer(ctx)


def combinaciones():
    return [(p, s, mo, v, t, c) for p in m.PERSONAS for s in m.SEXOS for mo in m.MORTALIDADES
            for v in (False, True) for t in m.TIPOS_COTIZACION for c in (False, True)]


def test_recorrido_completo(res):
    assert len(res) == 3 * 2 * 3 * 2 * 2 * 2
    assert not res[[c for c in res.columns if c.startswith(("mwr", "tir", "vc", "vp", "pension_equiv"))]].isna().any().any()
    columnas = ["cohorte", "persona", "sexo", "mortalidad", "viudedad", "tipo_cotizacion", "complemento_minimos",
                "edad_alta", "edad_jubilacion", "anios_cotizados", "base_reguladora_mensual", "pension_mensual_sin_tope",
                "pension_mensual", "complemento_mensual", "pension_anual", "cotizado_total", "e_R", "a_R_2"]
    for n in (0, 1, 2):
        columnas += [f"vp_jub_{n}", f"vp_viu_{n}", f"vc_jub_{n}", f"vc_apriori_{n}", f"mwr_jub_{n}", f"mwr_apriori_{n}",
                     f"pension_equiv_jub_{n}", f"pension_equiv_apriori_{n}"]
    columnas += ["tir_jub", "tir_apriori", "edad_recuperacion"]
    assert set(columnas) <= set(res.columns)


@pytest.mark.parametrize("comb", combinaciones())
def test_propiedades(ctx, comb):
    p, s, mo, v, t, c = comb
    f, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, mo, v, t, c)
    tj, ta = f.tir_j(), f.tir_a()
    # 1. MWR(TIR) = 1
    assert f.mwr_j(tj) == pytest.approx(1, abs=1e-9)
    assert f.mwr_a(ta) == pytest.approx(1, abs=1e-9)
    # 2. a priori ≤ a la jubilación
    for i in m.TIPOS_DESCUENTO:
        assert f.mwr_a(i) <= f.mwr_j(i)
    assert ta <= tj
    # 3. MWR decrece al subir i
    for g in (f.mwr_j, f.mwr_a):
        vals = [g(i) for i in (-0.02, 0.0, 0.01, 0.02, 0.03, 0.05)]
        assert all(a > b for a, b in zip(vals, vals[1:]))
    # 5. cotizaciones × 2 → MWR / 2
    f2, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, mo, v, t, c, mult=2.0)
    for i in m.TIPOS_DESCUENTO:
        assert f2.mwr_j(i) == pytest.approx(f.mwr_j(i) / 2, rel=1e-14)
        assert f2.mwr_a(i) == pytest.approx(f.mwr_a(i) / 2, rel=1e-14)
    # 9. pensión nocional de comprobación
    if not v:
        for i in m.TIPOS_DESCUENTO:
            fa = m.Flujos(C=f.C, P=f.pension_equiv_a(i), V=0, q=f.q, q_ine=f.q_ine, x=f.x, R=f.R)
            fj = m.Flujos(C=f.C, P=f.pension_equiv_j(i), V=0, q=f.q, q_ine=f.q_ine, x=f.x, R=f.R)
            assert fa.mwr_a(i) == pytest.approx(1, abs=1e-12)
            assert fj.mwr_j(i) == pytest.approx(1, abs=1e-12)
            # identidad de 2.3: MWR_J = P_R / P*_J sin viudedad
            assert f.mwr_j(i) == pytest.approx(f.P / f.pension_equiv_j(i), rel=1e-12)


@pytest.mark.parametrize("p,s,mo,t,c", [(p, s, mo, t, c) for p in m.PERSONAS for s in m.SEXOS for mo in m.MORTALIDADES
                                        for t in m.TIPOS_COTIZACION for c in (False, True)])
def test_viudedad(ctx, p, s, mo, t, c):
    """4. Con viudedad ≥ sin (mismas cotizaciones); con porcentaje 0 o cónyuge muerto al inicio, VPV = 0."""
    f1, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, mo, True, t, c)
    f0, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, mo, False, t, c)
    f0.C = f1.C
    f0.P = f1.P  # con complemento, la situación familiar con cónyuge (no a cargo) tiene mínimo menor que la unipersonal (A5)
    for i in m.TIPOS_DESCUENTO:
        assert f1.mwr_j(i) >= f0.mwr_j(i) and f1.mwr_a(i) >= f0.mwr_a(i)
        assert f1.vpv(i) > 0
    fz, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, mo, True, t, c, pct_viudedad=0.0)
    assert all(fz.vpv(i) == 0.0 for i in m.TIPOS_DESCUENTO)
    q_muerto = f1.q_cony.copy()
    q_muerto[f1.y] = 1.0
    assert all(m.vp_viudedad(f1.V, f1.q, f1.R, q_muerto, f1.y, i) == 0.0 for i in m.TIPOS_DESCUENTO)


@pytest.mark.parametrize("s", m.SEXOS)
@pytest.mark.parametrize("v", [False, True])
def test_persona_c_pension_maxima(ctx, s, v):
    """6. Persona C: pensión inicial = pensión máxima de 2026 de data/parametros (al céntimo)."""
    f, info = m.flujos_persona(ctx, m.PERSONA_1961, "C", s, "ine_cohorte", v, "total", False)
    assert info["pension_mensual"] == pytest.approx(ctx.d.pension_max[2026], abs=0.005)
    assert info["pension_mensual_sin_tope"] > ctx.d.pension_max[2026]


@pytest.mark.parametrize("p,s,v,t,c", [(p, s, v, t, c) for p in m.PERSONAS for s in m.SEXOS for v in (False, True)
                                       for t in m.TIPOS_COTIZACION for c in (False, True)])
def test_pensionistas_suben(ctx, p, s, v, t, c):
    """7. Con la mortalidad de pensionistas (k < 1), MWR y TIR suben respecto al INE de cohorte."""
    fi, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, "ine_cohorte", v, t, c)
    fp, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, "pensionistas", v, t, c)
    assert ctx.k[(s, m.GRUPO_PENSIONISTA[p])] < 1
    for i in m.TIPOS_DESCUENTO:
        assert fp.mwr_j(i) > fi.mwr_j(i) and fp.mwr_a(i) > fi.mwr_a(i)
    assert fp.tir_j() > fi.tir_j() and fp.tir_a() > fi.tir_a()


@pytest.mark.parametrize("p,mo,t,c", [(p, mo, t, c) for p in m.PERSONAS for mo in ("ine_cohorte", "ine_periodo")
                                      for t in m.TIPOS_COTIZACION for c in (False, True)])
def test_mujer_mayor_que_hombre(ctx, p, mo, t, c):
    """8. Mismas cotizaciones, sin viudedad, mortalidad del INE: MWR de la mujer > MWR del hombre."""
    fh, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, "hombres", mo, False, t, c)
    fm, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, "mujeres", mo, False, t, c)
    assert fh.C == fm.C
    for i in m.TIPOS_DESCUENTO:
        assert fm.mwr_j(i) > fh.mwr_j(i) and fm.mwr_a(i) > fh.mwr_a(i)


# ------------------------------------------------------------------------------------------------
# 9.4 Concordancia con otros modelos
# ------------------------------------------------------------------------------------------------
@pytest.mark.parametrize("per", [m.PERSONA_1961, m.PERSONA_TEMA9], ids=lambda p: p.id)
@pytest.mark.parametrize("p", m.PERSONAS)
@pytest.mark.parametrize("s", ["hombre", "mujer"])
@pytest.mark.parametrize("v", [False, True])
def test_pension_inicial_igual_al_motor(ctx, per, p, s, v):
    """Pensión inicial de M7 (recálculo en Python) = motor de la web ± 0,01 €/mes, con y sin mínimos."""
    py = m.pension_inicial_python(ctx.d, per, p, v)
    mot = ctx.motor[f"{per.id}-{p}-{s}-{'viu' if v else 'sola'}"]
    assert mot["cumple_requisitos"] == "true"
    assert int(mot["meses_cotizados"]) == py["meses"]
    assert float(mot["porcentaje"]) == py["porcentaje"]
    assert mot["regla_base_reguladora"] == py["regla"]
    assert py["base_reguladora"] == pytest.approx(float(mot["base_reguladora_mensual"]), abs=0.01)
    assert py["pension"] == pytest.approx(float(mot["pension_mensual_sin_minimos"]), abs=0.01)
    assert py["pension"] + py["complemento"] == pytest.approx(float(mot["pension_mensual_con_minimos"]), abs=0.01)


def test_entrada_del_motor_al_dia(ctx):
    """La salida del motor que se lee corresponde a las carreras que M7 construye ahora."""
    guardada = json.loads((AQUI / "m7_motor_entrada.json").read_text(encoding="utf-8"))
    nueva = m.casos_motor(ctx.d, [m.PERSONA_1961, m.PERSONA_TEMA9])
    assert guardada == json.loads(json.dumps(nueva))
    assert {c["id"] for c in nueva} == set(ctx.motor)


@pytest.mark.skipif(shutil.which("npx") is None, reason="sin Node: no se puede ejecutar el motor")
def test_motor_reproducible(ctx, tmp_path):
    """El motor, ejecutado ahora, da exactamente la salida guardada."""
    m.ejecutar_motor(m.casos_motor(ctx.d, [m.PERSONA_1961, m.PERSONA_TEMA9]), tmp_path / "e.json", tmp_path / "s.csv")
    assert (tmp_path / "s.csv").read_text() == (AQUI / "m7_pension_inicial_motor.csv").read_text()


def test_ventana_y_anios_sin_dato(ctx):
    """Con las series 1986-1999 de las órdenes del BOE (A9) ninguna ventana llega a años sin dato de bases. Antes de A9 la
    de 2023 (configuración del tema 9) llegaba a 1997-1999 con el valor real de 2000. Ninguna ventana llega a años sin IPC
    ni sin base media (retropolada desde 1995)."""
    assert m.anios_retro_en_ventana(ctx.d, m.PERSONA_1961) == []
    assert m.anios_retro_en_ventana(ctx.d, m.PERSONA_TEMA9) == []
    antes = m.DatosM7.cargar(con_1986_1999=False)
    assert m.anios_retro_en_ventana(antes, m.PERSONA_TEMA9) == [1997, 1998, 1999]
    for per in (m.PERSONA_1961, m.PERSONA_TEMA9):
        T = per.anio_jub
        v = max(int(m._valor_en(ctx.d.periodo, T)),
                int(ctx.d.op25["ventana"].get(T, 0)) if ctx.d.op25["aplicable"].get(T, 0) == 1 else 0)
        primero = (T * 12 - 1 - v) // 12
        assert primero >= min(ctx.d.ipc_anual) and primero >= min(ctx.d.anios_base_media())


@pytest.mark.parametrize("s", m.SEXOS)
def test_esperanza_vida_periodo_ine(ctx, s):
    """e65 de periodo de M7 (último año publicado) = la del INE de ese año ± 0,05 años."""
    q = ctx.mort.de_periodo(s, ctx.anio_periodo)
    assert m.esperanza_vida(q, 65) == pytest.approx(ctx.mort.ex_ine[(ctx.anio_periodo, s, 65)], abs=0.05)


def test_cohorte_prospectiva_igual_a_m5():
    """9.4 (cohorte prospectiva de 2001, implementada en M7b): pensión inicial y tasa de reposición del motor = M5 v2 para la
    misma carrera, con tolerancia relativa 1e-9 mientras no actúa ningún tope. Ver las pruebas «m7b_concordancia_m5_*»."""
    conc = pd.read_csv(AQUI / "m7b_concordancia_m5.csv")
    sin_tope = conc[conc.estado_m5 == "contributiva"]
    assert set(sin_tope.rel) == {0.5, 1.0}
    assert (sin_tope.diferencia_relativa.abs() <= 1e-9).all()


def test_m6_nocional_condicion():
    """9.4: la concordancia con M6 se exige «cuando M6 use las tablas del INE». M6 usa aún Gompertz: se comprueba
    que la condición no se cumple (si cambia, esta prueba falla y hay que escribir la de concordancia)."""
    texto = (AQUI.parent / "m5" / "m6_nocional.py").read_text(encoding="utf-8")
    assert "ompertz" in texto


# ------------------------------------------------------------------------------------------------
# M1: la exportación de qx no cambia M1 y es la tabla del INE
# ------------------------------------------------------------------------------------------------
def test_m1_exporta_qx_de_la_tabla(ctx):
    d = ctx.d.m1
    q = m.exportar_qx_proyectadas(d, [2030])
    t = d.mproj[(d.mproj.anio == 2030) & (d.mproj.sexo == "hombres")].sort_values("edad")
    v = q[(q.sexo == "hombres")].sort_values("edad").qx.to_numpy()
    assert np.allclose(v[:100], t.qx_por_mil.to_numpy()[:100] / 1000, rtol=0, atol=1e-15)
    assert v[100] == pytest.approx(1 - math.exp(-1 / float(t.ex.iloc[100])))
    # con lexis=True coincide con lo que usa M1 en sus proyecciones
    ql = m.exportar_qx_proyectadas(d, [2030], lexis=True)
    assert np.allclose(ql[ql.sexo == "hombres"].sort_values("edad").qx.to_numpy(), d.q_proy(2030)["hombres"], atol=1e-15)


def test_cohorte_usa_la_tabla_de_cada_anio(ctx):
    q = ctx.mort.cohorte("mujeres", 1961)
    assert q[30] == ctx.mort.periodo[(1991, "mujeres")][30]
    assert q[25] == ctx.mort.periodo[(1986, "mujeres")][25]
    assert q[70] == ctx.mort.proy[(2031, "mujeres")][70]
    assert q[64] == ctx.mort.periodo[(2024, "mujeres")][64]  # 2025: sin tabla, la de 2024


def test_salidas_escritas():
    r = pd.read_csv(AQUI / "m7_resultados.csv")
    s = pd.read_csv(AQUI / "m7_resumen.csv")
    assert len(r) == 144 and len(s) == 12
    v = pd.read_csv(AQUI / "m7_variantes.csv")
    assert set(v.variante) == {"tipo del tema 9 (18,5 % constante)", "complemento a mínimos (persona A)",
                               "pensionistas, k de la media INE 2015-2019 (principal)", "pensionistas, k de la tabla INE 2018",
                               "pensionistas, k de la tabla INE 2020 (calibración anterior)",
                               "viudedad del 60 % desde que el cónyuge cumple 65 años"}
    t9 = pd.read_csv(AQUI / "m7_contraste_tema9.csv")
    assert len(t9) == 6 * len(m.VARIANTES_TEMA9)
    assert len(pd.read_csv(AQUI / "m7_contraste_tema9_nominal.csv")) == 12
    assert len(pd.read_csv(AQUI / "m7_diagnostico_persona_a.csv")) == 7


# ------------------------------------------------------------------------------------------------
# Consulta actuarial del 9-dic-2026 (fase RA2): A9, A1, A6, A5, A10
# ------------------------------------------------------------------------------------------------
def test_a9_series_1986_1999_de_las_ordenes(ctx):
    """A9: bases y tipos 1986-1999 de data/parametros/*-1986-1999.json; valores de pesetas verificados a mano contra el BOE."""
    d = ctx.d
    assert min(d.base_min) == min(d.base_max) == min(d.tipo_emp) == min(d.tipo_trab) == 1986
    assert all(y in d.tipo_emp and y in d.tipo_trab and y in d.base_min and y in d.base_max for y in range(1986, 2000))
    pts = 166.386
    # bases en pesetas/mes de la tabla del artículo de bases de cada norma (grupos 4-7 y grupo 1)
    esperado = {1986: (46830, 247590), 1992: (65670, 321420), 1999: (80820, 399780)}
    for y, (mn, mx) in esperado.items():
        assert d.base_min[y] == pytest.approx(mn / pts, abs=0.006)
        assert d.base_max[y] == pytest.approx(mx / pts, abs=0.006)
    # tipos: 28,8 % hasta 1992; 29,3 % en 1993-1994; 28,3 % desde 1995 (1996 arrastrado de 1995)
    assert [round(d.tipo_total(y), 4) for y in (1986, 1992, 1993, 1994, 1995, 1996, 1999)] == [0.288, 0.288, 0.293, 0.293, 0.283, 0.283, 0.283]
    # los valores de 2000 en adelante no cambian al añadir los años anteriores
    antes = m.DatosM7.cargar(con_1986_1999=False)
    assert all(d.base_min[y] == antes.base_min[y] and d.base_max[y] == antes.base_max[y] for y in antes.base_min)


def test_rd_ipc_1986_1991_enlazado(ctx):
    """RD: el IPC de 1986-1991 (INE, IPC2401 enlazado) sustituye al valor real plano de 1992: la base real de 1986 es la nominal
    por IPC(2026)/IPC(1986) y la serie es continua con la de 1992 (la inflación de 1991 a 1992 es la del índice de base 1992)."""
    d = ctx.d
    assert min(d.ipc_anual) == 1986
    assert d.real_con_retro(d.base_min, 1986) == pytest.approx(d.base_min[1986] * d.ipc_anual[2026] / d.ipc_anual[1986], rel=1e-14)
    assert d.real_con_retro(d.base_min, 1986) != d.real_con_retro(d.base_min, 1992)
    # el índice anual de 1992 sobre el de 1991 es el de la serie de base 1992 de origen (enero-diciembre medios): 5,9 % aprox.
    assert 1.05 < d.ipc_anual[1992] / d.ipc_anual[1991] < 1.07
    sin = m.DatosM7.cargar(con_ipc_1986_1991=False)
    assert min(sin.ipc_anual) == 1992  # el comportamiento anterior (valor real plano) sigue disponible
    assert sin.real_con_retro(sin.base_min, 1986) == sin.real_con_retro(sin.base_min, 1992)
    assert 1 < d.ipc_anual[1991] / d.ipc_anual[1986] < 1.5


def test_a9_retropolacion_base_media_usa_tasas_no_niveles(ctx):
    """A9: la base media anterior a 2018 es CN(año)/CN(2018) × base media de 2018: multiplicar toda la serie de la CN por
    una constante no la cambia (usa tasas), mientras que sumarle una constante sí (un nivel la cambiaría)."""
    d = ctx.d
    y0 = min(d.base_media_obs)
    for y in (1996, 2005, 2017):
        assert d.base_media_nominal(y) == pytest.approx(d.base_media_obs[y0] * d.cn_rem[y] / d.cn_rem[y0], rel=1e-14)
    d2 = replace(d, cn_rem={y: 3.7 * v for y, v in d.cn_rem.items()})
    assert all(d2.base_media_nominal(y) == pytest.approx(d.base_media_nominal(y), rel=1e-12) for y in range(1995, y0))


def test_a1_tipo_imputable_ano_a_ano(ctx):
    """A1: tipo total del año × obligaciones de jubilación / obligaciones de prestaciones contributivas; con viudedad, el
    numerador suma las de viudedad; antes del primer año con dato (2010), el cociente del primero."""
    d = ctx.d
    assert min(d.ratio_jub) == 2010 and max(d.ratio_jub) == 2025
    # 2025 a mano: 134.543,87 / (182.513,98 + 23.797,97) y (134.543,87 + 28.170,35) / (...) de la ejecución del cuarto trimestre
    total = 182513.98 + 23797.97
    assert d.ratio_jub[2025] == pytest.approx(134543.87 / total, rel=1e-12)
    assert d.ratio_jub_viu[2025] == pytest.approx((134543.87 + 28170.35) / total, rel=1e-12)
    # 2015 a mano, de la liquidación: jubilación 76.522,95 / total prestaciones contributivas 116.987,02
    assert d.ratio_jub[2015] == pytest.approx(76522.95 / 116987.02, rel=1e-12)
    assert d.tipo_imputable(2025) == pytest.approx(d.tipo_total(2025) * d.ratio_jub[2025], rel=1e-14)
    assert d.tipo_imputable(1990) == pytest.approx(d.tipo_total(1990) * d.ratio_jub[2010], rel=1e-14)
    assert all(d.tipo_imputable(y, True) > d.tipo_imputable(y) for y in range(1986, 2026))
    assert all(0.55 < r < 0.70 for r in d.ratio_jub.values())
    # el tipo imputable queda por debajo del total y la cotización con él es menor en cada edad
    fi, _ = m.flujos_persona(ctx, m.PERSONA_1961, "B", "hombres", "ine_cohorte", False, "imputable", False)
    ft, _ = m.flujos_persona(ctx, m.PERSONA_1961, "B", "hombres", "ine_cohorte", False, "total", False)
    assert all(fi.C[e] < ft.C[e] for e in fi.C)


def test_a6_k_de_la_media_2015_2019(ctx):
    """A6: k calibrado con la media de las tablas INE 2015-2019: reproduce las tres ä65 objetivo con esa tabla, y es mayor
    (menos rebaja de la mortalidad) que el calibrado con la tabla de 2020, de mortalidad anormalmente alta."""
    assert m.ANIOS_K == (2015, 2016, 2017, 2018, 2019)
    lx = {}
    with open(AQUI / "lx_ine2020_hombres_excel_tema4.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            lx[int(r["edad"])] = float(r["lx"])
    K65 = m.flujos_excel(m.q_desde_lx(lx), 65).vcj(0.02)
    for sexo in m.SEXOS:
        q = m.tabla_media(ctx.mort, sexo, m.ANIOS_K)
        for g, P in m.OBJETIVOS_PENSIONISTAS[sexo].items():
            k = ctx.k[(sexo, g)]
            assert K65 / m.anualidad(m.con_pensionistas(q, k, 65), 65, 0.02) == pytest.approx(P, abs=0.005)
            assert ctx.k_2020[(sexo, g)] < k < 1
            assert ctx.k_2018[(sexo, g)] != k
    # la tabla media es la media aritmética de las q por edad (hasta el cierre del Excel, edad 100)
    media = np.mean([ctx.mort.periodo[(a, "hombres")][:100] for a in m.ANIOS_K], axis=0)
    assert m.tabla_media(ctx.mort, "hombres", m.ANIOS_K)[70] == pytest.approx(media[70], rel=1e-9)


def test_a5_situacion_familiar_y_viudedad_60(ctx):
    """A5: el cónyuge tiene pensión propia (no a cargo); la variante del 60 % desde que el cónyuge cumple 65 años (RD 900/2018)
    da más VPV que el 52 % siempre y, si el cónyuge nunca llegara a 65, lo mismo."""
    assert m.situacion_familiar(True) == "conyuge-no-a-cargo" and m.situacion_familiar(False) == "unipersonal"
    for p in m.PERSONAS:
        for s in m.SEXOS:
            f52, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, "ine_cohorte", True, "imputable", False)
            f60, _ = m.flujos_persona(ctx, m.PERSONA_1961, p, s, "ine_cohorte", True, "imputable", False, viudedad_65=True)
            assert f60.V == f52.V and f60.V65 >= f52.V
            for i in m.TIPOS_DESCUENTO:
                assert f60.vpv(i) > f52.vpv(i)
            sin_efecto = m.vp_viudedad_tramos(f52.V, f60.V65, f52.q, f52.R, f52.q_cony, f52.y, 0.02, edad_corte=500)
            assert sin_efecto == pytest.approx(f52.vpv(0.02), rel=1e-14)
            desde_ya = m.vp_viudedad_tramos(f52.V, f60.V65, f52.q, f52.R, f52.q_cony, f52.y, 0.02, edad_corte=0)
            assert desde_ya == pytest.approx(f60.V65 / f52.V * f52.vpv(0.02), rel=1e-12)


@pytest.mark.parametrize("i", [0.0, 0.02])
def test_a10_convencion_mensual(ctx, i):
    """A10: con i = 0 y supervivencia lineal, ä^(12) = ä − 11/24 · (1 − p_final); las cotizaciones mensuales reparten el año
    en doce pagos (suma igual a la anual con i = 0); a un tipo positivo, valen menos a la edad R que las anuales al inicio."""
    q = ctx.mort.cohorte("hombres", 1961, 25)
    p = m.supervivencia(q, 65)
    if i == 0.0:
        assert m.anualidad_mensual(q, 65, 0.0) == pytest.approx(m.anualidad(q, 65, 0.0) - 11 / 24 * (1 - p[-1]), rel=1e-12)
        C = {t: 1000.0 for t in range(25, 65)}
        assert m.vc_jub_mensual(C, 65, 0.0) == pytest.approx(m.vc_jub(C, 65, 0.0), rel=1e-12)
    else:
        C = {t: 1000.0 for t in range(25, 65)}
        assert m.vc_jub_mensual(C, 65, i) < m.vc_jub(C, 65, i)
        assert m.anualidad_mensual(q, 65, i) < m.anualidad(q, 65, i)


def test_a10_contraste_con_variantes(ctx):
    """A10: el contraste con el tema 9 se hace con la mortalidad INE 2020 de periodo (alta a los 30 en 1986, jubilación a los
    67 en 2023) y las variantes del contraste son una a una; la de «antes» reproduce las salidas de M7 previas a la consulta."""
    with tempfile.TemporaryDirectory() as tmp:
        antes = m.preparar(d=m.DatosM7.cargar(con_1986_1999=False), carpeta=Path(tmp))
        t9 = m.contraste_tema9(ctx, antes)
    assert m.PERSONA_TEMA9.edad_alta == 30 and m.PERSONA_TEMA9.anio_alta == 1986 and m.PERSONA_TEMA9.anio_jub == 2023
    base = t9[t9.variante.str.startswith("0 ·")].set_index(["persona", "sexo"])
    # valores del contraste de M7 antes de la consulta (m7_contraste_tema9.csv de la versión 1)
    assert base.loc[("A", "hombres"), "tir_apriori"] == pytest.approx(0.02175408923, abs=1e-9)
    assert base.loc[("C", "mujeres"), "tir_jub"] == pytest.approx(0.02868328081, abs=1e-9)
    # con A1 (tipo imputable menor que el 18,5 %) la TIR sube; las cotizaciones reales de 1986-1999 la bajan (RA3: ya no hay
    # variante de pagos mensuales en el contraste: el tema 9 usa pagos anuales)
    assert not t9.variante.str.contains("mensual").any()
    v = {k: g.set_index(["persona", "sexo"]) for k, g in t9.groupby(t9.variante.str[0])}
    for clave in base.index:
        assert v["2"].loc[clave, "tir_apriori"] > base.loc[clave, "tir_apriori"]
        assert v["3"].loc[clave, "tir_apriori"] > v["1"].loc[clave, "tir_apriori"]  # A9 + A1 frente a solo A9
        # la persona B (base media, entre la mínima y la máxima) no cambia con las series de bases mínima y máxima de 1986-1999
        if clave[0] == "B":
            assert v["1"].loc[clave, "tir_apriori"] == pytest.approx(base.loc[clave, "tir_apriori"], abs=1e-12)
        else:
            assert v["1"].loc[clave, "tir_apriori"] < base.loc[clave, "tir_apriori"]


# ------------------------------------------------------------------------------------------------
# RA3 · prueba de la TIR nominal con la configuración del tema 9 (consulta del 10-dic-2026)
# ------------------------------------------------------------------------------------------------
# Tolerancia fijada ANTES de calcular y escrita también en docs/DISCREPANCIAS.md; no se modifica para cuadrar.
TOLERANCIA_TIR_NOMINAL_PP = 0.05


def test_tolerancia_de_la_prueba_nominal_no_se_toca():
    assert TOLERANCIA_TIR_NOMINAL_PP == 0.05
    assert m.TOLERANCIA_TIR_NOMINAL_PP == TOLERANCIA_TIR_NOMINAL_PP


@pytest.fixture(scope="module")
def nominal(ctx):
    return m.contraste_nominal_tema9(ctx)


def test_nominal_tabla_del_tema_confirmada():
    """Diapositivas 62-67 del tema 9 (respuesta del 10-dic-2026): nominal y real de las seis celdas y su deflactor (1 + nom)/(1 + real) − 1."""
    assert len(m.TEMA9) == 6
    for caso, (pid, s, na, ra, nj, rj, ts) in m.TEMA9.items():
        for nom, real in ((na, ra), (nj, rj)):
            assert 0.0219 - 1e-4 <= m.deflactor_implicito(nom, real) <= 0.0221 + 1e-4, caso  # tasa única de ~2,2 % (hipótesis del autor)
    assert m.TEMA9["E-3"][2:] == (0.0561, 0.0334, 0.0581, 0.0353, 0.7251)
    assert m.TEMA9["E-2"][2:] == (0.0458, 0.0234, 0.0503, 0.0276, 0.8622)
    assert m.IPC_PREVISTO_TEMA9 == 0.0154


def test_nominal_cotizaciones_nominales_son_las_reales_sin_deflactar(ctx):
    """C nominal × IPC(2026)/IPC(año) = C real de M7 (con el mismo tipo) en los años con IPC; así la prueba nominal y la real usan los
    mismos flujos y solo cambia la conversión."""
    d, per = ctx.d, m.PERSONA_TEMA9
    for pid in ("A", "B", "C"):
        nom = m.cotizaciones_nominales(d, pid, per)
        real = m.cotizaciones(d, pid, per, "imputable", False)
        for e in per.edades():
            anio = per.nacimiento + e
            if anio >= min(d.ipc_anual):
                assert nom[e] * d.deflactor(anio) == pytest.approx(real[e], rel=1e-12), (pid, anio)


def test_nominal_pension_crece_al_ipc_previsto(ctx):
    """Con g = 1,54 %, VP(i) = P · ä al tipo (1 + i)/(1 + g) − 1; con g = 0 no cambia nada; la TIR anula VP − VC."""
    f, _ = m.flujos_nominales_tema9(ctx, "A", "hombres")
    r = (1.03) / (1 + m.IPC_PREVISTO_TEMA9) - 1
    assert f.vp(0.03) == pytest.approx(f.P * m.anualidad(f.q, f.R, r), rel=1e-12)
    g0 = replace(f, g=0.0)
    assert g0.vp(0.03) == pytest.approx(f.P * m.anualidad(f.q, f.R, 0.03), rel=1e-12)
    assert f.vp(f.tir_j()) == pytest.approx(f.vcj(f.tir_j()), rel=1e-9)
    assert f.vp(f.tir_a()) == pytest.approx(f.vca(f.tir_a()), rel=1e-9)
    assert f.tir_a() < f.tir_j()


def test_nominal_resultado_de_la_prueba(nominal):
    """Resultado de la prueba con la tolerancia fijada antes de calcular (±0,05 puntos): 5 de las 8 comparaciones de base mínima y
    máxima quedan dentro y 3 fuera (la mayor diferencia, 0,06 puntos, en la persona A). La regla de la respuesta del 10-dic-2026 deja
    la confianza de M7 en «baja». Si cambian los datos y el resultado, hay que revisar docs/DISCREPANCIAS.md y este test."""
    ext = nominal[nominal.persona.isin(["A", "C"])]
    assert len(ext) == 8
    assert (ext.dentro_de_tolerancia == "si").sum() == 5
    assert set(ext[ext.dentro_de_tolerancia == "no"].persona) == {"A"}
    assert ext.dif_nominal_pp.abs().max() < 0.07 and ext.dif_nominal_pp.abs().max() > m.TOLERANCIA_TIR_NOMINAL_PP
    assert (ext[ext.persona == "C"].dif_nominal_pp.abs() < m.TOLERANCIA_TIR_NOMINAL_PP).all()
    assert m.confianza_m7(nominal) == "baja"
    assert (nominal[nominal.persona == "B"].dentro_de_tolerancia == "no aplica").all()
    # la regla de decisión no depende del orden ni se ablanda: con una sola comparación fuera, «baja»
    forzado = nominal.copy()
    forzado["dentro_de_tolerancia"] = np.where(forzado.persona.isin(["A", "C"]), "si", forzado.dentro_de_tolerancia)
    assert m.confianza_m7(forzado) == "media"
    forzado.loc[forzado.index[0], "dentro_de_tolerancia"] = "no"
    assert m.confianza_m7(forzado) == "baja"


def test_nominal_deflactor_implicito(nominal):
    """El deflactor implícito de M7 con la pensión en euros de 2023 (la comparación de la fase RA2: 2,47-2,55 %) baja al 2,20-2,25 % con la
    pensión en euros de 2026 y coincide con el del tema (2,19-2,21 %): la diferencia de la TIR real era la conversión de unidades de la
    pensión de 2023 en el contraste de M7, no una tasa del tema."""
    assert nominal.deflactor_implicito_tema.between(0.0218, 0.0222).all()
    assert nominal.deflactor_implicito_m7_pension_2023.between(0.0249, 0.0256).all()  # RD: con el IPC de 1986-1991
    assert nominal.deflactor_implicito_m7_pension_2026.between(0.0221, 0.0226).all()  # RD: con el IPC de 1986-1991
    assert (nominal.dif_real_pension_2026_pp.abs() < 0.07).all()  # RD: con el IPC de 1986-1991 (antes < 0,03)
    assert (nominal.dif_real_pension_2023_pp.abs() > 0.2).all()


def test_nominal_pension_a_euros_2026(ctx):
    assert m.pension_a_euros_2026(ctx.d, m.PERSONA_1961) == pytest.approx(1.0, abs=1e-12)
    assert m.pension_a_euros_2026(ctx.d, m.PERSONA_TEMA9) == pytest.approx(ctx.d.ipc_anual[2026] / ctx.d.ipc_anual[2023], rel=1e-12)


def test_nominal_ts_persona_c_cuadra_y_a_no(nominal):
    """La Ts de la base máxima cuadra con la del tema (86,22 %); la de la mínima no: 70,64 % frente a 72,51 %."""
    c = nominal[nominal.caso == "E-1"].iloc[0]
    a = nominal[nominal.caso == "E-3"].iloc[0]
    assert c.ts_m7 == pytest.approx(c.ts_tema, abs=1.5e-4)  # 86,21 % frente a 86,22 %: la Ts del tema viene a dos decimales
    assert c.pension_mensual_m7 == pytest.approx(c.pension_mensual_implicita_tema, abs=0.5)
    assert a.ts_tema - a.ts_m7 == pytest.approx(0.0187, abs=5e-4)
    assert a.pension_mensual_implicita_tema == pytest.approx(725.12, abs=0.01)
    assert a.pension_mensual_m7 == pytest.approx(706.43, abs=0.01)


def test_diagnostico_persona_a(ctx):
    """La causa de la diferencia de pensión de la persona A no es el complemento (+10,9 %) ni las lagunas (carrera continua); la lectura
    anual de la actualización con el IPC medio de 2021 queda a 0,1 % del tema y la de 2020 reproduce M7 con otra granularidad."""
    dg = m.diagnostico_pension_persona_a(ctx).set_index("lectura")
    pm7 = float(ctx.motor["tema9-A-hombre-sola"]["pension_mensual_sin_minimos"])
    assert dg.pension_mensual.iloc[0] == pytest.approx(725.12, abs=0.01)
    assert dg[dg.index.str.startswith("M7:")].pension_mensual.iloc[0] == pytest.approx(pm7, abs=1e-9)
    assert dg[dg.index.str.contains("medio anual de 2021")].dif_con_tema_pct.iloc[0] == pytest.approx(-0.084, abs=0.01)
    assert abs(dg[dg.index.str.contains("medio anual de 2020")].dif_con_m7_pct.iloc[0]) < 0.25
    assert dg[dg.index.str.startswith("complemento")].dif_con_m7_pct.iloc[0] > 10
    # sin lagunas: 25 años completos de base mínima en la ventana
    assert all(y in ctx.d.base_min for y in range(1998, 2023))


# ------------------------------------------------------------------------------------------------
# Fase RD: IPC 1986-1991, contraste con el FdEA publicado, diagnóstico del tipo imputable, LE65 publicada
# ------------------------------------------------------------------------------------------------
def test_rd_contraste_fdea_publicado(ctx):
    """A7: con el 2,24 % en las cotizaciones y el 1,22 % en las pensiones, la persona B (40 años, 65 años, base media) queda en el
    orden de magnitud del 1,69 del IAE (2025) y del 1,72 de Devesa et al. (2025); con el 2,24 % en los dos lados, el MWR baja."""
    c = m.contraste_fdea_publicado(ctx)
    assert len(c) == 9
    b = c[(c.persona == "B") & c.sexo.str.startswith("media")].iloc[0]
    assert 1.6 < b.fdea_a_la_jubilacion_dos_tipos < 1.85
    assert (c.fdea_a_la_jubilacion_dos_tipos >= c.fdea_a_priori_dos_tipos).all()
    assert (c.fdea_a_la_jubilacion_dos_tipos > c.fdea_a_la_jubilacion_2_24_en_ambos).all()
    # identidad: con el mismo tipo en los dos lados, el cociente es el MWR de la TIR... y vale 1 en la TIR
    f, _ = m.flujos_persona(ctx, m.PERSONA_1961, "B", "hombres", "ine_cohorte", False, "imputable", False)
    assert f.vp(f.tir_j()) / f.vcj(f.tir_j()) == pytest.approx(1.0, abs=1e-9)


def test_rd_diagnostico_tipo_tema9(ctx):
    """Paso 3: el escenario 1 reproduce la TIR nominal de la prueba de RA3; con el tipo constante del tema la TIR baja
    (más cotización) y con el tipo escalado a su media también; el tipo medio ponderado del escenario 3 es el del tema."""
    dg = m.diagnostico_tipo_tema9(ctx)
    nom = pd.read_csv(AQUI / "m7_contraste_tema9_nominal.csv")
    for r in nom[nom.persona.isin(["A", "C"])].itertuples():
        x = dg[(dg.persona == r.persona) & (dg.sexo == r.sexo) & (dg.medida == r.medida) & dg.escenario.str.startswith("1 ")].iloc[0]
        assert x.tir_nominal_m7 == pytest.approx(r.tir_nominal_m7, abs=1e-9)
    e1 = dg[dg.escenario.str.startswith("1 ")]
    e2 = dg[dg.escenario.str.startswith("2 ")]
    e3 = dg[dg.escenario.str.startswith("3 ")]
    assert (e2.tir_nominal_m7.to_numpy() < e1.tir_nominal_m7.to_numpy()).all()
    assert (e3.tir_nominal_m7.to_numpy() < e1.tir_nominal_m7.to_numpy()).all()
    for pid, t in m.TIPO_MEDIO_TEMA9.items():
        assert np.allclose(e3[e3.persona == pid].tipo_medio_ponderado, t, atol=1e-9)
        assert np.allclose(e2[e2.persona == pid].tipo_medio_ponderado, t, atol=1e-9)


def test_rd_comparacion_le65_publicada(ctx):
    c = m.comparacion_le65_publicada(ctx)
    ine = c.iloc[0].e65_m7
    ks = c[c.k.notna() & (c.k < 1)]
    assert (ks.e65_m7 > ine).all()  # k < 1 alarga la vida a partir de los 65 años
    assert set(c.dentro_del_intervalo_95.dropna()) <= {"si", "no"}


# ================================================================================================
# M7b · Cohorte prospectiva de 2001 («prioridad 2» de la especificación, sección 4)
# ================================================================================================
@pytest.fixture(scope="module")
def ctx_b():
    return b.preparar_m7b(regenerar_motor=False)[0]


@pytest.fixture(scope="module")
def res_b(ctx_b):
    return b.recorrer_m7b(ctx_b)


def test_m7b_la_cohorte_de_1961_no_cambia(res_b):
    """Las salidas de M7 v1 (cohorte de 1961) se reproducen con el código de M7b: mismas filas que m7_resultados.csv."""
    v1 = pd.read_csv(AQUI / "m7_resultados.csv")
    nuevo = res_b[(res_b.cohorte == 1961) & (res_b.mei == "no")].reset_index(drop=True)
    assert len(nuevo) == len(v1) == 144
    claves = ["persona", "sexo", "mortalidad", "viudedad", "tipo_cotizacion", "complemento_minimos"]
    unido = v1.merge(nuevo, on=claves, suffixes=("_v1", "_b"), validate="one_to_one")
    assert len(unido) == 144
    for col in [c for c in v1.columns if c not in claves and v1[c].dtype.kind == "f"]:
        assert np.allclose(unido[f"{col}_v1"], unido[f"{col}_b"], rtol=1e-8, atol=1e-8), col


def test_m7b_recorrido_completo(res_b):
    assert len(res_b) == 2 * 3 * 2 * 3 * 2 * 2 * 2 * 2
    assert set(res_b.cohorte) == {1961, 2001} and set(res_b.mei) == {"no", "si"}
    assert not res_b[[c for c in res_b.columns if c.startswith(("mwr", "tir", "vc", "vp", "pension_equiv"))]].isna().any().any()
    r = res_b[res_b.cohorte == 2001]
    assert set(r.edad_alta) == {25} and set(r.edad_jubilacion) == {65} and set(r.anios_cotizados) == {40}


def test_m7b_persona_y_edad_ordinaria():
    """Nacido el 1-1-2001, alta el 1-1-2026 a los 25, jubilación el 1-1-2066 a los 65; con 40 años cotizados (480 meses) cumple la
    carrera de la DT 7.ª (el último valor de data/parametros) y 65 años es su edad ordinaria."""
    p = b.PERSONA_2001
    assert (p.nacimiento, p.anio_alta, p.anio_jub, p.anios) == (2001, 2026, 2066, 40)
    d = m.DatosM7.cargar()
    assert 12 * p.anios >= m._valor_en(d.carrera65, p.anio_jub)
    assert 12 * p.anios == 480


def test_m7b_motor_dice_jubilacion_ordinaria_a_los_65(ctx_b):
    for pid in m.PERSONAS:
        for sexo in ("hombre", "mujer"):
            mo = ctx_b.motor[f"c2001-{pid}-{sexo}-sola"]
            assert mo["cumple_requisitos"] == "true" and mo["estado"] in ("contributiva", "maxima")
            assert int(mo["meses_cotizados"]) == 480 and float(mo["porcentaje"]) == 100.0


def test_m7b_entrada_del_motor_y_parametros_al_dia(ctx_b):
    guardada = json.loads((AQUI / "m7b_motor_entrada.json").read_text(encoding="utf-8"))
    nueva = m.casos_motor(ctx_b.d, [b.PERSONA_2001])
    assert guardada == json.loads(json.dumps(nueva))
    assert all(c["escenarioIpc"] == b.IPC_BASE for c in nueva)
    # las carreras de 1961 no llevan escenario: el motor las calcula como siempre
    assert all("escenarioIpc" not in c for c in m.casos_motor(ctx_b.d, [m.PERSONA_1961]))


@pytest.mark.skipif(shutil.which("npx") is None, reason="sin Node: no se puede ejecutar el motor")
def test_m7b_motor_y_parametros_reproducibles(ctx_b, tmp_path):
    b.ejecutar_parametros_futuros(b.IPC_BASE, b.ANIO_FIN_PARAMETROS, tmp_path / "p.json")
    assert (tmp_path / "p.json").read_text() == b.FICHERO_PARAMETROS.read_text()
    m.ejecutar_motor(m.casos_motor(ctx_b.d, [b.PERSONA_2001]), tmp_path / "e.json", tmp_path / "s.csv")
    assert (tmp_path / "s.csv").read_text() == b.FICHERO_MOTOR_SALIDA.read_text()
    # el motor sin escenario sigue dando las pensiones de 1961 de siempre
    m.ejecutar_motor(m.casos_motor(ctx_b.d, [m.PERSONA_1961]), tmp_path / "e1.json", tmp_path / "s1.csv")
    guardado = (AQUI / "m7_pension_inicial_motor.csv").read_text().splitlines()
    nuevo = (tmp_path / "s1.csv").read_text().splitlines()
    assert [f for f in guardado if f.startswith("c1961")] == [f for f in nuevo if f.startswith("c1961")]


def test_m7b_proyeccion_de_las_bases(ctx_b):
    d, f = ctx_b.d, ctx_b.d.futuro
    assert (f.g, f.ipc) == (0.01, 0.02)  # escenario base de M2 a M4 (m4-escenarios.json)
    # mínima y media crecen con g en términos reales; la máxima, según el motor (DT 38.ª)
    for pid in "AB":
        a, z = m.base_real(d, pid, 2026, 25), m.base_real(d, pid, 2036, 35)
        if pid == "A":
            assert z / a == pytest.approx(1.01 ** 10, rel=1e-12)
    assert m.base_real(d, "A", 2026, 25) == pytest.approx(d.base_min[2026], rel=1e-12)
    assert m.base_real(d, "C", 2026, 25) == pytest.approx(d.base_max[2026], rel=1e-12)
    # DT 38.ª: +1,2 puntos sobre el IPC hasta 2050 y después solo el IPC: real constante desde 2050
    assert m.base_real(d, "C", 2050, 49) > m.base_real(d, "C", 2030, 29)
    assert m.base_real(d, "C", 2065, 64) == pytest.approx(m.base_real(d, "C", 2050, 49), rel=1e-12)
    # la base de B nunca sale del intervalo [mínima, máxima]
    for y in range(2026, 2066):
        e = y - 2001
        assert m.base_real(d, "A", y, e) <= m.base_real(d, "B", y, e) <= m.base_real(d, "C", y, e)
    # euros de 2026: IPC del escenario
    assert d.deflactor(2066) == pytest.approx(1.02 ** -40, rel=1e-14)
    assert m.base_nominal(d, "A", 2066 - 1, 64) == pytest.approx(m.base_real(d, "A", 2065, 64) * 1.02 ** 39, rel=1e-12)
    # sin dato de 2026 en adelante no se inventa nada: los años observados no cambian
    assert m.base_real(d, "B", 2025, 64) == m.base_real(m.DatosM7.cargar(), "B", 2025, 64)


def test_m7b_tipos_constantes_y_mei(ctx_b):
    d = ctx_b.d
    assert d.tipo_total(2060) == d.tipo_total(2026)  # tipo total del último año con dato, constante
    assert d.tipo_imputable(2060) == pytest.approx(d.tipo_total(2026) * d.ratio_jub[2025], rel=1e-15)
    assert d.tipo_imputable(2025) == pytest.approx(d.tipo_total(2025) * d.ratio_jub[2025], rel=1e-15)
    # MEI de la DT 43.ª: 0,6 % en 2023, escala hasta 1,2 % en 2029, 1,2 % hasta 2050, después cero
    assert [d.tipo_mei(y) for y in (2022, 2023, 2026, 2029, 2030, 2050, 2051)] == pytest.approx(
        [0.0, 0.006, 0.009, 0.012, 0.012, 0.012, 0.0])
    # el MEI suma a las cotizaciones; en «imputable», solo la parte de jubilación
    per = b.PERSONA_2001
    sin = m.cotizaciones(d, "B", per, "total", False)
    con = m.cotizaciones(d, "B", per, "total", False, mei=True)
    assert con[30] / sin[30] == pytest.approx((d.tipo_total(2031) + 0.012) / d.tipo_total(2031), rel=1e-12)
    assert con[60] == sin[60]  # 2061: sin MEI
    imp = m.cotizaciones(d, "B", per, "imputable", False)
    impm = m.cotizaciones(d, "B", per, "imputable", False, mei=True)
    assert impm[30] / imp[30] == pytest.approx(1 + 0.012 / d.tipo_total(2031), rel=1e-12)  # (t·r + mei·r) / (t·r)


def _combinaciones_b():
    return [(p, s, mo, v, t, c, mei) for p in m.PERSONAS for s in m.SEXOS for mo in m.MORTALIDADES
            for v in (False, True) for t in m.TIPOS_COTIZACION for c in (False, True) for mei in (False, True)]


@pytest.mark.parametrize("comb", _combinaciones_b())
def test_m7b_propiedades(ctx_b, comb):
    """9.3 sobre la cohorte de 2001: MWR(TIR) = 1, a priori ≤ a la jubilación, MWR decrece con i, cotizaciones × 2 → MWR / 2."""
    p, s, mo, v, t, c, mei = comb
    f, _ = m.flujos_persona(ctx_b, b.PERSONA_2001, p, s, mo, v, t, c, mei=mei)
    tj, ta = f.tir_j(), f.tir_a()
    assert f.mwr_j(tj) == pytest.approx(1, abs=1e-9) and f.mwr_a(ta) == pytest.approx(1, abs=1e-9)
    assert ta <= tj
    for i in m.TIPOS_DESCUENTO:
        assert f.mwr_a(i) <= f.mwr_j(i)
    for g in (f.mwr_j, f.mwr_a):
        vals = [g(i) for i in (-0.02, 0.0, 0.01, 0.02, 0.03, 0.05)]
        assert all(x > y for x, y in zip(vals, vals[1:]))
    f2, _ = m.flujos_persona(ctx_b, b.PERSONA_2001, p, s, mo, v, t, c, mult=2.0, mei=mei)
    assert f2.mwr_j(0.02) == pytest.approx(f.mwr_j(0.02) / 2, rel=1e-14)
    assert f.P > 0 and all(x > 0 for x in f.C.values())


@pytest.mark.parametrize("s", m.SEXOS)
def test_m7b_persona_c_pension_maxima_de_2066(ctx_b, s):
    """6. Persona C: pensión inicial = pensión máxima de 2066 del motor (DT 39.ª) en euros de 2026, al céntimo."""
    d = ctx_b.d
    f, info = m.flujos_persona(ctx_b, b.PERSONA_2001, "C", s, "ine_cohorte", False, "total", False)
    esperado = d.futuro.pension_maxima_nominal[2066] * d.deflactor(2066)
    assert info["pension_mensual"] == pytest.approx(esperado, abs=0.005)
    assert info["pension_mensual_sin_tope"] > esperado
    assert ctx_b.motor["c2001-C-" + ("hombre" if s == "hombres" else "mujer") + "-sola"]["estado"] == "maxima"


def test_m7b_pension_maxima_de_2066_es_la_dt39(ctx_b):
    """La pensión máxima de 2066 sale de la lectura por defecto del motor: 2026 con +IPC +0,115 puntos hasta 2050, la tabla de la
    DT 39.ª.4 hasta 2065 y el IPC en 2066 (se comprueba el último paso y el crecimiento de 2050 a 2065)."""
    pm = ctx_b.d.futuro.pension_maxima_nominal
    assert pm[2066] == pytest.approx(pm[2065] * 1.02, rel=1e-12)
    assert pm[2065] / pm[2050] > 1.02 ** 15  # la tabla de la DT 39.ª.4 suma incrementos por encima del IPC
    pf = json.loads(b.FICHERO_PARAMETROS.read_text(encoding="utf-8"))
    assert pf["lecturas"] == {"baseMaxima": "compuesto", "pensionMaxima": "compuesto", "maximaDesde2051": "incremento-acumulado"}


@pytest.mark.parametrize("pid", m.PERSONAS)
def test_m7b_mujer_mayor_que_hombre_y_viudedad(ctx_b, pid):
    for t in m.TIPOS_COTIZACION:
        fh, _ = m.flujos_persona(ctx_b, b.PERSONA_2001, pid, "hombres", "ine_cohorte", False, t, False)
        fm, _ = m.flujos_persona(ctx_b, b.PERSONA_2001, pid, "mujeres", "ine_cohorte", False, t, False)
        assert fh.C == fm.C and fm.mwr_j(0.02) > fh.mwr_j(0.02) and fm.mwr_a(0.02) > fh.mwr_a(0.02)
        f1, _ = m.flujos_persona(ctx_b, b.PERSONA_2001, pid, "hombres", "ine_cohorte", True, t, False)
        assert f1.vpv(0.02) > 0 and f1.V <= 14 * ctx_b.d.pension_maxima_real(2066) + 1e-9


def test_m7b_mei_baja_las_medidas(res_b):
    """La variante con MEI cuesta más: baja MWR y TIR, mucho más en 2001 (25 años de MEI) que en 1961 (3 años)."""
    base = res_b[(res_b.mortalidad == "ine_cohorte") & (res_b.viudedad == "no") & (res_b.complemento_minimos == "sin")]
    for (c, pid, s, t), g in base.groupby(["cohorte", "persona", "sexo", "tipo_cotizacion"]):
        sin, con = g[g.mei == "no"].iloc[0], g[g.mei == "si"].iloc[0]
        assert con.cotizado_total > sin.cotizado_total
        assert con.mwr_jub_2 < sin.mwr_jub_2 and con.tir_jub < sin.tir_jub and con.tir_apriori < sin.tir_apriori
        assert con.pension_mensual == sin.pension_mensual  # el MEI no entra en la pensión (art. 127 bis)
    dif = {c: (g[g.mei == "no"].tir_jub.to_numpy() - g[g.mei == "si"].tir_jub.to_numpy()).max()
           for c, g in base[base.tipo_cotizacion == "total"].groupby("cohorte")}
    assert dif[1961] < 0.0002 and dif[2001] > 4 * dif[1961]


def test_m7b_coherencia_con_la_cohorte_de_1961(res_b):
    """El cociente de la cohorte de 2001 no es un artefacto de la unidad: pensión y cotizaciones están en euros de 2026."""
    r = principal_b(res_b)
    p61 = r[(r.cohorte == 1961) & (r.persona == "C")].pension_mensual.iloc[0]
    p01 = r[(r.cohorte == 2001) & (r.persona == "C")].pension_mensual.iloc[0]
    assert 1.1 < p01 / p61 < 1.3  # la pensión máxima real crece (DT 39.ª) entre 2026 y 2066
    assert (r[r.cohorte == 2001].e_R.to_numpy() > r[r.cohorte == 1961].e_R.to_numpy()).all()  # más esperanza de vida a los 65


def principal_b(res):
    return b.principal(res)


def test_m7b_sensibilidad_a_g():
    s = pd.read_csv(AQUI / "m7b_sensibilidad_g.csv")
    assert set(s.g) == {0.0, 0.01, 0.02} and len(s) == 3 * 3 * 2 * 2
    for (pid, sexo, t), grp in s.groupby(["persona", "sexo", "tipo_cotizacion"]):
        grp = grp.sort_values("g")
        if pid == "C":  # el tope manda: la pensión máxima no depende de g
            assert grp.pension_mensual.nunique() == 1
        else:
            assert grp.pension_mensual.is_monotonic_increasing and grp.pension_mensual.nunique() == 3
    # g = 1 % es el escenario base y coincide con la medida principal
    res = pd.read_csv(AQUI / "m7b_resultados.csv")
    base = b.principal(res)
    base = base[base.cohorte == 2001]
    for _, r in s[s.g == 0.01].iterrows():
        x = base[(base.persona == r.persona) & (base.sexo == r.sexo) & (base.tipo_cotizacion == r.tipo_cotizacion)].iloc[0]
        assert x.tir_jub == pytest.approx(r.tir_jub, abs=1e-9) and x.mwr_jub_2 == pytest.approx(r.mwr_jub_2, abs=1e-9)


# ------------------------------------------------------------------------------------------------
# Concordancia con M5 v2 (9.4: la que quedó omitida en la fase M7)
# ------------------------------------------------------------------------------------------------
@pytest.fixture(scope="module")
def conc():
    return pd.read_csv(AQUI / "m7b_concordancia_m5.csv")


@pytest.mark.skipif(shutil.which("npx") is None, reason="sin Node: no se puede ejecutar el motor")
def test_m7b_concordancia_m5_reproducible(conc, tmp_path):
    nueva = b.concordancia_m5(carpeta=tmp_path)
    pd.testing.assert_frame_equal(nueva, conc, check_exact=False, rtol=1e-9)


@pytest.mark.parametrize("rel", [0.5, 1.0])
def test_m7b_concordancia_m5_sin_topes(conc, rel):
    """Misma carrera, mismas reglas: la pensión inicial y las dos tasas de reposición coinciden con M5 v2 a 1e-9 (relativa)."""
    r = conc[conc.rel == rel].iloc[0]
    assert r.estado_m5 == r.estado_motor == "contributiva"
    assert r.pension_anual_motor == pytest.approx(r.pension_anual_m5, rel=1e-9)
    assert r.base_reguladora_motor == pytest.approx(r.base_reguladora_m5, rel=1e-9)
    assert r.rr_ultimo_salario_motor == pytest.approx(r.rr_ultimo_salario_m5, rel=1e-9)
    assert r.rr_salario_medio_motor == pytest.approx(r.rr_salario_medio_m5, rel=1e-9)


@pytest.mark.parametrize("rel", [1.5, 3.0])
def test_m7b_concordancia_m5_con_pension_maxima_la_diferencia_es_la_dt39(conc, ctx_b, rel):
    """Con la pensión máxima activa, M5 v2 y el motor difieren, y solo por la DT 39.ª tras 2050: M5 v2 sigue sumando 0,115 puntos
    al IPC y el motor aplica la tabla de la DT 39.ª.4 (2051-2065) y después el IPC. Se comprueba que el motor da exactamente su pensión
    máxima de 2066 y M5 v2 la que sale de repetir los incrementos de 2026-2050 (misma regla de M5 sobre la serie de /data)."""
    r = conc[conc.rel == rel].iloc[0]
    assert r.estado_m5 == r.estado_motor == "maxima"
    assert r.pension_anual_motor == pytest.approx(14 * ctx_b.d.futuro.pension_maxima_nominal[2066], rel=1e-9)
    p5 = b.ParamsV2.desde_repo(m.RAIZ / "parametros")
    from m5_v1 import _proyecta
    assert r.pension_anual_m5 == pytest.approx(14 * _proyecta(p5.pension_max, p5.inc_pension_max, 0.02, 2066), rel=1e-9)
    assert r.diferencia_relativa > 0.1  # el motor, con la tabla de la DT 39.ª.4, da una pensión máxima mayor que M5 v2


def test_m7b_pension_de_m7b_equivale_a_la_de_m5_en_la_regla():
    """Misma regla, no solo el mismo número: las bases de B de M7b, pasadas a salario relativo, dan el mismo porcentaje y la
    misma edad que M5 v2 para la misma carrera (480 meses, 100 %, 65 años)."""
    p5 = b.ParamsV2.desde_repo(m.RAIZ / "parametros")
    r5 = b.simular_m5(1.0, 0.01, 25, 2066, p5, ipc=0.02, minima=False)
    assert (r5["meses_cotizados"], r5["porcentaje"], r5["edad_jubilacion"]) == (480, 100.0, 65.0)
    mo = m.leer_motor(b.FICHERO_MOTOR_SALIDA)["c2001-B-hombre-sola"]
    assert (int(mo["meses_cotizados"]), float(mo["porcentaje"])) == (480, 100.0)


def test_m7b_salidas_escritas():
    assert len(pd.read_csv(AQUI / "m7b_resultados.csv")) == 576
    assert len(pd.read_csv(AQUI / "m7b_resumen.csv")) == 12
    assert len(pd.read_csv(AQUI / "m7b_carrera_2001.csv")) == 3 * 40
    leeme = (AQUI / "LEEME_m7b.txt").read_text(encoding="utf-8")
    for texto in ("CONFIANZA: baja", "(g): 1 %", "IPC del escenario: 2 %", "Tipo imputable a jubilación", "MEI (variante",
                  "Edad de jubilación: 65 años", "Commit del repositorio en la ejecución: "):
        assert texto in leeme, texto
