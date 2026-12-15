"""Pruebas de la salida m7_no_cotizado.csv (fase RN): dinero no cotizado frente a la pensión no contributiva.

Uso: python -m pytest -q test_m7_no_cotizado.py   (desde modelos/m7; no necesita el motor)
"""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

import m7_cobrado_cotizado as m
import m7_no_cotizado as nc

AQUI = m.AQUI


@pytest.fixture(scope="module")
def salida() -> pd.DataFrame:
    return pd.read_csv(AQUI / "m7_no_cotizado.csv")


@pytest.fixture(scope="module")
def resultados() -> pd.DataFrame:
    return pd.read_csv(AQUI / "m7_resultados.csv")


@pytest.fixture(scope="module")
def pnc() -> dict:
    return nc.importe_pnc()


def fila(s: pd.DataFrame, persona: str, sexo: str, tipo: str, descuento: int) -> pd.Series:
    r = s[(s.persona == persona) & (s.sexo == sexo) & (s.tipo_cotizacion == tipo) & (s.descuento == descuento)]
    assert len(r) == 1
    return r.iloc[0]


def test_treinta_y_seis_filas_sin_repetir(salida):
    assert len(salida) == 36
    clave = salida[["persona", "sexo", "tipo_cotizacion", "descuento"]].drop_duplicates()
    assert len(clave) == 36
    assert set(salida.cohorte) == {1961}
    assert set(salida.descuento) == {0, 1, 2}


def test_no_cotizado_es_cobrado_menos_cotizado_de_m7(salida, resultados):
    """Cada fila sale de m7_resultados.csv (mortalidad de la generación, sin viudedad ni complemento)."""
    base = resultados[(resultados.mortalidad == "ine_cohorte") & (resultados.viudedad == "no") & (resultados.complemento_minimos == "sin")]
    for _, f in salida.iterrows():
        r = base[(base.persona == f.persona) & (base.sexo == f.sexo) & (base.tipo_cotizacion == f.tipo_cotizacion)]
        assert len(r) == 1
        r = r.iloc[0]
        assert f.cobrado == pytest.approx(r[f"vp_jub_{f.descuento}"], rel=1e-9)
        assert f.cotizado == pytest.approx(r[f"vc_jub_{f.descuento}"], rel=1e-9)
        assert f.no_cotizado == pytest.approx(f.cobrado - f.cotizado, rel=1e-9, abs=1e-3)
        assert f.cobrado_por_euro_cotizado == pytest.approx(f.cobrado / f.cotizado, rel=1e-8)
        assert f.pension_mensual == pytest.approx(r["pension_mensual"], rel=1e-9)


def test_pnc_es_el_importe_de_2026_por_el_factor_de_renta_de_la_generacion(salida, pnc):
    """Recalcula ä_65 desde la mortalidad de la generación, independiente del CSV de M7."""
    d = m.DatosM7.cargar()
    mort = m.Mortalidad(d.m1)
    per = m.PERSONA_1961
    assert pnc["value"] == 8803.2 and per.edad_jub == 65
    for _, f in salida.iterrows():
        q = mort.cohorte(f.sexo, per.nacimiento, per.edad_alta)
        a = m.anualidad(q, per.edad_jub, f.descuento / 100)
        assert f.factor_renta == pytest.approx(a, rel=1e-9)
        assert f.pnc_importe_anual == pnc["value"]
        assert f.pnc_valor_actual == pytest.approx(pnc["value"] * a, rel=1e-9)
        assert f.no_cotizado_menos_pnc == pytest.approx(f.no_cotizado - f.pnc_valor_actual, rel=1e-9, abs=1e-3)
        assert f.no_cotizado_sobre_pnc == pytest.approx(f.no_cotizado / f.pnc_valor_actual, rel=1e-9)


def test_cifras_de_comprobacion_previa_al_2_imputable(salida):
    """Persona C, 2 % real, tipo imputable: las del cálculo previo (la PNC difiere en menos de 5 euros por redondeo del factor)."""
    ch, cm = fila(salida, "C", "hombres", "imputable", 2), fila(salida, "C", "mujeres", "imputable", 2)
    assert ch.no_cotizado == pytest.approx(198_212, abs=1)
    assert cm.no_cotizado == pytest.approx(315_334, abs=1)
    assert ch.pnc_valor_actual == pytest.approx(151_282, abs=5)
    assert cm.pnc_valor_actual == pytest.approx(173_204, abs=5)


def test_la_pension_maxima_recibe_mas_no_cotizado_que_la_pnc_con_el_tipo_imputable(salida):
    """Para los tres tipos de descuento y los dos sexos (lo que afirma la web)."""
    s = salida[(salida.persona == "C") & (salida.tipo_cotizacion == "imputable")]
    assert len(s) == 6 and (s.no_cotizado > s.pnc_valor_actual).all()


def test_por_euro_cotizado_la_pension_maxima_recibe_menos_que_la_base_minima(salida):
    for t in ("imputable", "total"):
        for sexo in m.SEXOS:
            for i in (0, 1, 2):
                assert fila(salida, "C", sexo, t, i).cobrado_por_euro_cotizado < fila(salida, "A", sexo, t, i).cobrado_por_euro_cotizado


def test_con_el_tipo_total_la_pension_maxima_no_recibe_no_cotizado_al_2(salida):
    """Al 2 % real, con todo el tipo de contingencias comunes, cotiza más de lo que cobra (a 0 y 1 % no ocurre: la web lo dice)."""
    for sexo in m.SEXOS:
        f = fila(salida, "C", sexo, "total", 2)
        assert f.no_cotizado < 0 and f.cobrado_por_euro_cotizado < 1
        for i in (0, 1):
            assert fila(salida, "C", sexo, "total", i).no_cotizado > 0


def test_la_base_minima_recibe_menos_que_la_pnc_en_todos_los_casos(salida):
    s = salida[salida.persona == "A"]
    assert (s.no_cotizado < s.pnc_valor_actual).all()


def test_el_leeme_no_tiene_cifras_distintas_del_csv(salida):
    texto = (AQUI / "LEEME_m7_no_cotizado.txt").read_text(encoding="utf-8")
    assert "36 filas" in texto and len(salida) == 36
    assert str(nc.importe_pnc()["value"]) in texto
    assert np.isfinite(salida.select_dtypes("number").to_numpy()).all()
