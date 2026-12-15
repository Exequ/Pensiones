"""M7 · Dinero no cotizado frente a la pensión no contributiva (fase RN).

Qué calcula, para la generación de 1961 (las tres personas tipo de M7, hombre y mujer, mortalidad INE de
la generación, sin viudedad ni complemento a mínimos), con la parte imputable a la jubilación y con el tipo
total de contingencias comunes, y con descuento real del 0, 1 y 2 %:

  importe no cotizado = valor actual de las pensiones de jubilación − valor actual de lo cotizado,
                        los dos a la edad de jubilación (columnas vp_jub_i y vc_jub_i de m7_resultados.csv).

Lo compara con el valor actual, a la misma edad, de una pensión no contributiva del importe íntegro de 2026
(data/parametros/pnc-importe-anual.json): el importe anual por el mismo factor de renta vitalicia prepagable
(ä_65) y la misma mortalidad de la generación que usa la persona tipo de su sexo. Quien cobra la pensión no
contributiva no ha cotizado nada: todo lo que cobra es dinero no cotizado.

No ejecuta el motor ni cambia ninguna salida de M7: lee `m7_resultados.csv` (solo lectura) y escribe
`m7_no_cotizado.csv`. Se ejecuta desde esta carpeta: `python m7_no_cotizado.py`.
"""
from __future__ import annotations

import json
import subprocess
import sys
from datetime import date
from pathlib import Path

import pandas as pd

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import m7_cobrado_cotizado as m7  # noqa: E402

SALIDA = AQUI / "m7_no_cotizado.csv"
LEEME = AQUI / "LEEME_m7_no_cotizado.txt"
ID_PNC = "pnc-importe-anual"
ANIO_PNC = "2026"  # importe íntegro de 2026: el año de los euros constantes de M7 (ANIO_REF)
TOLERANCIA_FACTOR = 1e-6  # el factor del CSV (vp / pensión anual) y el recalculado coinciden salvo el redondeo del CSV


def importe_pnc() -> dict:
    """Dato del importe anual íntegro de la PNC del año de referencia (data/parametros/pnc-importe-anual.json)."""
    archivo = json.loads((m7.RAIZ / "parametros" / f"{ID_PNC}.json").read_text(encoding="utf-8"))
    datos = [d for d in archivo["data"] if d["id"] == ANIO_PNC]
    if len(datos) != 1 or datos[0]["unit"] != "euros/año":
        raise SystemExit(f"{ID_PNC}.json: debe haber un único dato «{ANIO_PNC}» en euros/año")
    if int(ANIO_PNC) != m7.ANIO_REF:
        raise SystemExit("El año de la PNC debe ser el de los euros constantes de M7")
    return datos[0]


def factores(d: m7.DatosM7, nacimiento: int, edad_alta: int, edad_jub: int) -> dict[tuple[str, float], float]:
    """ä_R prepagable con la mortalidad INE de la generación, por sexo y tipo de descuento real."""
    mort = m7.Mortalidad(d.m1)
    return {
        (s, i): m7.anualidad(mort.cohorte(s, nacimiento, edad_alta), edad_jub, i)
        for s in m7.SEXOS for i in m7.TIPOS_DESCUENTO
    }


def calcular(resultados: pd.DataFrame, pnc: dict, fact: dict[tuple[str, float], float]) -> pd.DataFrame:
    """36 filas: persona × sexo × tipo de cotización × tipo de descuento (cohorte de M7, medida principal)."""
    base = resultados[
        (resultados.mortalidad == "ine_cohorte") & (resultados.viudedad == "no") & (resultados.complemento_minimos == "sin")
    ]
    filas = []
    for _, r in base.iterrows():
        for i in m7.TIPOS_DESCUENTO:
            n = int(round(i * 100))
            a = fact[(r["sexo"], i)]
            # El factor del CSV de M7 es el mismo: la pensión anual por ä_R da el valor actual de la jubilación.
            if abs(r[f"vp_jub_{n}"] / r["pension_anual"] - a) > TOLERANCIA_FACTOR * a:
                raise SystemExit(f"El factor de renta de {r['persona']} {r['sexo']} al {n} % no coincide con el de M7")
            cobrado, cotizado = float(r[f"vp_jub_{n}"]), float(r[f"vc_jub_{n}"])
            no_cotizado = cobrado - cotizado
            valor_pnc = pnc["value"] * a
            filas.append({
                "cohorte": int(r["cohorte"]),
                "persona": r["persona"],
                "sexo": r["sexo"],
                "tipo_cotizacion": r["tipo_cotizacion"],
                "descuento": n,
                "pension_mensual": float(r["pension_mensual"]),
                "estado_motor": r["estado_motor"],
                "factor_renta": a,
                "cobrado": cobrado,
                "cotizado": cotizado,
                "no_cotizado": no_cotizado,
                "cobrado_por_euro_cotizado": float(r[f"mwr_jub_{n}"]),
                "pnc_importe_anual": float(pnc["value"]),
                "pnc_valor_actual": valor_pnc,
                "no_cotizado_menos_pnc": no_cotizado - valor_pnc,
                "no_cotizado_sobre_pnc": no_cotizado / valor_pnc,
            })
    salida = pd.DataFrame(filas)
    orden = {p: k for k, p in enumerate(m7.PERSONAS)}
    salida = salida.assign(_p=salida.persona.map(orden), _s=salida.sexo.map({s: k for k, s in enumerate(m7.SEXOS)}),
                           _t=salida.tipo_cotizacion.map({t: k for k, t in enumerate(m7.TIPOS_COTIZACION)}))
    return salida.sort_values(["_p", "_s", "_t", "descuento"]).drop(columns=["_p", "_s", "_t"]).reset_index(drop=True)


