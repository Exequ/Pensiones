"""
M7b · Cohorte prospectiva de 2001: ¿cuánto recibiría por cada euro cotizado quien empieza a cotizar hoy?

Aplica M7 (m7_cobrado_cotizado.py, sin cambiar sus resultados de la cohorte de 1961) a quien nace el 1-1-2001, empieza a
cotizar el 1-1-2026 a los 25 años y se jubila el 1-1-2066 a los 65 (con 40 años cotizados, más de los 38,5 que la DT 7.ª
exige para jubilarse a los 65: es la edad ordinaria que le corresponde), con la legislación vigente congelada.
«Prioridad 2» de M7_especificacion.md, sección 4.

Supuestos de la proyección (todos constan en LEEME_m7b.txt):
  - Escenario base de M2 a M4: crecimiento real g = 1 % de la base media y de la base mínima; IPC = 2 %.
    Las bases mínima y media crecen con g en términos reales (la mínima desde su valor de 2026; la media desde el último
    año completo, 2025). Más allá de 2050, último año de M2 y M4, se mantiene el mismo g (extrapolación de M7b).
  - Base máxima (DT 38.ª) y pensión máxima (DT 39.ª): las del motor de la web con el IPC del escenario
    (scripts/m7b-parametros-futuros.ts): la base máxima sube IPC + 1,2 puntos hasta 2050 y después solo con el IPC; la pensión
    máxima, IPC + 0,115 puntos, la tabla de la DT 39.ª.4 de 2051 a 2065 y después el IPC (lecturas por defecto).
  - Pensión inicial: el motor de la web (scripts/m7-pension-inicial-motor.ts) con las bases nominales proyectadas y el IPC
    del escenario para los años sin dato (opción `escenarioIpc`, que no cambia las carreras de 1961). Revalorización con el
    IPC: pensión constante en euros de 2026 (pensión de enero de 2066 deflactada con el IPC del escenario).
  - Tipo imputable a jubilación: el cociente del último año con dato (2025) constante, por el tipo total de contingencias
    comunes de 2026 (empresa + trabajador, 28,3 %), también constante.
  - MEI (variante): el tipo total de la DT 43.ª (0,6 % en 2023 hasta 1,2 % en 2029 y 1,2 % hasta 2050; después, cero).
    En el tipo imputable, la parte de jubilación (el mismo cociente). Sin MEI es la medida principal (S7).
  - Mortalidad: la de cohorte de M1 (tablas proyectadas del INE 2026-2076; después de 2075, la de 2075).

Uso (desde esta carpeta): python m7b_cohorte2001.py            (regenera los parámetros y la pensión del motor)
                          python m7b_cohorte2001.py --sin-motor (usa los CSV y JSON guardados)
"""
from __future__ import annotations

import csv
import hashlib
import json
import subprocess
import sys
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

import m7_cobrado_cotizado as m

AQUI = m.AQUI
RAIZ_REPO = m.RAIZ_REPO
sys.path.insert(0, str(AQUI.parent / "m5"))
from m5_v2 import ParamsV2, _serie_anual, simular as simular_m5  # noqa: E402

G_BASE, IPC_BASE = 0.01, 0.02  # escenario base de M2 a M4 (data/proyecciones/m4-escenarios.json, escenario «base»)
ANIO_ULTIMO_M2_M4 = 2050  # último año de M2 y M4; después se mantiene g (extrapolación de M7b)
PERSONA_2001 = m.Persona("c2001", 2001, 25, 40, 65)
ANIO_FIN_PARAMETROS = PERSONA_2001.anio_jub
COHORTES = (1961, 2001)
SENSIBILIDAD_G = (0.0, 0.01, 0.02)  # los tres g de M4 (escenarios g0, base y g2)
FICHERO_PARAMETROS = AQUI / "m7b_parametros_futuros.json"
FICHERO_MOTOR_ENTRADA = AQUI / "m7b_motor_entrada.json"
FICHERO_MOTOR_SALIDA = AQUI / "m7b_pension_inicial_motor.csv"


# ==============================================================================================
# 1. Datos y proyección
# ==============================================================================================
def ejecutar_parametros_futuros(ipc: float, anio_fin: int, salida: Path) -> None:
    """Base máxima y pensión máxima nominales hasta `anio_fin` con el motor de la web (DT 38.ª y 39.ª)."""
    subprocess.run(["npx", "tsx", "scripts/m7b-parametros-futuros.ts", str(ipc), str(anio_fin), str(salida)],
                   cwd=RAIZ_REPO, check=True)


def cargar_mei() -> tuple[dict[int, float], list[Path]]:
    """Tipo total del MEI por año (fracción): tabla de 2023-2029 y 2030-2050 al mismo tipo (DT 43.ª). Fuera, cero."""
    rutas = [m.RAIZ / "parametros" / "mei-tipo-total.json", m.RAIZ / "parametros" / "mei-reglas.json"]
    tabla = {int(x["period"]): float(x["value"]) / 100 for x in json.loads(rutas[0].read_text(encoding="utf-8"))["data"]}
    reglas = {x["id"]: x["value"] for x in json.loads(rutas[1].read_text(encoding="utf-8"))["data"]}
    ultimo, tipo_2030_2050 = int(reglas["ultimo-anio"]), float(reglas["tipo-total-2030-2050"]) / 100
    mei = dict(tabla)
    for y in range(max(tabla) + 1, ultimo + 1):
        mei[y] = tipo_2030_2050
    return mei, rutas


def cargar_m7b(g: float = G_BASE, ipc: float = IPC_BASE, regenerar: bool = True,
               fichero: Path = FICHERO_PARAMETROS) -> m.DatosM7:
    """Datos de M7 con la proyección de las bases (`Futuro`) y el MEI. Las series observadas no cambian."""
    d = m.DatosM7.cargar()
    if regenerar:
        ejecutar_parametros_futuros(ipc, ANIO_FIN_PARAMETROS, fichero)
    pf = json.loads(fichero.read_text(encoding="utf-8"))
    assert abs(pf["ipc"] - ipc) < 1e-15, "el fichero de parámetros es de otro IPC"
    d.ficheros.append(m.RAIZ_REPO / "scripts" / "m7b-parametros-futuros.ts")
    y_media = max(d.base_media_obs)
    d.futuro = m.Futuro(
        g=g, ipc=ipc, base_minima_2026=d.base_min[m.ANIO_REF],
        base_media_ref=d.base_media_obs[y_media] * d.deflactor(y_media), anio_media_ref=y_media,
        base_maxima_nominal={int(y): v["baseMaximaMensual"] for y, v in pf["anios"].items()},
        pension_maxima_nominal={int(y): v["pensionMaximaMensual"] for y, v in pf["anios"].items()})
    d.mei, rutas = cargar_mei()
    d.ficheros.extend(rutas)
    return d


# ==============================================================================================
# 2. Contexto: pensión inicial del motor en euros de 2026
# ==============================================================================================
def _a_euros_2026(motor: dict[str, dict], d: m.DatosM7, personas: list[m.Persona]) -> dict[str, dict]:
    """Las salidas del motor de los casos con jubilación posterior a 2026 vienen en euros corrientes del año de jubilación:
    se pasan a euros de 2026 con el IPC del escenario. Las demás (1961, tema 9) quedan como están."""
    fut = {p.id: d.deflactor(p.anio_jub) for p in personas if p.anio_jub > m.ANIO_REF}
    out = {}
    for k, r in motor.items():
        f = next((v for pid, v in fut.items() if k.startswith(pid + "-")), None)
        if f is None:
            out[k] = r
            continue
        r = dict(r)
        for col in ("base_reguladora_mensual", "pension_mensual_sin_minimos", "pension_mensual_con_minimos"):
            r[col] = float(r[col]) * f
        out[k] = r
    return out