def escribir_leeme(pnc: dict, fact: dict[tuple[str, float], float]) -> None:
    """LEEME de la ejecución: parámetros, definiciones y huellas de los ficheros usados (mismo formato que los de M7)."""
    commit = subprocess.run(["git", "-C", str(AQUI), "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    descuentos = ", ".join(f"{int(round(i * 100))}%" for i in m7.TIPOS_DESCUENTO)
    ficheros = [
        ("modelos/m7/m7_resultados.csv", AQUI / "m7_resultados.csv"),
        ("data/parametros/pnc-importe-anual.json", m7.RAIZ / "parametros" / f"{ID_PNC}.json"),
        ("data/demografia/mortalidad-ine.csv", m7.RAIZ / "demografia" / "mortalidad-ine.csv"),
        ("data/demografia/proyecciones-mortalidad.csv", m7.RAIZ / "demografia" / "proyecciones-mortalidad.csv"),
    ]
    lineas = [
        f"LEEME de la ejecución de M7 · no cotizado ({date.today().isoformat()})",
        "",
        f"Commit del repositorio en la ejecución: {commit} (más los cambios sin confirmar de la rama de la fase RN).",
        "Aplicación de M7 (m7_cobrado_cotizado.py, sin cambios en sus resultados) a una pregunta nueva: cuánto dinero no cotizado recibe cada persona tipo, frente a una pensión no contributiva.",
        "",
        "PARÁMETROS",
        "- Generación de 1961 (cohorte de M7), mortalidad INE de la generación, sin viudedad ni complemento a mínimos (las filas de la medida principal de m7_resultados.csv).",
        f"- Tipos de descuento reales: {descuentos} [CONSULTA S8].",
        "- Importe no cotizado = valor actual de las pensiones de jubilación − valor actual de lo cotizado, ambos a la edad de jubilación (vp_jub_i − vc_jub_i de m7_resultados.csv). Con el tipo imputable, lo cotizado es la parte del tipo de contingencias comunes imputada a la jubilación (reparto propio de M7, ninguna norma lo fija); con el tipo total, todo el tipo de contingencias comunes de empresa y trabajador.",
        f"- Pensión no contributiva: importe anual íntegro de {ANIO_PNC} ({pnc['value']} euros al año, 14 pagas; {pnc['source']['url']}), constante en euros de {m7.ANIO_REF}. Su valor actual a la edad de jubilación es ese importe por el mismo factor de renta vitalicia prepagable (ä) y la misma mortalidad de la generación que usa la persona tipo de su sexo. No se aplican requisitos de rentas, residencia ni grado de discapacidad: es el importe íntegro. Quien la cobra no ha cotizado nada, de modo que todo lo que cobra es dinero no cotizado.",
        "- Factor ä a la edad de jubilación (hombres, mujeres): "
        + "; ".join(f"{int(round(i * 100))}%: {fact[('hombres', i)]:.6f}, {fact[('mujeres', i)]:.6f}" for i in m7.TIPOS_DESCUENTO)
        + ".",
        "",
        "SALIDA: m7_no_cotizado.csv (36 filas: persona × sexo × tipo de cotización × tipo de descuento).",
        "",
        "FICHEROS USADOS (SHA-256, 16 primeros caracteres)",
    ] + [f"- {nombre}  {m7.huella(ruta)}" for nombre, ruta in ficheros]
    LEEME.write_text("\n".join(lineas) + "\n", encoding="utf-8")


def main() -> None:
    d = m7.DatosM7.cargar()
    per = m7.PERSONA_1961
    resultados = pd.read_csv(AQUI / "m7_resultados.csv")
    pnc = importe_pnc()
    fact = factores(d, per.nacimiento, per.edad_alta, per.edad_jub)
    salida = calcular(resultados, pnc, fact)
    salida.to_csv(SALIDA, index=False, float_format="%.10g")
    escribir_leeme(pnc, fact)
    print(f"PNC de {ANIO_PNC}: {pnc['value']} euros/año ({pnc['source']['url']})")
    with pd.option_context("display.width", 200, "display.max_columns", 30):
        vista = salida[salida.descuento == 2][
            ["persona", "sexo", "tipo_cotizacion", "no_cotizado", "pnc_valor_actual", "no_cotizado_sobre_pnc", "cobrado_por_euro_cotizado"]
        ]
        print(vista.round(3).to_string(index=False))


if __name__ == "__main__":
    main()