def preparar_m7b(g: float = G_BASE, ipc: float = IPC_BASE, regenerar_motor: bool = True, carpeta: Path = AQUI,
                 regenerar_parametros: bool | None = None, nombre_motor: str = "m7b") -> tuple[m.Contexto, dict[str, dict]]:
    """Contexto de M7 con las dos cohortes. Devuelve también la salida del motor sin convertir (euros corrientes).
    La base máxima y la pensión máxima dependen del IPC, no de g: el fichero de parámetros es el mismo para todos los g."""
    d = cargar_m7b(g, ipc, regenerar=regenerar_motor if regenerar_parametros is None else regenerar_parametros)
    mort = m.Mortalidad(d.m1)
    lx = {}
    with open(AQUI / "lx_ine2020_hombres_excel_tema4.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            lx[int(r["edad"])] = float(r["lx"])
    q_h = m.q_desde_lx(lx)
    k = m.k_pensionistas(mort, q_h)
    entrada, salida = carpeta / f"{nombre_motor}_motor_entrada.json", carpeta / f"{nombre_motor}_pension_inicial_motor.csv"
    if regenerar_motor:
        m.ejecutar_motor(m.casos_motor(d, [PERSONA_2001]), entrada, salida)
    motor_1961 = m.leer_motor(AQUI / "m7_pension_inicial_motor.csv")
    motor_2001 = m.leer_motor(salida)
    ctx = m.Contexto(d, mort, k, _a_euros_2026({**motor_1961, **motor_2001}, d, [PERSONA_2001]),
                     anio_periodo=mort.obs[-1])
    return ctx, motor_2001


# ==============================================================================================
# 3. Recorrido de escenarios y resumen
# ==============================================================================================
PERSONAS_COHORTE = {1961: m.PERSONA_1961, 2001: PERSONA_2001}


def fila_m7b(ctx: m.Contexto, per: m.Persona, pid: str, sexo: str, mort: str, viudedad: bool, tipo: str,
             complemento: bool, mei: bool) -> dict:
    r = m.fila(ctx, per, pid, sexo, mort, viudedad, tipo, complemento, mei=mei)
    return {**{k: r[k] for k in ("cohorte", "persona", "sexo", "mortalidad", "viudedad", "tipo_cotizacion",
                                 "complemento_minimos")}, "mei": "si" if mei else "no",
            **{k: v for k, v in r.items() if k not in ("cohorte", "persona", "sexo", "mortalidad", "viudedad",
                                                       "tipo_cotizacion", "complemento_minimos")}}


def recorrer_m7b(ctx: m.Contexto, cohortes: tuple[int, ...] = COHORTES) -> pd.DataFrame:
    """persona × sexo × mortalidad × viudedad × tipo de cotización × complemento a mínimos × MEI, por cohorte."""
    filas = [fila_m7b(ctx, PERSONAS_COHORTE[c], pid, s, mo, v, t, comp, mei)
             for c in cohortes for pid in m.PERSONAS for s in m.SEXOS for mo in m.MORTALIDADES
             for v in (False, True) for t in m.TIPOS_COTIZACION for comp in (False, True) for mei in (False, True)]
    return pd.DataFrame(filas)


def principal(res: pd.DataFrame) -> pd.DataFrame:
    """Medida principal: mortalidad INE de cohorte, sin viudedad, sin complemento a mínimos, sin MEI."""
    return res[(res.mortalidad == "ine_cohorte") & (res.viudedad == "no") & (res.complemento_minimos == "sin")
               & (res.mei == "no")]


def resumen_m7b(res: pd.DataFrame) -> pd.DataFrame:
    """12 filas (persona × sexo × cohorte): la medida principal con el rango de tipo (imputable y total) y, como variante,
    con MEI. Importes en euros de 2026."""
    b = res[(res.mortalidad == "ine_cohorte") & (res.viudedad == "no") & (res.complemento_minimos == "sin")]
    filas = []
    for (c, pid, s), g in b.groupby(["cohorte", "persona", "sexo"], sort=False):
        def sel(tipo: str, mei: str) -> pd.Series:
            return g[(g.tipo_cotizacion == tipo) & (g.mei == mei)].iloc[0]
        imp, tot = sel("imputable", "no"), sel("total", "no")
        r = {"cohorte": c, "persona": pid, "sexo": s, "mortalidad": "ine_cohorte", "viudedad": "no",
             "complemento_minimos": "sin", "edad_alta": imp.edad_alta, "edad_jubilacion": imp.edad_jubilacion,
             "anios_cotizados": imp.anios_cotizados, "base_reguladora_mensual": imp.base_reguladora_mensual,
             "pension_mensual": imp.pension_mensual, "estado_motor": imp.estado_motor, "e_R": imp.e_R}
        for col in ("cotizado_total", "mwr_jub_0", "mwr_jub_1", "mwr_jub_2", "mwr_apriori_0", "mwr_apriori_1",
                    "mwr_apriori_2", "tir_jub", "tir_apriori", "edad_recuperacion"):
            r[f"{col}_imputable"], r[f"{col}_total"] = imp[col], tot[col]
        imp_m, tot_m = sel("imputable", "si"), sel("total", "si")
        for col in ("cotizado_total", "mwr_jub_2", "mwr_apriori_2", "tir_jub", "tir_apriori"):
            r[f"{col}_imputable_mei"], r[f"{col}_total_mei"] = imp_m[col], tot_m[col]
        filas.append(r)
    return pd.DataFrame(filas)


def sensibilidad_g(regenerar_motor: bool = True) -> pd.DataFrame:
    """La cohorte de 2001 con g = 0, 1 y 2 % (los tres de M4), medida principal. Cada g tiene su propia carrera y su
    propia ejecución del motor (m7b_g{g}_motor_entrada.json y m7b_g{g}_pension_inicial_motor.csv; el base es el principal)."""
    filas = []
    for g in SENSIBILIDAD_G:
        nombre = "m7b" if g == G_BASE else f"m7b_g{int(round(g * 100))}"
        ctx_g, _ = preparar_m7b(g, IPC_BASE, regenerar_motor=regenerar_motor and g != G_BASE, regenerar_parametros=False,
                                nombre_motor=nombre)
        for pid in m.PERSONAS:
            for s in m.SEXOS:
                for t in m.TIPOS_COTIZACION:
                    r = m.fila(ctx_g, PERSONA_2001, pid, s, "ine_cohorte", False, t, False)
                    filas.append({"g": g, "persona": pid, "sexo": s, "tipo_cotizacion": t,
                                  **{k: r[k] for k in ("pension_mensual", "cotizado_total", "mwr_jub_0", "mwr_jub_1",
                                                       "mwr_jub_2", "mwr_apriori_2", "tir_jub", "tir_apriori")}})
    return pd.DataFrame(filas)


def carrera_2001(d: m.DatosM7) -> pd.DataFrame:
    """La carrera proyectada de las tres personas: base mensual por año, en euros de 2026 y corrientes."""
    filas = []
    for pid in m.PERSONAS:
        for edad in PERSONA_2001.edades():
            y = PERSONA_2001.nacimiento + edad
            filas.append({"persona": pid, "anio": y, "edad": edad, "base_mensual_euros_2026": m.base_real(d, pid, y, edad),
                          "base_mensual_corriente": m.base_nominal(d, pid, y, edad),
                          "tipo_total": d.tipo_total(y), "tipo_imputable": d.tipo_imputable(y), "tipo_mei": d.tipo_mei(y)})
    return pd.DataFrame(filas)


# ==============================================================================================
# 4. Concordancia con M5 (9.4: «cohorte prospectiva: pensión inicial = M5 para la misma carrera»)
# ==============================================================================================
REL_M5 = (0.5, 1.0, 1.5, 3.0)  # salario relativo al medio: 0,5 (mínimas), 1,0 y 1,5 (contributivas sin topes), 3,0 (pensión máxima)
EDAD_INICIO_M5 = 25


def caso_motor_m5(rel: float, p5: ParamsV2, g: float, ipc: float, T: int) -> dict:
    """La carrera de M5 v2 (salario relativo × salario medio de la EAES 2024, que crece (1 + g)(1 + IPC); suelo de la base
    mínima; mes a mes) como entrada del motor, igual que el contraste de la fase 2-A (scripts/lib/contraste-m5.ts)."""
    meses = int(round((65 - EDAD_INICIO_M5) * 12))
    ref = p5.salario_ref_mensual
    bases = {}
    for k in range(meses, 0, -1):
        absoluto = T * 12 - k
        anio, mes = absoluto // 12, absoluto % 12 + 1
        base = rel * ref * ((1 + g) * (1 + ipc)) ** (T - k / 12 - 2024)
        bases[f"{anio}-{mes:02d}"] = max(base, _serie_anual(p5.base_min, None, ipc, anio, "anterior", "base-minima-rg"))
    claves = list(bases)
    return {"id": f"m5-rel{rel}", "nacimiento": f"{T - 65}-01-01", "fechaJubilacion": f"{T}-01-01",
            "desde": claves[0], "hasta": claves[-1], "basesPorMes": bases, "situacionFamiliar": "unipersonal",
            "sexo": "hombre", "escenarioIpc": ipc}


def concordancia_m5(g: float = G_BASE, ipc: float = IPC_BASE, T: int = PERSONA_2001.anio_jub,
                    carpeta: Path | None = None) -> pd.DataFrame:
    """Pensión inicial (sin complemento a mínimos) y tasa de reposición de la carrera de M5 v2 con el motor y con M5."""
    p5 = ParamsV2.desde_repo(m.RAIZ / "parametros")
    casos = [caso_motor_m5(r, p5, g, ipc, T) for r in REL_M5]
    carpeta = carpeta or AQUI
    entrada, salida = carpeta / "m7b_m5_entrada.json", carpeta / "m7b_m5_motor.csv"
    m.ejecutar_motor(casos, entrada, salida)
    motor = m.leer_motor(salida)
    filas = []
    for r in REL_M5:
        r5 = simular_m5(r, g, EDAD_INICIO_M5, T, p5, ipc=ipc, minima=False)
        mo = motor[f"m5-rel{r}"]
        pension_motor = float(mo["pension_mensual_sin_minimos"]) * int(mo["pagas"])
        ultimo = r * p5.salario_ref_mensual * ((1 + g) * (1 + ipc)) ** (T - 1 / 12 - 2024) * 12
        medio = p5.salario_ref_mensual * ((1 + g) * (1 + ipc)) ** (T - 2024) * 12
        filas.append({"rel": r, "g": g, "ipc": ipc, "anio_jubilacion": T, "estado_m5": r5["estado"], "estado_motor": mo["estado"],
                      "pension_anual_m5": r5["pension_final"], "pension_anual_motor": pension_motor,
                      "diferencia_relativa": (pension_motor - r5["pension_final"]) / r5["pension_final"],
                      "rr_ultimo_salario_m5": r5["rr_ultimo_salario"], "rr_ultimo_salario_motor": pension_motor / ultimo,
                      "rr_salario_medio_m5": r5["rr_salario_medio"], "rr_salario_medio_motor": pension_motor / medio,
                      "base_reguladora_m5": r5["base_reguladora_mensual"],
                      "base_reguladora_motor": float(mo["base_reguladora_mensual"])})
    return pd.DataFrame(filas)


# ==============================================================================================
# 5. Salidas
# ==============================================================================================
def huella(ruta: Path) -> str:
    return hashlib.sha256(ruta.read_bytes()).hexdigest()[:16]


def commit_actual() -> str:
    return subprocess.run(["git", "-C", str(RAIZ_REPO), "rev-parse", "HEAD"], capture_output=True, text=True,
                          check=True).stdout.strip()


def pct_texto(x: float) -> str:
    """0,01 → «1 %»; 0,025 → «2.5 %» (punto decimal, como el LEEME de M7)."""
    return f"{x * 100:g} %"


def escribir_leeme(ctx: m.Contexto, res: pd.DataFrame, rs: pd.DataFrame, conc: pd.DataFrame, sens: pd.DataFrame) -> None:
    d = ctx.d
    f = d.futuro
    p = PERSONA_2001
    usados = ctx.mort.anios_usados
    sin_tope = conc[conc.estado_m5 == "contributiva"]
    maxima = conc[conc.estado_m5 == "maxima"]
    lineas = [
        f"LEEME de la ejecución de M7b ({date.today().isoformat()})",
        "",
        f"Commit del repositorio en la ejecución: {commit_actual()} (más los cambios sin confirmar de la rama de M7b).",
        "Versión: M7b, aplicación de M7 (m7_cobrado_cotizado.py, sin cambios en sus resultados de 1961) a la cohorte de 2001; "
        "«prioridad 2» de M7_especificacion.md, sección 4.",
        "",
        "PARÁMETROS (todos provisionales; los de M7 v1 siguen como en LEEME_ejecucion.txt)",
        f"- Año de nacimiento: {p.nacimiento} (1 de enero).",
        f"- Edad de alta: {p.edad_alta} años (alta el 1-1-{p.anio_alta}).",
        f"- Edad de jubilación: {p.edad_jub} años (jubilación el 1-1-{p.anio_jub}).",
        f"- Años cotizados: {p.anios}, sin lagunas. Con {p.anios * 12} meses cotizados cumple la carrera de la DT 7.ª para jubilarse a los 65 "
        f"({m._valor_en(d.carrera65, p.anio_jub):g} meses, último valor de data/parametros): 65 años es su edad ordinaria.",
        f"- Crecimiento real de la base media y de la base mínima (g): {pct_texto(f.g)} (escenario base de M2 a M4, "
        "data/proyecciones/m4-escenarios.json). Más allá de 2050, último año de M2 y M4, se mantiene el mismo g: extrapolación de M7b.",
        f"- IPC del escenario: {pct_texto(f.ipc)} (el mismo escenario base).",
        f"- Euros constantes de {m.ANIO_REF} con el IPC medio anual; IPC(año) = IPC({m.ANIO_REF}) · (1 + ipc)^(año − {m.ANIO_REF}) para los años sin dato (S1). "
        "La pensión de enero de 2066 que da el motor (euros corrientes) se deflacta con el IPC de 2066, el mismo tratamiento que la pensión "
        "de enero de 2026 de la cohorte de 1961.",
        f"- Tipos de descuento reales: {', '.join(f'{t * 100:g}%' for t in m.TIPOS_DESCUENTO)} [CONSULTA S8].",
        "",
        "PROYECCIÓN DE LA CARRERA",
        f"- Base mínima (persona A): la de 2026 del BOE ({f.base_minima_2026:.2f} €/mes) × (1 + g)^(año − 2026), en euros de 2026.",
        f"- Base media (persona B): la del Régimen General de {f.anio_media_ref} ({f.base_media_ref:.2f} €/mes en euros de 2026) × "
        f"(1 + g)^(año − {f.anio_media_ref}), por el perfil por edad de 2025 y entre la base mínima y la máxima del año.",
        "- Base máxima (persona C; DT 38.ª y art. 19.3 TRLGSS): la del motor de la web con el IPC del escenario (scripts/m7b-parametros-futuros.ts, "
        "m7b_parametros_futuros.json): la revalorización más 1,2 puntos hasta 2050 y después solo la revalorización (lectura por defecto "
        "«compuesto»; el motor avisa de que la DT 38.ª no fija más incrementos).",
        f"- Pensión máxima (DT 39.ª): la del motor con sus lecturas por defecto: 0,115 puntos sobre el IPC hasta 2050, la tabla de la DT 39.ª.4 de "
        f"2051 a 2065 (lectura «incremento-acumulado») y después el IPC; en 2066, {f.pension_maxima_nominal[2066]:.2f} €/mes corrientes.",
        "- Pensión inicial: el motor de la web (scripts/m7-pension-inicial-motor.ts, con la opción escenarioIpc, que no cambia las carreras de 1961) "
        "con las bases nominales proyectadas; bases por año como en 1961. Pensiones mínimas y complemento a mínimos del motor con el IPC del "
        "escenario (se revalorizan solo con el IPC; el motor no aplica la reducción de la brecha con el umbral de pobreza de la DA 53.ª). "
        "Medida principal SIN complemento (A4). Revalorización con el IPC: pensión constante en euros de 2026.",
        "- Tipo imputable a jubilación: el cociente jubilación / prestaciones contributivas del último año con dato "
        f"({d.ratio_jubilacion(2060):.4f}, el de 2025) constante, por el tipo total de contingencias comunes de 2026 (empresa + trabajador, "
        f"{d.tipo_total(2060):.4f}), también constante: la legislación vigente no fija otro. Tipo total: el de contingencias comunes sin cambio.",
        "- MEI (variante, S7): tipo total de la DT 43.ª del TRLGSS (data/parametros/mei-tipo-total.json y mei-reglas.json): "
        f"{d.tipo_mei(2023):.3f} en 2023 hasta {d.tipo_mei(2029):.3f} en 2029 y {d.tipo_mei(2050):.3f} hasta 2050; después, cero. En el tipo "
        "imputable, solo la parte de jubilación (el mismo cociente). No se aplica el aumento que prevé la DA 2.ª del RDL 2/2023 tras el informe "
        "de la AIReF (legislación congelada). La medida principal es sin MEI; las variantes con MEI están en las columnas *_mei del resumen y en la "
        "columna mei de m7b_resultados.csv.",
        "- Mortalidad: la de cohorte de M1 (tablas proyectadas del INE 2026-2076) desde los 25 años; los años sin tabla posteriores a 2075 usan la "
        f"de 2075 (años usados: {min(usados['despues_proyeccion'])}-{max(usados['despues_proyeccion'])}).",
        "- Viudedad, mortalidad de pensionistas, tipos de descuento, TIR y demás medidas: las de M7 v1 sin cambios (LEEME_ejecucion.txt).",
        "",
        "CONFIANZA: baja. Proyección de modelo a 40 años con salarios, IPC y legislación congelados; hereda la confianza baja de M7 "
        "(5 de 8 comparaciones nominales con el tema 9 dentro de la tolerancia).",
        "",
        f"CONCORDANCIA CON M5 v2 (misma carrera, jubilación en {p.anio_jub}; m7b_concordancia_m5.csv): sin topes (salario relativo "
        f"{', '.join(f'{r:g}' for r in sin_tope.rel)}), diferencia relativa máxima de la pensión {sin_tope.diferencia_relativa.abs().max():.1e} y de la "
        f"tasa de reposición {(sin_tope.rr_ultimo_salario_motor / sin_tope.rr_ultimo_salario_m5 - 1).abs().max():.1e}. Con la pensión máxima "
        f"(salario relativo {', '.join(f'{r:g}' for r in maxima.rel)}) el motor da {maxima.diferencia_relativa.iloc[0]:.1%} más que M5 v2: M5 v2 sigue "
        "sumando 0,115 puntos al IPC tras 2050 y no aplica la tabla de la DT 39.ª.4; el motor sí (y, en la base máxima, deja de sumar 1,2 puntos "
        "tras 2050, como la DT 38.ª). M7b usa la lectura del motor.",
        "",
        "SALIDAS: m7b_resultados.csv (576 filas: cohorte × persona × sexo × mortalidad × viudedad × tipo × complemento × MEI), m7b_resumen.csv "
        "(12 filas), m7b_sensibilidad_g.csv, m7b_concordancia_m5.csv, m7b_carrera_2001.csv, m7b_parametros_futuros.json, "
        "m7b_motor_entrada.json y m7b_pension_inicial_motor.csv (euros corrientes de 2066), más las del motor de la sensibilidad a g.",
        "",
        "FICHEROS USADOS EN M7b (SHA-256, 16 primeros caracteres)",
    ]
    for ruta in sorted({*d.ficheros, FICHERO_PARAMETROS, FICHERO_MOTOR_ENTRADA, FICHERO_MOTOR_SALIDA}):
        if ruta.exists():
            lineas.append(f"- {ruta.relative_to(RAIZ_REPO).as_posix()}  {huella(ruta)}")
    (AQUI / "LEEME_m7b.txt").write_text("\n".join(lineas) + "\n", encoding="utf-8")


def main(argv: list[str]) -> None:
    regenerar = "--sin-motor" not in argv
    ctx, _ = preparar_m7b(regenerar_motor=regenerar)
    res = recorrer_m7b(ctx)
    res.to_csv(AQUI / "m7b_resultados.csv", index=False, float_format="%.10g")
    rs = resumen_m7b(res)
    rs.to_csv(AQUI / "m7b_resumen.csv", index=False, float_format="%.10g")
    sens = sensibilidad_g(regenerar_motor=regenerar)
    sens.to_csv(AQUI / "m7b_sensibilidad_g.csv", index=False, float_format="%.10g")
    conc = concordancia_m5()
    conc.to_csv(AQUI / "m7b_concordancia_m5.csv", index=False, float_format="%.12g")
    carrera_2001(ctx.d).to_csv(AQUI / "m7b_carrera_2001.csv", index=False, float_format="%.10g")
    escribir_leeme(ctx, res, rs, conc, sens)
    with pd.option_context("display.width", 250, "display.max_columns", 40):
        print(rs[["cohorte", "persona", "sexo", "pension_mensual", "tir_jub_imputable", "tir_apriori_imputable",
                  "mwr_jub_2_imputable", "mwr_jub_2_total", "mwr_apriori_2_imputable"]].round(4).to_string(index=False))
        print(conc.round(6).to_string(index=False))


if __name__ == "__main__":
    main(sys.argv[1:])
