"""
M7 · Cobrado frente a cotizado: MWR (FdEA) y TIR de las personas tipo.

Implementa `M7_especificacion.md` (versión 1, 9-dic-2026), que es la fuente de verdad. Resumen:
  - Carrera: alta el 1-1-1986 a los 25 años, 40 años cotizados, jubilación el 1-1-2026 a los 65.
    A = base mínima, B = base media × perfil por edad (entre mínima y máxima), C = base máxima.
  - Pensión inicial: la del motor de la web (scripts/m7-pension-inicial-motor.ts), porque M5 no
    admite bases nominales históricas (S13). M7 la recalcula también en Python para la prueba 9.4.
  - Cotizaciones reales: C_t = 12 × base mensual × tipo × IPC(2026)/IPC(t) (S1, S5-S7).
  - Medidas en la edad R: VC_J, VC_A, VP, VPV, MWR_J, MWR_A, TIR_J, TIR_A, P*_J, P*_A, e_R, ä_R(2 %)
    y edad de recuperación, con la convención del Excel del tema 4 (pagos anuales al inicio de cada
    año de edad).
  - Mortalidad (2.6): INE de cohorte (por defecto), INE de periodo del último año publicado y
    pensionistas (aproximación provisional q' = min(1, k·q) desde R).
Lo que no consta en los datos del repositorio (IPC anterior a 1992, tipo imputable anterior a 2010, base media
anterior a 2018) se trata como dice el LEEME de la ejecución y docs/PENDIENTE_DATOS.md; no se inventa ninguna cifra.
Cambios de la consulta actuarial del 9-dic-2026 (fase RA2): bases y tipos 1986-1999 de las órdenes del BOE (A9), tipo
imputable año a año (A1), k de pensionistas con la media INE 2015-2019 (A6), viudedad con cónyuge con pensión propia y
variante del 60 % (A5), contraste con el tema 9 con variantes (A10).

Uso (desde esta carpeta): python m7_cobrado_cotizado.py            (regenera la pensión del motor)
                          python m7_cobrado_cotizado.py --sin-motor (usa m7_pension_inicial_motor.csv)
"""
from __future__ import annotations

import csv
import hashlib
import json
import math
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field, replace
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

AQUI = Path(__file__).resolve().parent
for _m in ("m1", "m5"):
    sys.path.insert(0, str(AQUI.parent / _m))
from m1_demografia import Datos as DatosM1, exportar_qx_proyectadas  # noqa: E402
from m5_reposicion import porcentaje as porcentaje_m5  # noqa: E402

RAIZ_REPO = next(p for p in (AQUI.parent.parent, AQUI.parent / "Pensiones") if (p / "data").exists())
RAIZ = RAIZ_REPO / "data"
OMEGA = 120  # edad final: q = 1 en OMEGA - 1 (cierre del tramo abierto, ver construir_q)
SEXOS = ("hombres", "mujeres")
ANIO_REF = 2026  # euros constantes de 2026 (S1)

# ----------------------------------------------------------------------------------------------
# Parámetros provisionales de la especificación (sección 3 y 11). Cada uno es un [CONSULTA] o un
# valor «decidido aquí» de la especificación; no son datos de una fuente y constan en el LEEME.
# ----------------------------------------------------------------------------------------------
TIPO_IMPUTABLE_JUBILACION = 0.185  # variante «tema 9» (A1): 18,5 % constante, cifra del resumen del temario sin verificar
PCT_VIUDEDAD = 0.52  # 2.5 y S10, provisional
DIF_EDAD_CONYUGE = 2  # S10, provisional: mujer 2 años menor / marido 2 años mayor
TIPOS_DESCUENTO = (0.0, 0.01, 0.02)  # S8, provisional
ANIOS_K = (2015, 2016, 2017, 2018, 2019)  # A6: tablas INE de periodo con las que se calibra k (media de q)
PCT_VIUDEDAD_65 = 0.60  # A5, variante: RD 900/2018, art. 3 (cónyuge de 65 años o más sin otra pensión pública ni rentas)
EDAD_VIUDEDAD_65 = 65  # A5: RD 900/2018, art. 2.a)
INTERVALO_TIR = (-0.05, 0.20)  # 2.3
# k de pensionistas de los hombres (2.6, calculados con la tabla del Excel; casos PN-K del CSV de oro)
OBJETIVOS_PENSIONISTAS = {  # pensión a 65 sin dividendo del tema 4 con tablas VVRP15-20 (2.6)
    "hombres": {"total": 22111.75, "bajo": 23915.53, "alto": 21113.69},
    "mujeres": {"total": 19297.23, "bajo": 20246.90, "alto": 18684.57},
}
GRUPO_PENSIONISTA = {"A": "bajo", "B": "total", "C": "alto"}  # 2.6, asignación por defecto
# Excel del tema 4 (9.1): hipótesis
EXCEL_C, EXCEL_R, EXCEL_X, EXCEL_W0 = 0.24, 0.02, 20, 12000.0

# Personas tipo (sección 4)
NACIMIENTO, EDAD_ALTA, ANIOS_COTIZADOS, EDAD_JUB = 1961, 25, 40, 65
PERSONAS = ("A", "B", "C")
MORTALIDADES = ("ine_cohorte", "ine_periodo", "pensionistas")
TIPOS_COTIZACION = ("imputable", "total")  # imputable = año a año (A1); la variante «tema9» solo en variantes y contraste


# ==============================================================================================
# 1. Datos
# ==============================================================================================
def _json(nombre: str, carpeta: str = "parametros") -> dict:
    return json.loads((RAIZ / carpeta / f"{nombre}.json").read_text(encoding="utf-8"))


def _por_anio(nombre: str) -> dict[int, float]:
    return {int(x["period"]): float(x["value"]) for x in _json(nombre)["data"]}


def _por_id(nombre: str) -> dict[str, float]:
    return {x["id"]: x["value"] for x in _json(nombre)["data"]}


def huella(ruta: Path) -> str:
    return hashlib.sha256(ruta.read_bytes()).hexdigest()[:16]


def ratios_jubilacion(reg) -> tuple[dict[int, float], dict[int, float], dict[int, str]]:
    """A1. Por año: (obligaciones de jubilación) y (jubilación + viudedad), cada una dividida entre las obligaciones de
    todas las prestaciones contributivas del Sistema (suma de pensiones + suma de subsidios y otras prestaciones;
    el complemento a mínimos figura aparte, en las prestaciones no contributivas, desde 2015; hasta 2014 está dentro
    de las cinco clases de pensión y la fuente no lo separa).
    Fuentes: liquidaciones 2010-2016 (data/sistema/liquidacion-ss-extraccion.csv, obligaciones reconocidas del propio
    ejercicio), comparativa de 2017 y ejecución del cuarto trimestre de 2018-2025 (data/sistema/presupuesto-ss-ejecucion.csv)."""
    jub: dict[int, float] = {}
    viu: dict[int, float] = {}
    tot: dict[int, float] = {}
    origen: dict[int, str] = {}
    liq = pd.read_csv(reg(RAIZ / "sistema" / "liquidacion-ss-extraccion.csv"))
    liq = liq[(liq.tabla == "gastos-cap4") & (liq.tipo_pagina == "liquidacion") & (liq.columna == "obligaciones_reconocidas")
              & (liq.periodo == liq.ejercicio_pdf) & ~liq.seccion.str.contains("NO CONTR", case=False)]
    for y, g in liq.groupby("ejercicio_pdf"):
        v = {r.partida: float(r.valor) for r in g.itertuples()}
        jub[int(y)], viu[int(y)], tot[int(y)] = v["Jubilación"], v["Viudedad"], v["TOTAL PRESTACIONES CONTRIBUTIVAS"]
        origen[int(y)] = "liquidación del Sistema (obligaciones reconocidas)"
    ej = pd.read_csv(reg(RAIZ / "sistema" / "presupuesto-ss-ejecucion.csv"))
    ej = ej[ej.tabla == "gastos-cap4"]
    for y in range(2017, 2026):
        g = ej[(ej.ejercicio == y) & (ej.periodo == f"{y}-T4") & (ej.columna == ("comparativa" if y == 2017 else "principal"))]
        v = {r.concepto: float(r.derechos_u_obligaciones_meur) for r in g.itertuples()}
        jub[y], viu[y] = v["JUBILACIÓN"], v["VIUDEDAD"]
        tot[y] = v["SUMA DE PENSIONES"] + v["SUMA DE SUBSIDIOS Y OTRAS PRESTACIONES"]
        origen[y] = ("ejecución del Sistema, columna comparativa del cuarto trimestre de 2017" if y == 2017
                     else "ejecución del Sistema, cuarto trimestre (obligaciones reconocidas)")
    return ({y: jub[y] / tot[y] for y in sorted(jub)}, {y: (jub[y] + viu[y]) / tot[y] for y in sorted(jub)}, origen)


@dataclass
class Futuro:
    """M7b (cohorte de 2001): proyección de las bases y del IPC para los años posteriores a los datos observados, con el
    escenario base de M2 a M4 (g = 1 % de crecimiento real de la base media y de la base mínima; IPC = 2 %).
    La base máxima (DT 38.ª) y la pensión máxima (DT 39.ª) son las del motor de la web con ese IPC
    (scripts/m7b-parametros-futuros.ts), nominales."""
    g: float
    ipc: float
    base_minima_2026: float  # base mínima mensual de 2026 (BOE), euros de 2026
    base_media_ref: float  # base media del RG del último año completo, euros de 2026
    anio_media_ref: int
    base_maxima_nominal: dict[int, float]
    pension_maxima_nominal: dict[int, float]

    def base_minima_real(self, anio: int) -> float:
        return self.base_minima_2026 * (1 + self.g) ** (anio - ANIO_REF)

    def base_media_real(self, anio: int) -> float:
        return self.base_media_ref * (1 + self.g) ** (anio - self.anio_media_ref)

    def base_maxima_real(self, anio: int) -> float:
        return self.base_maxima_nominal[anio] * (1 + self.ipc) ** -(anio - ANIO_REF)


@dataclass
class DatosM7:
    base_min: dict[int, float]
    base_max: dict[int, float]
    tipo_emp: dict[int, float]
    tipo_trab: dict[int, float]
    ipc_mensual: dict[str, float]
    ipc_anual: dict[int, float]
    meses_ipc_ref: int  # meses publicados del año de referencia (S1)
    base_media_obs: dict[int, float]  # base media RG, ambos sexos, media anual ponderada
    cn_rem: dict[int, float]  # remuneración por asalariado (puesto), CN del INE
    perfil: dict[str, float]  # base media del tramo / base media total, 2025, ambos sexos
    pension_max: dict[int, float]
    minimas: dict[str, float]
    periodo: dict[int, float]
    divisor: dict[int, float]
    escala: dict[int, str]
    carrera65: dict[int, float]
    edad_ord: dict[int, float]
    op25: dict[str, dict[int, float]]
    actualizacion: dict[str, float]
    factor_minimo: str
    gasto_clase_2025: dict[str, float]
    ratio_jub: dict[int, float]  # A1: obligaciones de jubilación / obligaciones de las prestaciones contributivas
    ratio_jub_viu: dict[int, float]  # A1: (jubilación + viudedad) / prestaciones contributivas
    origen_ratio: dict[int, str]
    m1: DatosM1
    ficheros: list[Path] = field(default_factory=list)
    futuro: "Futuro | None" = None  # M7b: proyección de bases e IPC de los años sin dato (cohorte de 2001); None = v1
    mei: dict[int, float] = field(default_factory=dict)  # M7b: tipo total del MEI por año (fracción); vacío = sin cargar

    @classmethod
    def cargar(cls, con_1986_1999: bool = True, con_ipc_1986_1991: bool = True) -> "DatosM7":
        """`con_1986_1999=False` reproduce los datos de M7 antes de la consulta del 9-dic-2026 (series desde 2000):
        solo para el contraste con el tema 9 (A10), que mide qué parte de la diferencia se debe a esos años."""
        ficheros = []

        def reg(p: Path) -> Path:
            ficheros.append(p)
            return p

        def serie(nombre: str) -> dict[int, float]:
            """Serie anual de data/parametros; con los años 1986-1999 (A9) del fichero `<nombre>-1986-1999`."""
            out = _por_anio(nombre)
            if con_1986_1999:
                reg(RAIZ / "parametros" / f"{nombre}-1986-1999.json")
                out = {**_por_anio(f"{nombre}-1986-1999"), **out}
            return out

        for n in ("base-minima-rg", "base-maxima-rg", "tipo-cc-empresa", "tipo-cc-trabajador", "ipc-indice-mensual",
                  "pension-maxima", "pension-minima-jubilacion", "periodo-calculo-base-reguladora",
                  "divisor-base-reguladora", "escala-porcentajes-jubilacion", "carrera-jubilacion-65",
                  "edad-ordinaria-jubilacion", "opcion-25-anos-aplicable", "opcion-25-anos-ventana",
                  "opcion-25-anos-divisor", "actualizacion-bases"):
            reg(RAIZ / "parametros" / f"{n}.json")
        ipcm = {x["id"]: float(x["value"]) for x in _json("ipc-indice-mensual")["data"]}
        if con_ipc_1986_1991:  # RD: IPC de 1986-1991 (INE, serie IPC2401 enlazada); antes, valor real plano de 1992
            reg(RAIZ / "parametros" / "ipc-indice-mensual-1986-1991.json")
            ipcm = {**{x["id"]: float(x["value"]) for x in _json("ipc-indice-mensual-1986-1991")["data"]}, **ipcm}
        ipca: dict[int, list[float]] = {}
        for k, v in ipcm.items():
            ipca.setdefault(int(k[:4]), []).append(v)
        meses_ref = len(ipca.get(ANIO_REF, []))
        ipc_anual = {y: sum(v) / len(v) for y, v in ipca.items() if len(v) == 12 or y == ANIO_REF}
        b = pd.read_csv(reg(RAIZ / "macro" / "base-media-cotizacion-rg-mensual.csv"))
        tot = b[(b.sexo == "ambos") & (b.tramo_edad == "total")].groupby("anio")[["base_total_eur", "cotizantes"]].sum()
        n_meses = b[(b.sexo == "ambos") & (b.tramo_edad == "total")].groupby("anio").mes.nunique()
        base_media = {int(y): float(r.base_total_eur / r.cotizantes) for y, r in tot.iterrows() if n_meses[y] == 12}
        t25 = b[(b.anio == 2025) & b.sexo.isin(SEXOS) & (b.tramo_edad != "total")].groupby("tramo_edad")[
            ["base_total_eur", "cotizantes"]].sum()
        perfil = {t: float(r.base_total_eur / r.cotizantes) / base_media[2025] for t, r in t25.iterrows()}
        sal = json.loads(reg(RAIZ / "macro" / "salario-medio-definiciones.json").read_text(encoding="utf-8"))
        cn = next(s for s in sal["series"] if s["id"] == "cn-remuneracion-por-asalariado-puesto")
        cn_rem = {int(x["period"]): float(x["value"]) for x in cn["points"]}
        act = _por_id("actualizacion-bases")
        lect = json.loads((RAIZ_REPO / "src" / "engine" / "config" / "lecturas-por-defecto.json").read_text(encoding="utf-8"))
        reg(RAIZ_REPO / "src" / "engine" / "config" / "lecturas-por-defecto.json")
        fmin = next(x["valor"] for x in lect["lecturas"] if x["id"] == "jubilacion.actualizacionFactorMinimo")
        e = pd.read_csv(reg(RAIZ / "sistema" / "presupuesto-ss-ejecucion.csv"))
        e = e[(e.ejercicio == 2025) & (e.periodo == "2025-T4") & (e.columna == "principal") & (e.tabla == "gastos-cap4")]
        gasto = {c: float(e[e.concepto == n].derechos_u_obligaciones_meur.iloc[0])
                 for c, n in (("jubilacion", "JUBILACIÓN"), ("viudedad", "VIUDEDAD"))}
        for n in ("mortalidad-ine.csv", "proyecciones-mortalidad.csv"):
            reg(RAIZ / "demografia" / n)
        ratios = ratios_jubilacion(reg)
        return cls(
            base_min=serie("base-minima-rg"), base_max=serie("base-maxima-rg"),
            tipo_emp={k: v / 100 for k, v in serie("tipo-cc-empresa").items()},
            tipo_trab={k: v / 100 for k, v in serie("tipo-cc-trabajador").items()},
            ipc_mensual=ipcm, ipc_anual=ipc_anual, meses_ipc_ref=meses_ref, base_media_obs=base_media, cn_rem=cn_rem,
            perfil=perfil, pension_max=_por_anio("pension-maxima"), minimas=_por_id("pension-minima-jubilacion"),
            periodo=_por_anio("periodo-calculo-base-reguladora"), divisor=_por_anio("divisor-base-reguladora"),
            escala={int(x["period"]): x["value"] for x in _json("escala-porcentajes-jubilacion")["data"]},
            carrera65=_por_anio("carrera-jubilacion-65"), edad_ord=_por_anio("edad-ordinaria-jubilacion"),
            op25={n: _por_anio(f"opcion-25-anos-{n}") for n in ("aplicable", "ventana", "divisor")},
            actualizacion=act, factor_minimo=fmin, gasto_clase_2025=gasto, ratio_jub=ratios[0], ratio_jub_viu=ratios[1],
            origen_ratio=ratios[2], m1=DatosM1(RAIZ / "demografia"), ficheros=ficheros)

    # ---------------- series con tratamiento de los años sin dato ----------------
    def deflactor(self, anio: int) -> float:
        """IPC(2026) / IPC(año): pasa euros corrientes del año a euros de 2026. Años sin IPC publicado posteriores a 2026
        (M7b): el IPC del escenario, IPC(año) = IPC(2026) · (1 + ipc)^(año − 2026)."""
        if anio > ANIO_REF and anio not in self.ipc_anual and self.futuro is not None:
            return (1 + self.futuro.ipc) ** -(anio - ANIO_REF)
        return self.ipc_anual[ANIO_REF] / self.ipc_anual[anio]

    def pension_maxima_real(self, anio: int) -> float:
        """Pensión máxima mensual que limita la viudedad. Años con dato: la del año tal cual (v1: para 2026, euros de 2026; para
        2023, la del tema 9, sin cambios). Años posteriores (M7b): la del motor con el escenario, en euros de 2026."""
        if anio in self.pension_max:
            return self.pension_max[anio]
        assert self.futuro is not None, f"pensión máxima de {anio}: sin dato y sin proyección"
        return self.futuro.pension_maxima_nominal[anio] * self.deflactor(anio)

    def ratio_jubilacion(self, anio: int, viudedad: bool = False) -> float:
        """A1: cociente jubilación [más viudedad] / prestaciones contributivas del último año con dato si el año no tiene."""
        y = min(max(anio, min(self.ratio_jub)), max(self.ratio_jub))
        return (self.ratio_jub_viu if viudedad else self.ratio_jub)[y]

    def tipo_mei(self, anio: int) -> float:
        """M7b: tipo total del MEI del año (empresa + trabajador; DT 43.ª: 2023-2050). Fuera de 2023-2050, cero."""
        return self.mei.get(anio, 0.0)

    def primer_anio(self, serie: dict[int, float]) -> int:
        return min(serie)

    def real_con_retro(self, serie: dict[int, float], anio: int) -> float:
        """Valor real (euros de 2026) de una serie nominal. Años anteriores al primer dato: el valor real del
        primer año disponible (tratamiento de docs/PENDIENTE_DATOS.md, el mismo que la especificación da a las
        tablas de mortalidad anteriores a la primera tabla, 2.6 y 11.9)."""
        y = max(anio, self.primer_anio(serie), min(self.ipc_anual))
        return serie[y] * self.deflactor(y)

    def base_media_nominal(self, anio: int) -> float | None:
        """Base media del RG; antes de 2018 (primer año en data/macro), retropolada con la remuneración por
        asalariado de la CN del INE (5, «retropolar con el salario medio del INE»). None si no hay ninguna."""
        if anio in self.base_media_obs:
            return self.base_media_obs[anio]
        y0 = min(self.base_media_obs)
        if anio < y0 and anio in self.cn_rem:
            return self.base_media_obs[y0] * self.cn_rem[anio] / self.cn_rem[y0]
        return None

    def anios_base_media(self) -> list[int]:
        return sorted(y for y in range(1900, 2100) if self.base_media_nominal(y) is not None)

    def tipo_total(self, anio: int) -> float:
        """Años anteriores al primero: el del primero. Año intermedio sin dato (2020): el del año anterior
        (docs/PENDIENTE_DATOS.md; 2019 y 2021 tienen el mismo tipo)."""
        y = max(anio, min(self.tipo_emp))
        return _valor_en(self.tipo_emp, y) + _valor_en(self.tipo_trab, y)

    def tipo_imputable(self, anio: int, viudedad: bool = False) -> float:
        """A1: tipo de contingencias comunes total del año × (obligaciones de jubilación [más viudedad] / obligaciones de
        las prestaciones contributivas). Años sin dato (antes de 2010): el primer año disponible, con aviso en el LEEME;
        después del último (2025): el último."""
        return self.tipo_total(anio) * self.ratio_jubilacion(anio, viudedad)

    def anios_sin_tipo(self) -> list[int]:
        return [y for y in range(min(self.tipo_emp), max(self.tipo_emp)) if y not in self.tipo_emp or y not in self.tipo_trab]

    def factor_viudedad_s6(self) -> float:
        g = self.gasto_clase_2025
        return (g["jubilacion"] + g["viudedad"]) / g["jubilacion"]


def tramo_edad(edad: int) -> str:
    if edad < 25:
        return "inferior a 24 años"
    if edad >= 65:
        return "superior o igual a 65 años"
    a = 25 + 5 * ((edad - 25) // 5)
    return f"entre {a} y {a + 4} años"


# ==============================================================================================
# 2. Mortalidad
# ==============================================================================================
def cerrar_q(q_tabla: np.ndarray, e_ultima: float) -> np.ndarray:
    """Vector q de 0 a OMEGA-1 a partir de una tabla cuya última edad es un tramo abierto (q = 1 en la tabla):
    en el tramo abierto, q = 1 - exp(-1/e) (como M1) y constante hasta OMEGA - 1, donde q = 1."""
    ult = len(q_tabla) - 1
    q = np.ones(OMEGA)
    q[:ult] = q_tabla[:ult]
    q[ult:OMEGA - 1] = 1 - math.exp(-1 / e_ultima)
    q[OMEGA - 1] = 1.0
    return q


class Mortalidad:
    """q de cohorte y de periodo del INE (data/demografia) y proyectadas de M1."""

    def __init__(self, d: DatosM1):
        m = d.mort[d.mort.sexo.isin(SEXOS)]
        self.periodo: dict[tuple[int, str], np.ndarray] = {}
        for (anio, ed, s), g in m.groupby(["anio", "edicion", "sexo"]):
            if anio >= 1991 and ed != "1991-2024":
                continue
            g = g.sort_values("edad")
            self.periodo[(int(anio), s)] = cerrar_q(g.qx_por_mil.to_numpy(float) / 1000, float(g.ex.iloc[-1]))
        self.ex_ine = {(int(a), s, int(e)): float(x) for a, s, e, x in
                       m[(m.anio >= 1991) & (m.edicion == "1991-2024") | (m.anio < 1991)][["anio", "sexo", "edad", "ex"]].itertuples(index=False)}
        self.obs = sorted({a for a, _ in self.periodo})
        qp = exportar_qx_proyectadas(d)  # M1: qx entre edades exactas, tramo abierto con 1 - exp(-1/e100)
        self.proy: dict[tuple[int, str], np.ndarray] = {}
        for (anio, s), g in qp.groupby(["anio", "sexo"]):
            v = g.sort_values("edad").qx.to_numpy(float)
            q = np.ones(OMEGA)
            q[:100] = v[:100]
            q[100:OMEGA - 1] = v[100]
            self.proy[(int(anio), s)] = q
        self.anios_proy = sorted({a for a, _ in self.proy})
        self.anios_usados: dict[str, set] = {"anterior_primera": set(), "sin_tabla_entre": set(), "despues_proyeccion": set()}

    def q_anio(self, anio: int, sexo: str, registrar: bool = True) -> np.ndarray:
        if anio < self.obs[0]:
            if registrar:
                self.anios_usados["anterior_primera"].add(anio)
            return self.periodo[(self.obs[0], sexo)]
        if anio <= self.obs[-1]:
            return self.periodo[(anio, sexo)]
        if anio < self.anios_proy[0]:  # 2025: ni tabla observada ni proyectada
            self.anios_usados["sin_tabla_entre"].add(anio)
            return self.periodo[(self.obs[-1], sexo)]
        if anio > self.anios_proy[-1]:
            self.anios_usados["despues_proyeccion"].add(anio)
            return self.proy[(self.anios_proy[-1], sexo)]
        return self.proy[(anio, sexo)]

    def cohorte(self, sexo: str, nacimiento: int, desde: int = 15) -> np.ndarray:
        """q_a = q_a de la tabla del año nacimiento + a (2.6, opción 1). Las edades anteriores a `desde` no intervienen
        en ninguna medida (la carrera empieza después) y no se anotan en el registro de años sin tabla."""
        return np.array([self.q_anio(nacimiento + a, sexo, registrar=a >= desde)[a] for a in range(OMEGA)])

    def de_periodo(self, sexo: str, anio: int) -> np.ndarray:
        return self.q_anio(anio, sexo).copy()


def q_desde_lx(lx: dict[int, float]) -> np.ndarray:
    """q a partir de una columna lx (fixture del Excel: cierre lx × 0,4 desde 101 y 0 tras la última edad)."""
    n = max(lx) + 1
    q = np.ones(max(OMEGA, n + 1))
    for e in range(n):
        q[e] = 1 - (lx.get(e + 1, 0.0) / lx[e]) if lx[e] > 0 else 1.0
    return q[:max(OMEGA, n + 1)]


def lx_excel(qx_tabla: np.ndarray, radix: float = 100000.0, ult: int = 100, cierre: float = 0.4, hasta: int = 110) -> dict[int, float]:
    """lx de una tabla del INE con el cierre del Excel del tema 4 (lx × 0,4 desde 101 hasta 110)."""
    lx = {0: radix}
    for e in range(1, ult + 1):
        lx[e] = lx[e - 1] * (1 - qx_tabla[e - 1])
    for e in range(ult + 1, hasta + 1):
        lx[e] = lx[e - 1] * cierre
    return lx


def con_pensionistas(q: np.ndarray, k: float, desde: int) -> np.ndarray:
    """q' = min(1, k·q) para edades >= desde (2.6, opción 3). La edad de cierre de la tabla (q = 1) sigue con q = 1:
    k no reabre la tabla (así lo hace también m7_ref_excel.py, que no suma pagos después de la última edad)."""
    q2 = q.copy()
    t = q2[desde:]
    q2[desde:] = np.where(t >= 1.0, 1.0, np.minimum(1.0, k * t))
    return q2


def supervivencia(q: np.ndarray, desde: int) -> np.ndarray:
    """kp_desde para k = 0 .. len(q) - desde."""
    return np.concatenate(([1.0], np.cumprod(1 - q[desde:])))


def tpx(q: np.ndarray, x: int, n: int) -> float:
    return float(np.prod(1 - q[x:x + n]))


# ==============================================================================================
# 3. Medidas actuariales (sección 2)
# ==============================================================================================
def anualidad(q: np.ndarray, R: int, i: float) -> float:
    """ä_R prepagable, pensión constante en términos reales."""
    p = supervivencia(q, R)
    v = (1 + i) ** -np.arange(len(p))
    return float((p * v).sum())


def esperanza_vida(q: np.ndarray, R: int) -> float:
    """e_R completa aproximada: Σ_{k≥1} kp_R + 0,5."""
    return anualidad(q, R, 0.0) - 0.5


def vc_jub(C: dict[int, float], R: int, i: float) -> float:
    return sum(c * (1 + i) ** (R - t) for t, c in C.items())


def vc_apriori(C: dict[int, float], q: np.ndarray, x: int, R: int, i: float) -> float:
    pR = tpx(q, x, R - x)
    return sum(c * (1 + i) ** (R - t) * tpx(q, x, t - x) / pR for t, c in C.items())


def vp_jub(P: float, q: np.ndarray, R: int, i: float) -> float:
    return P * anualidad(q, R, i)


def anualidad_reversionaria(q_causante: np.ndarray, R: int, q_conyuge: np.ndarray, y: int, i: float) -> float:
    """ä_{R|y} con pagos desde k = 1: Σ v^k · kp_y · (1 − kp_R) (vidas independientes, 2.5)."""
    pR, py = supervivencia(q_causante, R), supervivencia(q_conyuge, y)
    n = min(len(pR), len(py))
    k = np.arange(n)
    t = (1 + i) ** -k * py[:n] * (1 - pR[:n])
    return float(t[1:].sum())


def vp_viudedad(V: float, q_causante, R, q_conyuge, y, i) -> float:
    return V * anualidad_reversionaria(q_causante, R, q_conyuge, y, i) if V else 0.0


def vp_viudedad_tramos(V: float, V65: float, q_causante, R, q_conyuge, y, i, edad_corte: int = EDAD_VIUDEDAD_65) -> float:
    """A5, variante del 60 %: V mientras el cónyuge tiene menos de `edad_corte` años y V65 desde que la cumple
    (RD 900/2018, art. 2.a y 3); mismas vidas independientes que `anualidad_reversionaria`."""
    pR, py = supervivencia(q_causante, R), supervivencia(q_conyuge, y)
    n = min(len(pR), len(py))
    k = np.arange(n)
    t = (1 + i) ** -k * py[:n] * (1 - pR[:n])
    antes = (y + k) < edad_corte
    return float(V * t[1:][antes[1:]].sum() + V65 * t[1:][~antes[1:]].sum())


# Convención de pagos mensuales (A10, solo para medir el efecto de la convención): cada importe anual se reparte en
# doce pagos iguales al inicio de cada mes y la supervivencia entre edades enteras se interpola linealmente.
def _s_lineal(p: np.ndarray, t: float) -> float:
    k = int(math.floor(t))
    if k >= len(p) - 1:
        return float(p[-1]) if k == len(p) - 1 and t == k else 0.0
    return float(p[k] - (t - k) * (p[k] - p[k + 1]))


def anualidad_mensual(q: np.ndarray, R: int, i: float) -> float:
    p = supervivencia(q, R)
    return sum(_s_lineal(p, k + j / 12) * (1 + i) ** -(k + j / 12) / 12 for k in range(len(p)) for j in range(12))


def vc_jub_mensual(C: dict[int, float], R: int, i: float) -> float:
    return sum(c / 12 * (1 + i) ** (R - t - j / 12) for t, c in C.items() for j in range(12))


def vc_apriori_mensual(C: dict[int, float], q: np.ndarray, x: int, R: int, i: float) -> float:
    p = supervivencia(q, x)  # p[n] = npx desde la edad x
    pR = tpx(q, x, R - x)
    return sum(c / 12 * (1 + i) ** (R - t - j / 12) * _s_lineal(p, t - x + j / 12) / pR for t, c in C.items() for j in range(12))


def biseccion(f, a=INTERVALO_TIR[0], b=INTERVALO_TIR[1], tol=1e-12) -> float:
    fa, fb = f(a), f(b)
    if fa == 0:
        return a
    if (fa > 0) == (fb > 0):
        return float("nan")
    for _ in range(400):
        m = (a + b) / 2
        fm = f(m)
        if (fm > 0) == (fa > 0):
            a, fa = m, fm
        else:
            b = m
        if b - a < tol:
            break
    return (a + b) / 2


@dataclass
class Flujos:
    """Todo lo necesario para las medidas de una persona en la edad R."""
    C: dict[int, float]  # cotización real por edad
    P: float  # pensión anual real de jubilación
    V: float  # pensión anual real de viudedad (0 si no hay)
    q: np.ndarray  # mortalidad de la persona (ya con k si es la de pensionistas)
    q_ine: np.ndarray  # mortalidad del INE de la persona antes de R (para el a priori)
    x: int
    R: int
    q_cony: np.ndarray | None = None
    y: int | None = None
    V65: float = 0.0  # pensión de viudedad desde que el cónyuge cumple 65 años (variante del 60 %); 0 = sin cambio
    mensual: bool = False  # convención de pagos mensuales (solo A10)
    g: float = 0.0  # crecimiento anual de la pensión (RA3: IPC previsto del tema 9 en la TIR nominal); 0 = constante

    def vp(self, i: float) -> float:
        if self.mensual:
            return self.P * anualidad_mensual(self.q, self.R, i)
        if self.g:
            return vp_jub(self.P, self.q, self.R, (1 + i) / (1 + self.g) - 1)
        return vp_jub(self.P, self.q, self.R, i)

    def vpv(self, i: float) -> float:
        if self.q_cony is None or not self.V:
            return 0.0
        if self.V65:
            return vp_viudedad_tramos(self.V, self.V65, self.q, self.R, self.q_cony, self.y, i)
        return vp_viudedad(self.V, self.q, self.R, self.q_cony, self.y, i)

    def vcj(self, i: float) -> float:
        return vc_jub_mensual(self.C, self.R, i) if self.mensual else vc_jub(self.C, self.R, i)

    def vca(self, i: float) -> float:
        if self.mensual:
            return vc_apriori_mensual(self.C, self.q_ine, self.x, self.R, i)
        return vc_apriori(self.C, self.q_ine, self.x, self.R, i)

    def mwr_j(self, i: float) -> float:
        return (self.vp(i) + self.vpv(i)) / self.vcj(i)

    def mwr_a(self, i: float) -> float:
        return (self.vp(i) + self.vpv(i)) / self.vca(i)

    def tir_j(self) -> float:
        return biseccion(lambda i: self.vp(i) + self.vpv(i) - self.vcj(i))

    def tir_a(self) -> float:
        return biseccion(lambda i: self.vp(i) + self.vpv(i) - self.vca(i))

    def _anualidad(self, i: float) -> float:
        return anualidad_mensual(self.q, self.R, i) if self.mensual else anualidad(self.q, self.R, i)

    def pension_equiv_j(self, i: float) -> float:
        return self.vcj(i) / self._anualidad(i)

    def pension_equiv_a(self, i: float) -> float:
        return self.vca(i) / self._anualidad(i)

    def edad_recuperacion(self, i: float = 0.0) -> float:
        """Primera edad s ≥ R en que la suma de pensiones cobradas desde R supera la de cotizaciones (sin
        mortalidad; con descuento i, ambas sumas llevadas a R)."""
        objetivo = self.vcj(i)
        acum = 0.0
        for s in range(self.R, OMEGA + 1):
            acum += self.P * (1 + i) ** -(s - self.R)
            if acum > objetivo:
                return float(s)
        return float("nan")


# ==============================================================================================
# 4. Reproducción del Excel del tema 4 (sección 9.1)
# ==============================================================================================
def perfil_excel() -> dict[int, float]:
    """Salario real por edad 20-69 de las hipótesis del Excel (9.1)."""
    w = {20: EXCEL_W0}
    f = 1.03
    for e in range(21, 65):
        if e == 31:
            f *= 1.01
        if e in (41, 58):
            f *= 0.98
        w[e] = w[e - 1] * f
    for e in range(65, 70):
        w[e] = w[64]
    return w


def flujos_excel(q: np.ndarray, R: int, P: float = 0.0, c: float = EXCEL_C) -> Flujos:
    w = perfil_excel()
    return Flujos(C={t: c * w[t] for t in range(EXCEL_X, R)}, P=P, V=0.0, q=q, q_ine=q, x=EXCEL_X, R=R)


def calibrar_k(q: np.ndarray, R: int, objetivo: float, i: float = 0.02) -> float:
    """k tal que ä_R(i) con q' = min(1, k·q) desde R valga objetivo (bisección en [0,2; 3])."""
    a, b = 0.2, 3.0
    for _ in range(200):
        m = (a + b) / 2
        if anualidad(con_pensionistas(q, m, R), R, i) > objetivo:
            a = m
        else:
            b = m
    return (a + b) / 2


def tabla_media(mort: Mortalidad, sexo: str, anios: tuple[int, ...]) -> np.ndarray:
    """A6: q de la media aritmética de las q de las tablas INE de periodo de `anios` (por edad), con el cierre del Excel
    del tema 4 (lx × 0,4 desde 101 hasta 110), igual que la tabla que usa la calibración con la tabla de 2020."""
    q = np.mean([mort.periodo[(a, sexo)][:100] for a in anios], axis=0)
    return q_desde_lx(lx_excel(q))


def k_pensionistas(mort: Mortalidad, q_excel_h: np.ndarray, anios: tuple[int, ...] | None = ANIOS_K
                   ) -> dict[tuple[str, str], float]:
    """k por sexo y grupo. Objetivo ä65 = K65 / P, con K65 el capital de las hipótesis del Excel del tema 4 y P la pensión
    del tema 4 con las tablas de pensionistas (OBJETIVOS_PENSIONISTAS). A6 (consulta del 9-dic-2026): k se calibra con la
    media de las tablas INE de periodo de `anios` (2015-2019: las tablas de pensionistas son de 2015-2020 y 2020 es un año
    de mortalidad anormalmente alta). `anios=None`: calibración anterior (hombres con la tabla INE 2020 del Excel,
    mujeres con la tabla INE 2020 mujeres del repositorio), solo para comparar. Una sola ä65 fija un punto de la tabla,
    no su forma por edades."""
    K65 = flujos_excel(q_excel_h, 65).vcj(EXCEL_R)
    out = {}
    for s in SEXOS:
        q = tabla_media(mort, s, anios) if anios else (q_excel_h if s == "hombres" else q_desde_lx(lx_excel(mort.periodo[(2020, s)])))
        for g, P in OBJETIVOS_PENSIONISTAS[s].items():
            out[(s, g)] = calibrar_k(q, 65, K65 / P)
    return out


# ==============================================================================================
# 5. Carrera, pensión inicial y cotizaciones
# ==============================================================================================
@dataclass
class Persona:
    id: str
    nacimiento: int
    edad_alta: int
    anios: int
    edad_jub: int

    @property
    def anio_alta(self) -> int:
        return self.nacimiento + self.edad_alta

    @property
    def anio_jub(self) -> int:
        return self.nacimiento + self.edad_jub

    def edades(self):
        return range(self.edad_alta, self.edad_alta + self.anios)


def base_real(d: DatosM7, persona: str, anio: int, edad: int) -> float:
    """Base mensual del año en euros de 2026 (la mínima y la máxima, con su tratamiento de años sin dato). M7b: desde 2026
    (primer año posterior a los datos observados de la base media), las de `Futuro`."""
    if d.futuro is not None and anio >= ANIO_REF:
        f = d.futuro
        bmin, bmax = f.base_minima_real(anio), f.base_maxima_real(anio)
        if persona == "A":
            return bmin
        if persona == "C":
            return bmax
        return min(max(f.base_media_real(anio) * d.perfil[tramo_edad(edad)], bmin), bmax)
    bmin, bmax = d.real_con_retro(d.base_min, anio), d.real_con_retro(d.base_max, anio)
    if persona == "A":
        return bmin
    if persona == "C":
        return bmax
    anios_bm = d.anios_base_media()
    y = max(anio, anios_bm[0])
    bm = d.base_media_nominal(y) * d.deflactor(y)
    return min(max(bm * d.perfil[tramo_edad(edad)], bmin), bmax)


def base_nominal(d: DatosM7, persona: str, anio: int, edad: int) -> float:
    """Base mensual nominal del año para el motor: la de base_real() pasada a euros corrientes del año con el IPC.
    Es decir, en los años sin dato (antes de 2000 en la mínima y la máxima), el valor real del primer año disponible.
    Antes del primer año del IPC (1992) no hay deflactor: se pasa la base de 1992, que solo cuenta como mes
    cotizado (test_m7 comprueba que esos años quedan fuera de la ventana de la base reguladora)."""
    y = max(anio, min(d.ipc_anual))
    return base_real(d, persona, y, edad) / d.deflactor(y)


def anios_retro_en_ventana(d: DatosM7, per: "Persona") -> list[int]:
    """Años de la ventana de la base reguladora cuyas bases vienen del tratamiento de años sin dato."""
    T = per.anio_jub
    v = int(_valor_en(d.periodo, T))
    if d.op25["aplicable"].get(T, 0) == 1:
        v = max(v, int(d.op25["ventana"][T]))
    primero = (T * 12 - 1 - v) // 12
    return [y for y in range(primero, T) if y < max(min(d.base_min), min(d.base_max))]


def cotizaciones(d: DatosM7, persona: str, per: Persona, tipo: str, viudedad: bool, mult: float = 1.0,
                 mei: bool = False) -> dict[int, float]:
    """C_t real por edad (paso 4): 12 × base × tipo. «imputable»: tipo imputable año a año (A1; con viudedad, el de
    jubilación más viudedad); «total»: tipo de contingencias comunes (empresa + trabajador; sin MEI, S7);
    «tema9»: 18,5 % constante × factor S6 con viudedad (variante y contraste con el tema 9). `mei` (M7b, variante de S7):
    suma el tipo total del MEI del año (DT 43.ª, 2023-2050); en «imputable», la parte de jubilación (el mismo cociente)."""
    out = {}
    for edad in per.edades():
        anio = per.nacimiento + edad
        if tipo == "imputable":
            c = d.tipo_imputable(anio, viudedad)
        elif tipo == "tema9":
            c = TIPO_IMPUTABLE_JUBILACION * (d.factor_viudedad_s6() if viudedad else 1.0)
        else:
            c = d.tipo_total(anio)
        if mei and tipo in ("imputable", "total"):
            c += d.tipo_mei(anio) * (d.ratio_jubilacion(anio, viudedad) if tipo == "imputable" else 1.0)
        out[edad] = 12 * base_real(d, persona, anio, edad) * c * mult
    return out


def situacion_familiar(viudedad: bool) -> str:
    """A5 (consulta del 9-dic-2026): el cónyuge tiene pensión propia (así no cumple los requisitos del 60 % del RD 900/2018),
    luego no está a cargo: «cónyuge no a cargo» con viudedad y «unipersonal» sin ella."""
    return "conyuge-no-a-cargo" if viudedad else "unipersonal"


def casos_motor(d: DatosM7, personas: list[Persona]) -> list[dict]:
    casos = []
    for per in personas:
        for pid in PERSONAS:
            for viu in (False, True):
                for sexo in ("hombre", "mujer"):
                    bases = {str(per.nacimiento + e): base_nominal(d, pid, per.nacimiento + e, e) for e in per.edades()}
                    casos.append({
                        "id": f"{per.id}-{pid}-{sexo}-{'viu' if viu else 'sola'}",
                        "nacimiento": f"{per.nacimiento}-01-01", "fechaJubilacion": f"{per.anio_jub}-01-01",
                        "desde": f"{per.anio_alta}-01", "hasta": f"{per.anio_alta + per.anios - 1}-12",
                        "basesPorAnio": bases, "situacionFamiliar": situacion_familiar(viu), "sexo": sexo,
                        **({"escenarioIpc": d.futuro.ipc} if d.futuro is not None and per.anio_jub > ANIO_REF else {})})
    return casos


def ejecutar_motor(casos: list[dict], entrada: Path, salida: Path) -> None:
    entrada.write_text(json.dumps(casos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "tsx", "scripts/m7-pension-inicial-motor.ts", str(entrada), str(salida)],
                   cwd=RAIZ_REPO, check=True)


def leer_motor(ruta: Path) -> dict[str, dict]:
    with open(ruta, newline="", encoding="utf-8") as fh:
        return {r["id"]: r for r in csv.DictReader(fh)}


# ---------- recálculo independiente en Python (prueba de concordancia 9.4) ----------
def _valor_en(serie: dict[int, float], anio: int):
    return serie[max(y for y in serie if y <= anio)]


def pension_inicial_python(d: DatosM7, per: Persona, pid: str, viudedad: bool) -> dict:
    """Base reguladora (regla general y opción de 25 años), porcentaje (M5), tope y mínimo con las reglas del
    año del hecho causante. Bases nominales de base_nominal(); actualización con el IPC mensual."""
    T = per.anio_jub
    mes_hc = T * 12  # enero de T (meses absolutos: año·12 + mes - 1)
    mes_previo = mes_hc - 1

    def base_mes(m: int) -> float | None:
        anio = m // 12
        edad = anio - per.nacimiento
        if anio < per.anio_alta or anio >= per.anio_alta + per.anios:
            return None
        return base_nominal(d, pid, anio, edad)

    def ipc(m: int) -> float:
        return d.ipc_mensual[f"{m // 12}-{m % 12 + 1:02d}"]

    def version(nombre: str) -> float:
        ys = sorted(int(k[:4]) for k in d.actualizacion if k.endswith(nombre))
        return d.actualizacion[f"{max(y for y in ys if y <= T)}-{nombre}"]

    nominales, ref = int(version("meses-nominales")), int(version("mes-indice-referencia"))
    mes_ref = mes_previo - ref

    def br(ventana: int, divisor: float, n: int) -> float:
        vals = []
        for i in range(1, ventana + 1):
            b = base_mes(mes_previo - i)
            if b is None:
                raise ValueError("laguna en la ventana: no prevista en las personas tipo")
            f = 1.0 if (i < ref or i <= nominales) else ipc(mes_ref) / ipc(mes_previo - i)
            if d.factor_minimo == "suelo-1":
                f = max(1.0, f)
            vals.append(b * f)
        return sum(sorted(vals, reverse=True)[:n]) / divisor

    pagas = 14
    v, dv = int(_valor_en(d.periodo, T)), _valor_en(d.divisor, T)
    reglas = {"general": br(v, dv, round(dv * 12 / pagas))}
    if d.op25["aplicable"].get(T, 0) == 1:
        v25, d25 = int(d.op25["ventana"][T]), d.op25["divisor"][T]
        reglas["opcion-25-anos"] = br(v25, d25, v25)
    regla = max(reglas, key=reglas.get)
    base_reg = reglas[regla]
    meses = per.anios * 12
    pct = porcentaje_m5(meses, _valor_en(d.escala, T))
    sin_tope = base_reg * pct / 100
    pmax = d.pension_max[T]
    pension = min(sin_tope, pmax)
    clase = "jub65" if per.edad_jub >= 65 else "jub-menor65"
    minimo = d.minimas[f"{T}-{clase}-{situacion_familiar(viudedad).replace('conyuge-a-cargo', 'conyuge-cargo').replace('conyuge-no-a-cargo', 'conyuge-no-cargo')}"] / pagas
    return {"base_reguladora": base_reg, "regla": regla, "porcentaje": pct, "sin_tope": sin_tope, "pension": pension,
            "complemento": max(0.0, minimo - pension), "meses": meses}


# ==============================================================================================
# 6. Recorrido de escenarios (paso 7)
# ==============================================================================================
@dataclass
class Contexto:
    d: DatosM7
    mort: Mortalidad
    k: dict[tuple[str, str], float]
    motor: dict[str, dict]
    anio_periodo: int
    k_2018: dict[tuple[str, str], float] | None = None  # A6: k con la tabla INE 2018 sola
    k_2020: dict[tuple[str, str], float] | None = None  # A6: k anteriores (tabla INE 2020), solo para comparar


def conyuge(sexo: str, per: Persona) -> tuple[str, int, int]:
    """Sexo, año de nacimiento y edad del cónyuge cuando la persona cumple R (S10)."""
    if sexo == "hombres":
        return "mujeres", per.nacimiento + DIF_EDAD_CONYUGE, per.edad_jub - DIF_EDAD_CONYUGE
    return "hombres", per.nacimiento - DIF_EDAD_CONYUGE, per.edad_jub + DIF_EDAD_CONYUGE


def mortalidad_de(ctx: Contexto, opcion: str, sexo: str, nacimiento: int, R: int, grupo: str,
                  desde: int) -> tuple[np.ndarray, np.ndarray]:
    """(q para las prestaciones, q del INE para el a priori). Pensionistas: k del grupo desde R (en el cónyuge, R es
    su edad cuando la persona se jubila y el grupo es «total», provisional)."""
    base = ctx.mort.cohorte(sexo, nacimiento, desde)
    if opcion == "ine_periodo":
        q = ctx.mort.de_periodo(sexo, ctx.anio_periodo)
        return q, q
    if opcion == "pensionistas":
        return con_pensionistas(base, ctx.k[(sexo, grupo)], R), base
    return base, base


def flujos_persona(ctx: Contexto, per: Persona, pid: str, sexo: str, mort: str, viudedad: bool, tipo: str,
                   complemento: bool, pct_viudedad: float = PCT_VIUDEDAD, mult: float = 1.0,
                   viudedad_65: bool = False, mensual: bool = False, mult_pension: float = 1.0,
                   mei: bool = False) -> tuple[Flujos, dict]:
    d = ctx.d
    m = ctx.motor[f"{per.id}-{pid}-{'hombre' if sexo == 'hombres' else 'mujer'}-{'viu' if viudedad else 'sola'}"]
    br = float(m["base_reguladora_mensual"])
    sin_min, con_min = float(m["pension_mensual_sin_minimos"]), float(m["pension_mensual_con_minimos"])
    pagas = int(m["pagas"])
    pension_mensual = con_min if complemento else sin_min
    sin_tope = br * float(m["porcentaje"]) / 100
    q, q_ine = mortalidad_de(ctx, mort, sexo, per.nacimiento, per.edad_jub, GRUPO_PENSIONISTA[pid], per.edad_alta)
    R = per.edad_jub
    q_c, y, V, V65 = None, None, 0.0, 0.0
    if viudedad:
        s_c, nac_c, y = conyuge(sexo, per)
        q_c, _ = mortalidad_de(ctx, mort, s_c, nac_c, y, "total", y)
        V = pagas * min(pct_viudedad * br, d.pension_maxima_real(per.anio_jub))
        if viudedad_65:
            V65 = pagas * min(PCT_VIUDEDAD_65 * br, d.pension_maxima_real(per.anio_jub))
    C = cotizaciones(d, pid, per, tipo, viudedad, mult, mei)
    f = Flujos(C=C, P=pagas * pension_mensual * mult_pension, V=V, q=q, q_ine=q_ine, x=per.edad_alta, R=R, q_cony=q_c, y=y, V65=V65,
               mensual=mensual)
    info = {"base_reguladora_mensual": br, "pension_mensual_sin_tope": sin_tope, "pension_mensual": sin_min,
            "complemento_mensual": con_min - sin_min if complemento else 0.0, "pension_anual": f.P,
            "estado_motor": m["estado"]}
    return f, info


def fila(ctx: Contexto, per: Persona, pid: str, sexo: str, mort: str, viudedad: bool, tipo: str, complemento: bool,
         **kw) -> dict:
    f, info = flujos_persona(ctx, per, pid, sexo, mort, viudedad, tipo, complemento, **kw)
    r = {"cohorte": per.nacimiento, "persona": pid, "sexo": sexo, "mortalidad": mort, "viudedad": "si" if viudedad else "no",
         "tipo_cotizacion": tipo, "complemento_minimos": "con" if complemento else "sin",
         "edad_alta": per.edad_alta, "edad_jubilacion": per.edad_jub, "anios_cotizados": per.anios, **info,
         "cotizado_total": sum(f.C.values()), "e_R": esperanza_vida(f.q, f.R), "a_R_2": anualidad(f.q, f.R, 0.02)}
    for i in TIPOS_DESCUENTO:
        n = int(round(i * 100))
        r[f"vp_jub_{n}"], r[f"vp_viu_{n}"] = f.vp(i), f.vpv(i)
        r[f"vc_jub_{n}"], r[f"vc_apriori_{n}"] = f.vcj(i), f.vca(i)
        r[f"mwr_jub_{n}"], r[f"mwr_apriori_{n}"] = f.mwr_j(i), f.mwr_a(i)
    r["tir_jub"], r["tir_apriori"] = f.tir_j(), f.tir_a()
    for i in TIPOS_DESCUENTO:
        n = int(round(i * 100))
        r[f"pension_equiv_jub_{n}"], r[f"pension_equiv_apriori_{n}"] = f.pension_equiv_j(i), f.pension_equiv_a(i)
    r["edad_recuperacion"] = f.edad_recuperacion()
    return r


PERSONA_1961 = Persona("c1961", NACIMIENTO, EDAD_ALTA, ANIOS_COTIZADOS, EDAD_JUB)
# 9.5: configuración del tema 9 (alta a los 30 en 1986, jubilación a los 67 en 2023)
PERSONA_TEMA9 = Persona("tema9", 1956, 30, 37, 67)


def preparar(regenerar_motor: bool = True, d: DatosM7 | None = None, carpeta: Path = AQUI) -> Contexto:
    d = d or DatosM7.cargar()
    mort = Mortalidad(d.m1)
    lx = {}
    with open(AQUI / "lx_ine2020_hombres_excel_tema4.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            lx[int(r["edad"])] = float(r["lx"])
    q_h = q_desde_lx(lx)
    k = k_pensionistas(mort, q_h)
    entrada, salida = carpeta / "m7_motor_entrada.json", carpeta / "m7_pension_inicial_motor.csv"
    if regenerar_motor:
        ejecutar_motor(casos_motor(d, [PERSONA_1961, PERSONA_TEMA9]), entrada, salida)
    return Contexto(d, mort, k, leer_motor(salida), anio_periodo=mort.obs[-1],
                    k_2018=k_pensionistas(mort, q_h, anios=(2018,)), k_2020=k_pensionistas(mort, q_h, anios=None))


def recorrer(ctx: Contexto, per: Persona = PERSONA_1961) -> pd.DataFrame:
    filas = [fila(ctx, per, pid, s, m, v, t, c)
             for pid in PERSONAS for s in SEXOS for m in MORTALIDADES for v in (False, True)
             for t in TIPOS_COTIZACION for c in (False, True)]
    return pd.DataFrame(filas)


def resumen(res: pd.DataFrame) -> pd.DataFrame:
    """12 filas: persona × sexo × viudedad, mortalidad INE de cohorte, sin complemento (S9 provisional), rango de
    tipo (imputable / total)."""
    b = res[(res.mortalidad == "ine_cohorte") & (res.complemento_minimos == "sin")]
    filas = []
    for (pid, s, v), g in b.groupby(["persona", "sexo", "viudedad"], sort=False):
        imp, tot = g[g.tipo_cotizacion == "imputable"].iloc[0], g[g.tipo_cotizacion == "total"].iloc[0]
        r = {"cohorte": imp.cohorte, "persona": pid, "sexo": s, "viudedad": v, "mortalidad": "ine_cohorte",
             "complemento_minimos": "sin", "pension_mensual": imp.pension_mensual, "e_R": imp.e_R}
        for col in ("mwr_jub_2", "mwr_apriori_2", "tir_jub", "tir_apriori", "mwr_jub_0", "mwr_apriori_0"):
            r[f"{col}_imputable"], r[f"{col}_total"] = imp[col], tot[col]
        filas.append(r)
    return pd.DataFrame(filas)


# Tema 9, diapositivas 62-67 (TIR confirmadas por el autor en la consulta del 10-dic-2026, RA3; docs/consulta-actuarial/
# RESPUESTA_2026-12-10.md): caso → (persona de M7, sexo, a priori nominal, a priori real, jubilación nominal,
# jubilación real, tasa de sustitución Ts). Todo en tanto por uno.
TEMA9 = {
    "E-1": ("C", "mujeres", 0.0536, 0.0310, 0.0556, 0.0329, 0.8622),
    "E-2": ("C", "hombres", 0.0458, 0.0234, 0.0503, 0.0276, 0.8622),
    "E-3": ("A", "mujeres", 0.0561, 0.0334, 0.0581, 0.0353, 0.7251),
    "E-4": ("A", "hombres", 0.0483, 0.0258, 0.0528, 0.0301, 0.7251),
    "E-5": ("B", "mujeres", 0.0552, 0.0325, 0.0573, 0.0345, 0.8480),
    "E-6": ("B", "hombres", 0.0475, 0.0250, 0.0520, 0.0293, 0.8480),
}
# TIR real del tema 9 (a priori, a la jubilación) por persona de M7 y sexo; la persona B es la «intermedia» del tema, cuya
# definición no se conoce (la de M7 es la base media × perfil por edad).
REF_TEMA9 = {(v[0], v[1]): (v[3], v[5]) for v in TEMA9.values()}
IPC_PREVISTO_TEMA9 = 0.0154  # crecimiento anual de la pensión en el tema 9 (media 2013-2022)
TOLERANCIA_TIR_NOMINAL_PP = 0.05  # RA3: fijada antes de calcular (docs/DISCREPANCIAS.md); no se modifica
TIPO_MEDIO_TEMA9 = {"C": 0.1853, "A": 0.1861, "B": 0.1855}  # medias ponderadas 1986-2022 del tema (A10)
# (nombre, datos, tipo de cotización). Datos «antes»: series desde 2000, como M7 antes de la consulta. RA3: sin la
# variante de pagos mensuales (el tema 9 usa pagos anuales, respuesta del 10-dic-2026).
VARIANTES_TEMA9 = (
    ("0 · M7 antes de la consulta (datos desde 2000, 18,5 %)", "antes", "tema9"),
    ("1 · solo cotizaciones 1986-1999 de las órdenes del BOE (A9)", "ahora", "tema9"),
    ("2 · solo tipo imputable año a año (A1)", "antes", "imputable"),
    ("3 · A9 + A1 (configuración actual de M7)", "ahora", "imputable"),
)


def pension_a_euros_2026(d: DatosM7, per: Persona) -> float:
    """Factor IPC(2026)/IPC(año de la jubilación): pasa la pensión inicial del motor (euros corrientes del año de la jubilación)
    a los euros de 2026 de las cotizaciones reales. Para la cohorte de 1961 (jubilación en 2026) vale 1."""
    return d.deflactor(per.anio_jub)


def contraste_tema9(ctx: Contexto, ctx_antes: Contexto) -> pd.DataFrame:
    """9.5 y A10: configuración del tema 9 (alta a los 30 en 1986, jubilación a los 67 en 2023, INE 2020 de periodo,
    pensión constante real) con cada variante, una a una. Dos columnas de TIR: `tir_*` con la pensión del motor tal cual
    (euros de 2023, con las cotizaciones en euros de 2026: lo que hacía la fase RA2) y `tir_*_coherente` con la pensión
    pasada a euros de 2026 (RA3: ver docs/DISCREPANCIAS.md)."""
    filas = []
    q2020 = {s: ctx.mort.de_periodo(s, 2020) for s in SEXOS}
    for nombre, datos, tipo in VARIANTES_TEMA9:
        c = ctx if datos == "ahora" else ctx_antes
        mult = pension_a_euros_2026(c.d, PERSONA_TEMA9)
        for pid in PERSONAS:
            for s in SEXOS:
                f, info = flujos_persona(c, PERSONA_TEMA9, pid, s, "ine_cohorte", False, tipo, False)
                f.q = f.q_ine = q2020[s]
                fc, _ = flujos_persona(c, PERSONA_TEMA9, pid, s, "ine_cohorte", False, tipo, False, mult_pension=mult)
                fc.q = fc.q_ine = q2020[s]
                ra, rj = REF_TEMA9[(pid, s)]
                ta, tj, tac, tjc = f.tir_a(), f.tir_j(), fc.tir_a(), fc.tir_j()
                filas.append({"variante": nombre, "persona": pid, "sexo": s, "pension_mensual": info["pension_mensual"],
                              "tir_apriori": ta, "tir_jub": tj, "ref_tema9_apriori": ra, "ref_tema9_jub": rj,
                              "dif_apriori_pp": (ta - ra) * 100, "dif_jub_pp": (tj - rj) * 100,
                              "tir_apriori_coherente": tac, "tir_jub_coherente": tjc,
                              "dif_apriori_coherente_pp": (tac - ra) * 100, "dif_jub_coherente_pp": (tjc - rj) * 100})
    return pd.DataFrame(filas)


def factor_equivalente_tema9(ctx: Contexto) -> pd.DataFrame:
    """A10 (RA2): factor por el que habría que multiplicar las cotizaciones de M7 (datos de ahora, pensión del motor tal
    cual) para que su TIR real coincida con la del tema 9 en las ocho comparaciones de los extremos. Diagnóstico, no un
    ajuste de M7. RA3: el factor se parece a IPC(2023)/IPC(2026) porque la pensión de 2023 se comparaba con cotizaciones en
    euros de 2026; la columna `ipc_2023_entre_2026` lo permite comprobar."""
    q2020 = {s: ctx.mort.de_periodo(s, 2020) for s in SEXOS}
    filas = []
    ref_ext = {k: v for k, v in REF_TEMA9.items() if k[0] in ("A", "C")}
    for nombre, tipo in (("A9 + A1 (tipo imputable año a año)", "imputable"), ("solo A9 (18,5 % constante)", "tema9")):
        for (pid, s), refs in ref_ext.items():
            r = {"variante": nombre, "persona": pid, "sexo": s, "ipc_2023_entre_2026": 1 / pension_a_euros_2026(ctx.d, PERSONA_TEMA9)}
            for k, (etq, ref) in enumerate((("apriori", refs[0]), ("jub", refs[1]))):
                def dif(mult):
                    f, _ = flujos_persona(ctx, PERSONA_TEMA9, pid, s, "ine_cohorte", False, tipo, False, mult=mult)
                    f.q = f.q_ine = q2020[s]
                    return (f.tir_a() if k == 0 else f.tir_j()) - ref
                a, b = 0.5, 1.5
                for _ in range(60):
                    m = (a + b) / 2
                    a, b = (m, b) if dif(m) > 0 else (a, m)
                r[f"factor_{etq}"] = (a + b) / 2
            filas.append(r)
    return pd.DataFrame(filas)


# ----------------------------------------------------------------------------------------------
# RA3 · prueba de la TIR nominal con la configuración del tema 9
# ----------------------------------------------------------------------------------------------
def base_nominal_corriente(d: DatosM7, pid: str, anio: int, edad: int) -> float:
    """Base mensual nominal del año (euros corrientes, sin pasar por el IPC de 2026). A y C: las series de bases mínima y máxima
    (órdenes del BOE desde 1986). B: base media × perfil acotada, pasada a euros corrientes con el IPC; antes de 1992 no hay IPC
    y se escala la base de 1992 con la evolución nominal de la base mínima (AVISO: es un supuesto de M7, la definición de la base
    intermedia del tema no se conoce)."""
    if pid == "A":
        return d.base_min[anio]
    if pid == "C":
        return d.base_max[anio]
    if anio >= min(d.ipc_anual):
        return base_nominal(d, "B", anio, edad)
    y0 = min(d.ipc_anual)
    return base_nominal(d, "B", y0, edad) * d.base_min[anio] / d.base_min[y0]


def cotizaciones_nominales(d: DatosM7, pid: str, per: Persona, tipo: str = "imputable") -> dict[int, float]:
    """C_t nominal por edad: 12 × base mensual nominal × tipo del año (sin deflactar), como el tema 9."""
    return {e: 12 * base_nominal_corriente(d, pid, per.nacimiento + e, e) * (d.tipo_imputable(per.nacimiento + e) if tipo == "imputable"
            else d.tipo_total(per.nacimiento + e)) for e in per.edades()}


def tipo_medio_ponderado(d: DatosM7, pid: str, per: Persona) -> float:
    """Tipo imputable medio de la carrera ponderado por la base nominal de cada año (cifra comparable con las medias del tema)."""
    w = {e: base_nominal_corriente(d, pid, per.nacimiento + e, e) for e in per.edades()}
    return sum(w[e] * d.tipo_imputable(per.nacimiento + e) for e in w) / sum(w.values())


def flujos_nominales_tema9(ctx: Contexto, pid: str, sexo: str) -> tuple[Flujos, dict]:
    """Flujos nominales de la configuración del tema 9: cotizaciones nominales prepagables desde 1986 a los 30 años, pensión nominal
    de 2023 (motor) que crece al 1,54 % anual y mortalidad INE 2020 de periodo."""
    f, info = flujos_persona(ctx, PERSONA_TEMA9, pid, sexo, "ine_cohorte", False, "imputable", False)
    f.C = cotizaciones_nominales(ctx.d, pid, PERSONA_TEMA9)
    f.g = IPC_PREVISTO_TEMA9
    f.q = f.q_ine = ctx.mort.de_periodo(sexo, 2020)
    return f, info


def confianza_m7(nom: pd.DataFrame) -> str:
    """Regla de la respuesta del 10-dic-2026 (criterio de docs/DECISIONES.md): «media» si las ocho comparaciones de base mínima y máxima
    de la TIR nominal quedan dentro de la tolerancia fijada; «baja» si alguna queda fuera."""
    ext = nom[nom.persona.isin(["A", "C"])]
    return "media" if len(ext) == 8 and (ext.dentro_de_tolerancia == "si").all() else "baja"


def deflactor_implicito(nominal: float, real: float) -> float:
    return (1 + nominal) / (1 + real) - 1


def contraste_nominal_tema9(ctx: Contexto) -> pd.DataFrame:
    """RA3: TIR nominal de M7 con la configuración del tema 9 frente a la columna nominal del tema (E-1 a E-6), con la TIR real de M7
    (con la pensión tal cual, como en RA2, y con la pensión en euros de 2026) y el deflactor implícito (1 + nominal)/(1 + real) − 1 de
    cada celda del tema y de M7. La tolerancia de la prueba (±0,05 puntos) solo se aplica a las personas de base mínima y máxima."""
    d = ctx.d
    mult = pension_a_euros_2026(d, PERSONA_TEMA9)
    q2020 = {s: ctx.mort.de_periodo(s, 2020) for s in SEXOS}
    filas = []
    for caso, (pid, s, na, ra, nj, rj, ts) in TEMA9.items():
        f, info = flujos_nominales_tema9(ctx, pid, s)
        r_mix, _ = flujos_persona(ctx, PERSONA_TEMA9, pid, s, "ine_cohorte", False, "imputable", False)
        r_coh, _ = flujos_persona(ctx, PERSONA_TEMA9, pid, s, "ine_cohorte", False, "imputable", False, mult_pension=mult)
        for g in (r_mix, r_coh):
            g.q = g.q_ine = q2020[s]
        anio_ult = PERSONA_TEMA9.anio_jub - 1
        base_ult = base_nominal_corriente(d, pid, anio_ult, PERSONA_TEMA9.edad_jub - 1)
        ts_m7 = info["pension_mensual"] * 14 / (12 * base_ult)
        for medida, nom_t, real_t, tn, tm, tc in (
                ("a priori", na, ra, f.tir_a(), r_mix.tir_a(), r_coh.tir_a()),
                ("a la jubilación", nj, rj, f.tir_j(), r_mix.tir_j(), r_coh.tir_j())):
            dif = (tn - nom_t) * 100
            filas.append({
                "caso": caso, "persona": pid, "sexo": s, "medida": medida,
                "tir_nominal_tema": nom_t, "tir_nominal_m7": tn, "dif_nominal_pp": dif,
                "dentro_de_tolerancia": ("si" if abs(dif) <= TOLERANCIA_TIR_NOMINAL_PP else "no") if pid in ("A", "C") else "no aplica",
                "tir_real_tema": real_t, "tir_real_m7_pension_2023": tm, "tir_real_m7_pension_2026": tc,
                "dif_real_pension_2023_pp": (tm - real_t) * 100, "dif_real_pension_2026_pp": (tc - real_t) * 100,
                "deflactor_implicito_tema": deflactor_implicito(nom_t, real_t),
                "deflactor_implicito_m7_pension_2023": deflactor_implicito(tn, tm),
                "deflactor_implicito_m7_pension_2026": deflactor_implicito(tn, tc),
                "ts_tema": ts, "ts_m7": ts_m7, "pension_mensual_m7": info["pension_mensual"],
                "pension_mensual_implicita_tema": ts * 12 * base_ult / 14 if pid in ("A", "C") else math.nan,
                "tipo_imputable_medio_tema": TIPO_MEDIO_TEMA9[pid], "tipo_imputable_medio_m7": tipo_medio_ponderado(d, pid, PERSONA_TEMA9)})
    return pd.DataFrame(filas)


def diagnostico_pension_persona_a(ctx: Contexto) -> pd.DataFrame:
    """RA3 (A10, punto 4): la Ts del tema 9 (72,51 %) implica una pensión de base mínima de ~725,12 €/mes frente a la de M7. No ajusta
    M7: recalcula la base reguladora de la persona A (jubilación en 2023, 25 años, divisor 350, 100 %) con otras lecturas de la
    actualización de bases y con las causas que apuntaba la consulta (complemento a mínimos, base mínima de referencia, lagunas)."""
    d, per = ctx.d, PERSONA_TEMA9
    T = per.anio_jub
    base_ult = d.base_min[T - 1]
    objetivo = TEMA9["E-3"][6] * 12 * base_ult / 14
    ventana, divisor = int(_valor_en(d.periodo, T)), _valor_en(d.divisor, T)
    anios = range(T - ventana // 12, T)
    ia = d.ipc_anual
    filas = []

    def anota(lectura: str, pension: float, nota: str = ""):
        filas.append({"lectura": lectura, "pension_mensual": pension, "dif_con_m7_pct": (pension / pm7 - 1) * 100,
                      "dif_con_tema_pct": (pension / objetivo - 1) * 100, "nota": nota})

    def br_anual(y_ref: int, anios_nominales: int) -> float:
        return sum(12 * d.base_min[y] * (1.0 if y > T - 1 - anios_nominales else ia[y_ref] / ia[y]) for y in anios) / divisor

    pm7 = float(ctx.motor[f"{per.id}-A-hombre-sola"]["pension_mensual_sin_minimos"])
    mot = ctx.motor[f"{per.id}-A-hombre-sola"]
    filas.append({"lectura": "Ts del tema 9 (72,51 %) × 12 × base de 2022 / 14", "pension_mensual": objetivo,
                  "dif_con_m7_pct": (objetivo / pm7 - 1) * 100, "dif_con_tema_pct": 0.0, "nota": "pensión que implica la Ts del tema"})
    anota("M7: bases mensuales, art. 209.1 (24 últimos meses sin actualizar, resto hasta el mes 25 antes del previo)", pm7,
          "el motor de la web con las reglas de 2023")
    anota("complemento a mínimos (unipersonal)", float(mot["pension_mensual_con_minimos"]),
          "no explica: el complemento sube la pensión un 10,9 % y no existe en la Ts de las demás personas")
    for y_ref in (2020, 2021, 2022):
        anota(f"bases anuales actualizadas con el IPC medio anual de {y_ref}, 2 últimos años sin actualizar",
              br_anual(y_ref, 2), "lectura anual alternativa; no es la de M7" if y_ref != 2020 else "equivale a la de M7 con otra granularidad")
    anota("bases sin actualizar", sum(12 * d.base_min[y] for y in anios) / divisor, "cota inferior")
    return pd.DataFrame(filas)


def variantes(ctx: Contexto) -> pd.DataFrame:
    """Variantes de la consulta del 9-dic-2026 sobre las 12 filas principales (mortalidad INE de cohorte, sin complemento):
    18,5 % del tema 9 (A1), complemento a mínimos de la persona A (A4), viudedad del 60 % desde que el cónyuge cumple 65
    años (A5) y k de pensionistas calibrados de otro modo (A6)."""
    per = PERSONA_1961
    filas = []

    def anota(nombre, pid, s, mo, v, t, c, c_ctx=ctx, **kw):
        r = fila(c_ctx, per, pid, s, mo, v, t, c, **kw)
        filas.append({"variante": nombre, "persona": pid, "sexo": s, "viudedad": "si" if v else "no", "tipo_cotizacion": t,
                      "mortalidad": mo, "complemento_minimos": "con" if c else "sin",
                      "pension_mensual": r["pension_mensual"], "complemento_mensual": r["complemento_mensual"],
                      "tir_jub": r["tir_jub"], "tir_apriori": r["tir_apriori"],
                      "mwr_jub_2": r["mwr_jub_2"], "mwr_apriori_2": r["mwr_apriori_2"]})

    for pid in PERSONAS:
        for s in SEXOS:
            for v in (False, True):
                anota("tipo del tema 9 (18,5 % constante)", pid, s, "ine_cohorte", v, "tema9", False)
                for t in TIPOS_COTIZACION:
                    anota("pensionistas, k de la media INE 2015-2019 (principal)", pid, s, "pensionistas", v, t, False)
                    anota("pensionistas, k de la tabla INE 2018", pid, s, "pensionistas", v, t, False,
                          c_ctx=replace(ctx, k=ctx.k_2018))
                    anota("pensionistas, k de la tabla INE 2020 (calibración anterior)", pid, s, "pensionistas", v, t, False,
                          c_ctx=replace(ctx, k=ctx.k_2020))
    for s in SEXOS:
        for v in (False, True):
            for t in TIPOS_COTIZACION:
                anota("complemento a mínimos (persona A)", "A", s, "ine_cohorte", v, t, True)
    for pid in PERSONAS:
        for s in SEXOS:
            for t in TIPOS_COTIZACION:
                anota("viudedad del 60 % desde que el cónyuge cumple 65 años", pid, s, "ine_cohorte", True, t, False,
                      viudedad_65=True)
    return pd.DataFrame(filas)


def ext_nom(nom: pd.DataFrame) -> pd.DataFrame:
    return nom[nom.persona.isin(["A", "C"])]


def escribir_leeme(ctx: Contexto, res: pd.DataFrame, t9: pd.DataFrame, var: pd.DataFrame, nom: pd.DataFrame) -> None:
    d, mort = ctx.d, ctx.mort
    commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=RAIZ_REPO, capture_output=True, text=True).stdout.strip()
    ficheros = d.ficheros + [AQUI / "lx_ine2020_hombres_excel_tema4.csv", AQUI / "m7_pension_inicial_motor.csv",
                             AQUI / "m7_motor_entrada.json"]
    L = [f"LEEME de la ejecución de M7 ({date.today().isoformat()})", "",
         f"Commit del repositorio en la ejecución: {commit} (más los cambios sin confirmar de la rama de M7).",
         "Versión de la especificación: M7_especificacion.md, versión 1 (9-dic-2026).", "",
         "PARÁMETROS (todos provisionales salvo indicación; sección 11 de la especificación)",
         f"- Euros constantes de {ANIO_REF} con el IPC medio anual (data/parametros/ipc-indice-mensual.json); para {ANIO_REF}, "
         f"media de los {d.meses_ipc_ref} meses publicados (S1).",
         "- Tipo imputable a jubilación, año a año [CONSULTA A1, 9-dic-2026]: tipo de contingencias comunes total del año × "
         "(obligaciones de jubilación / obligaciones de las prestaciones contributivas del Sistema: suma de pensiones + suma de "
         "subsidios y otras prestaciones; el complemento a mínimos queda fuera desde 2015 porque la ejecución lo recoge aparte). "
         "Es un reparto propio de M7: ninguna norma separa qué parte de la cotización por contingencias comunes financia la "
         f"jubilación. Con viudedad, el numerador suma las obligaciones de viudedad. Años con dato: {min(d.ratio_jub)}-{max(d.ratio_jub)} "
         "(liquidaciones 2010-2016, comparativa de 2017 y ejecución del cuarto trimestre 2018-2025). "
         f"Antes de {min(d.ratio_jub)} (AVISO): el cociente del primer año ({d.ratio_jub[min(d.ratio_jub)]:.4f}). "
         "Limitaciones: el denominador incluye las prestaciones por contingencias profesionales que la fuente no separa "
         "(el tipo imputable queda algo bajo); hasta 2014 el complemento a mínimos está dentro de las cinco clases de pensión y "
         "no se puede separar (numerador y denominador lo incluyen).",
         "  Cociente jubilación / prestaciones contributivas por año: " +
         "; ".join(f"{y} {d.ratio_jub[y]:.4f}" for y in sorted(d.ratio_jub)) + ".",
         f"- Variante «tema 9»: {TIPO_IMPUTABLE_JUBILACION:.3f} constante (cifra del resumen del temario, sin verificar en la "
         f"diapositiva) y, con viudedad, × {d.factor_viudedad_s6():.6f} = (gasto jubilación + viudedad) / gasto jubilación de 2025 "
         "(data/sistema/presupuesto-ss-ejecucion.csv). Solo en m7_variantes.csv y m7_contraste_tema9.csv.",
         "- Tipo total: contingencias comunes de empresa y trabajador del año (tipo-cc-empresa + tipo-cc-trabajador); MEI fuera [CONSULTA S7].",
         f"- Tipos de descuento reales: {', '.join(f'{i:.0%}' for i in TIPOS_DESCUENTO)} [CONSULTA S8].",
         "- Complemento a mínimos: las medidas se dan sin él y con él; m7_resumen.csv usa «sin» [CONSULTA S9].",
         f"- Viudedad: {PCT_VIUDEDAD:.0%} de la base reguladora de la jubilación, con el tope de la pensión máxima, desde el aniversario "
         f"siguiente al fallecimiento; cónyuge {DIF_EDAD_CONYUGE} años menor (persona hombre) o mayor (persona mujer; diferencia de edad "
         "SIN FUENTE: el dato está en el INE, Movimiento Natural de la Población, por descargar), vidas independientes, "
         "cónyuge con pensión propia [CONSULTA A5, 9-dic-2026]: así no cumple los requisitos del 60 % (RD 900/2018, art. 2: 65 años o más, "
         "sin otro derecho a pensión pública, ingresos bajo el límite). Sin complemento a mínimos en la viudedad. Se excluye la viudedad "
         "causada antes de la jubilación: la medida a priori queda algo baja por esa exclusión.",
         f"  Variante: {PCT_VIUDEDAD_65:.0%} desde que el cónyuge cumple {EDAD_VIUDEDAD_65} años (cónyuge sin pensión propia ni rentas), con el "
         "mismo tope; en m7_variantes.csv.",
         "- Situación familiar para los mínimos: unipersonal sin viudedad; cónyuge no a cargo con viudedad (el cónyuge tiene pensión propia).",
         "- Complemento a mínimos [CONSULTA A4]: medida principal SIN complemento (lo paga el Estado, no las cotizaciones; el cociente mide lo "
         "cobrado por lo cotizado); la persona A se da también con él en m7_variantes.csv.",
         "- Base mínima: la serie base-minima-rg (grupos 4 a 7, mensual; los grupos 8 a 11 tienen la misma base diaria) [CONSULTA S14].",
         "- Sin hijos (S12), sin rentas, lecturas por defecto del motor (src/engine/config/lecturas-por-defecto.json).", "",
         "MORTALIDAD",
         "- INE de cohorte: q_a de la tabla del año nacimiento + a (data/demografia/mortalidad-ine.csv; proyecciones de M1, "
         "exportar_qx_proyectadas, sin la corrección de Lexis).",
         f"  Años sin tabla tratados así: anteriores a {mort.obs[0]}: tabla de {mort.obs[0]} {sorted(mort.anios_usados['anterior_primera']) or '(ninguno usado)'}; "
         f"entre la última observada ({mort.obs[-1]}) y la primera proyectada ({mort.anios_proy[0]}): la de {mort.obs[-1]} "
         f"{sorted(mort.anios_usados['sin_tabla_entre'])}; posteriores a {mort.anios_proy[-1]}: la de {mort.anios_proy[-1]}.",
         f"- Tramo abierto (100 y más): q = 1 − exp(−1/e100) constante hasta {OMEGA - 1} años, donde q = 1 (decisión de M7).",
         f"- INE de periodo: tabla de {ctx.anio_periodo} (último año publicado en data/demografia).",
         "- Pensionistas (aproximación provisional, k·q desde R) [CONSULTA 2.6, A6]: k calibrado con la MEDIA de las tablas INE de "
         f"periodo {ANIOS_K[0]}-{ANIOS_K[-1]} (media aritmética de las q por edad, con el cierre del Excel: lx × 0,4 desde 101): " +
         "; ".join(f"{s} {g}: k = {v:.6f}" for (s, g), v in sorted(ctx.k.items())) +
         ". Antes (tabla INE 2020, año de mortalidad anormalmente alta): " +
         "; ".join(f"{s} {g}: k = {v:.6f}" for (s, g), v in sorted(ctx.k_2020.items())) +
         ". Con la tabla de 2018 sola: " + "; ".join(f"{s} {g}: k = {v:.6f}" for (s, g), v in sorted(ctx.k_2018.items())) +
         ". Objetivo: ä65 = K65/P con la pensión del tema 4 y las tablas VVRP15-20 (no están en el repositorio). LIMITACIÓN: una sola "
         "ä65 fija un único punto de la tabla, no su forma por edades. Persona A: grupo bajo; B: total; C: alto. Cónyuge: k «total» de "
         "su sexo desde su edad al jubilarse la persona.", "",
         "DATOS QUE FALTAN Y TRATAMIENTO (docs/PENDIENTE_DATOS.md)",
         f"- Bases mínima (grupos 4-7) y máxima (grupo 1) y tipos de contingencias comunes {min(d.base_min)}-1999 [A9]: de las órdenes anuales de "
         "cotización del BOE (y, en 1986 y 1987, de los reales decretos 2475/1985 y 41/1987), en pesetas, convertidas con 166,386 pesetas por euro "
         "(data/parametros/*-1986-1999.json; descargas en data-raw/boe/LEEME-ra2.txt). El tipo de 1996 se arrastra del de 1995 porque la orden "
         "de 1996 prorroga la de 1995 (confianza media). La orden de 1990 fija las bases desde el 1 de febrero de 1990. "
         f"IPC [RD]: índice mensual de {min(d.ipc_anual)} a 1991 de la serie IPC2401 del INE (base 1992) enlazada con el mismo coeficiente que el tramo "
         "de 1992-2000 (data/parametros/ipc-indice-mensual-1986-1991.json, confianza media); las bases de 1986-1991 se pasan a euros de 2026 con el IPC medio "
         "de cada año (antes de la fase RD, con el deflactor plano de 1992). La ventana de la base reguladora de 2026 empieza en 2001: la pensión no cambia.",
         f"- Base media del RG: primer año completo {min(d.base_media_obs)}; {min(d.cn_rem)}-{min(d.base_media_obs) - 1} retropolada con la "
         f"remuneración por asalariado (puestos) de la Contabilidad Nacional del INE (data/macro/salario-medio-definiciones.json); "
         f"{PERSONA_1961.anio_alta}-{min(d.cn_rem) - 1}: valor real de {min(d.cn_rem)}. La retropolación usa la TASA acumulada de la "
         "remuneración por asalariado (nivel de 2018 × CN(año)/CN(2018)), no su nivel; escalar la serie de la CN no cambia la base "
         "media (prueba en test_m7.py). La base media retropolada entra en la ventana de la base reguladora de la persona B y mueve "
         "también su pensión.",
         f"- IPC: índice mensual desde {min(d.ipc_anual)} (1986-1991 enlazado, RD); los años anteriores solo intervienen a través del valor real constante.",
         f"- Tipos de cotización: años intermedios sin dato {d.anios_sin_tipo()}: el del año anterior (el anterior y el siguiente coinciden).",
         "- Mortalidad de 2025 con la tabla de 2024 y, después de 2075, la de 2075 (consulta A9: de acuerdo).",
         "- Pensión inicial: al motor se le pasan las bases nominales = base real / deflactor del año; en los años sin dato, el "
         "valor real del primer año disponible. Ventana de 2026 (cohorte de 1961): años con tratamiento en la ventana "
         f"{anios_retro_en_ventana(d, PERSONA_1961)}; ventana de 2023 (configuración del tema 9): {anios_retro_en_ventana(d, PERSONA_TEMA9)}. "
         f"Antes de {min(d.ipc_anual)} (sin IPC) se pasa la base de {min(d.ipc_anual)}, que solo cuenta como mes cotizado.",
         "- Tablas de pensionistas VVRP15-20: no están en el repositorio (aproximación k·q).", "",
         "PENSIÓN INICIAL: motor de la web (scripts/m7-pension-inicial-motor.ts, salida m7_pension_inicial_motor.csv); "
         "M5 no admite bases nominales históricas (S13). Recalculada en Python en test_m7.py (9.4).", "",
         "PRUEBA DE LA TIR NOMINAL CON EL TEMA 9 [RA3, consulta del 10-dic-2026]: cotizaciones nominales (base mensual × 12 × tipo imputable "
         "del año, sin deflactar, anual prepagable desde 1986 a los 30 años), pensión nominal de 2023 del motor que crece al "
         f"{IPC_PREVISTO_TEMA9 * 100:.2f} % anual y mortalidad INE 2020 de periodo. Tolerancia fijada antes de calcular: ±{TOLERANCIA_TIR_NOMINAL_PP} puntos. "
         f"Ocho comparaciones de base mínima y máxima: {int((ext_nom(nom).dentro_de_tolerancia == 'si').sum())} dentro de la tolerancia; "
         f"mayor diferencia {ext_nom(nom).dif_nominal_pp.abs().max():.3f} puntos. Confianza de M7: {confianza_m7(nom)}. "
         "La base intermedia (E-5, E-6) es la persona B de M7 (base media × perfil por edad); la definición de la base intermedia del tema 9 no se conoce. "
         f"Las cotizaciones anteriores a {min(ctx.d.ipc_anual)} de la persona B escalan la base de {min(ctx.d.ipc_anual)} con la evolución nominal de la base mínima (sin IPC). "
         "Deflactor implícito = (1 + TIR nominal)/(1 + TIR real) − 1: ver m7_contraste_tema9_nominal.csv.",
         "El contraste real con el tema 9 de la fase RA2 comparaba la pensión de 2023 (euros de 2023) con cotizaciones en euros de 2026: "
         f"con la pensión en euros de 2026 (factor IPC 2026/IPC 2023 = {pension_a_euros_2026(ctx.d, PERSONA_TEMA9):.4f}) el deflactor implícito de M7 "
         "pasa a coincidir con el del tema (columnas *_pension_2026 del CSV). Las personas de la cohorte de 1961 (jubilación en 2026) no se ven afectadas.", "",
         f"SALIDAS: m7_resultados.csv ({len(res)} filas), m7_resumen.csv (12 filas), m7_variantes.csv ({len(var)} filas), "
         f"m7_contraste_tema9.csv ({len(t9)} filas: {len(VARIANTES_TEMA9)} variantes × 6), m7_contraste_tema9_factor.csv, "
         f"m7_contraste_tema9_nominal.csv ({len(nom)} filas: 6 casos × 2 medidas), m7_diagnostico_persona_a.csv.", "",
         "FICHEROS USADOS (SHA-256, 16 primeros caracteres)"]
    for p in ficheros:
        L.append(f"- {p.relative_to(RAIZ_REPO)}  {huella(p)}")
    (AQUI / "LEEME_ejecucion.txt").write_text("\n".join(L) + "\n", encoding="utf-8")


# ----------------------------------------------------------------------------------------------
# RD · contraste de la aproximación k·q con la esperanza de vida a 65 años publicada de los pensionistas
# ----------------------------------------------------------------------------------------------
# Pérez-Salamero González, Regúlez-Castillo, Vidal-Meliá y Ventura-Marco (2022), International Journal for Equity in Health 21:96,
# tabla 6 (percentil 50 y límites del intervalo del 95 %), hombres pensionistas de jubilación del Régimen General que se jubilan a la
# edad legal, periodo P3 = 2015-2018, por nivel de pensión inicial. NO son las tablas VVRP15-20 (el artículo no publica q por edad).
LE65_PUBLICADA_P3 = {"bajo": (18.73, 19.23, 19.72), "medio-bajo": (19.97, 20.21, 20.46), "medio-alto": (20.71, 21.17, 21.63),
                     "alto": (21.39, 21.80, 22.21)}


def comparacion_le65_publicada(ctx: "Contexto") -> pd.DataFrame:
    q_ine = tabla_media(ctx.mort, "hombres", ANIOS_K)
    filas = [{"grupo": "INE, media de las tablas de periodo 2015-2019 (sin k)", "k": 1.0, "e65_m7": esperanza_vida(q_ine, 65),
              "e65_publicada_p50": None, "e65_publicada_p2_5": None, "e65_publicada_p97_5": None, "dentro_del_intervalo_95": None}]
    for g in ("bajo", "total", "alto"):
        k = ctx.k[("hombres", g)]
        e = esperanza_vida(con_pensionistas(q_ine, k, 65), 65)
        pub = LE65_PUBLICADA_P3.get(g)
        filas.append({"grupo": f"k·q, hombres, grupo {g}", "k": k, "e65_m7": e,
                      "e65_publicada_p50": pub[1] if pub else None, "e65_publicada_p2_5": pub[0] if pub else None,
                      "e65_publicada_p97_5": pub[2] if pub else None,
                      "dentro_del_intervalo_95": ("si" if pub[0] <= e <= pub[2] else "no") if pub else None})
    for g in ("medio-bajo", "medio-alto"):
        pub = LE65_PUBLICADA_P3[g]
        filas.append({"grupo": f"publicada, nivel {g} (sin grupo equivalente en M7)", "k": None, "e65_m7": None, "e65_publicada_p50": pub[1],
                      "e65_publicada_p2_5": pub[0], "e65_publicada_p97_5": pub[2], "dentro_del_intervalo_95": None})
    return pd.DataFrame(filas)


# ----------------------------------------------------------------------------------------------
# RD · contraste (no bloqueante) con el FdEA publicado (A7)
# ----------------------------------------------------------------------------------------------
# Devesa, Domínguez, Encinas y Meneu (2025), Fedea, Estudios sobre la Economía Española 2025/20, epígrafe 3.3 y tabla 4 (altas de
# jubilación de 2023, MCVL2023): FdEA = VAAP / VAAC con 2,24 % real para valorar las cotizaciones (crecimiento real medio del PIB
# 1984-2024) y 1,22-1,23 % para valorar las pensiones (crecimiento 2024-2070 del Ageing Report 2024): 1,72 (con complementos) y 1,61
# (contributivo); con 2,24 % en las dos: 1,54 y 1,44. Instituto de Actuarios Españoles (2025), tablas 4 y 5: individuo tipo de 40 años
# cotizados, jubilación a los 65 en 2025, bases medias, tipo de jubilación del 16,37-16,78 %, los mismos tipos de interés: 1,69.
TIPO_COTIZACIONES_PUBLICADO = 0.0224
TIPO_PENSIONES_PUBLICADO = 0.0122


def contraste_fdea_publicado(ctx: "Contexto") -> pd.DataFrame:
    """MWR a la jubilación y a priori con dos tipos (cotizaciones capitalizadas al 2,24 % hasta R y pensiones valoradas al 1,22 % en R)
    y con el 2,24 % en los dos lados, para las personas de la cohorte de 1961 con la mortalidad INE de cohorte, tipo imputable
    año a año y sin complemento a mínimos. Frente al 1,69 del IAE (2025) para 40 años y 65 años de bases medias. No ajusta M7."""
    filas = []
    for pid in PERSONAS:
        for s in SEXOS:
            f, _ = flujos_persona(ctx, PERSONA_1961, pid, s, "ine_cohorte", False, "imputable", False)
            ic, ip = TIPO_COTIZACIONES_PUBLICADO, TIPO_PENSIONES_PUBLICADO
            filas.append({"persona": pid, "sexo": s, "tipo_imputable_medio_m7": tipo_medio_ponderado(ctx.d, pid, PERSONA_1961),
                          "fdea_a_la_jubilacion_dos_tipos": f.vp(ip) / f.vcj(ic), "fdea_a_priori_dos_tipos": f.vp(ip) / f.vca(ic),
                          "fdea_a_la_jubilacion_2_24_en_ambos": f.vp(ic) / f.vcj(ic), "fdea_a_priori_2_24_en_ambos": f.vp(ic) / f.vca(ic),
                          "tir_a_la_jubilacion": f.tir_j(), "tir_a_priori": f.tir_a()})
    df = pd.DataFrame(filas)
    medias = df.groupby("persona", as_index=False).mean(numeric_only=True)
    medias["sexo"] = "media de hombres y mujeres (aproximación a la tabla unisex del IAE)"
    return pd.concat([df, medias], ignore_index=True)


# ----------------------------------------------------------------------------------------------
# RD · diagnóstico del tipo imputable en el contraste nominal con el tema 9 (no es un ajuste)
# ----------------------------------------------------------------------------------------------
def _tir_nominal_con(ctx: Contexto, pid: str, sexo: str, cot, g: float | None = None, mult_pension: float = 1.0) -> tuple[float, float]:
    """(TIR a priori, TIR a la jubilación) nominales de la configuración del tema 9 con las cotizaciones `cot` (dict edad -> importe)."""
    f, _ = flujos_nominales_tema9(ctx, pid, sexo)
    f.C = cot
    f.P *= mult_pension
    if g is not None:
        f.g = g
    return f.tir_a(), f.tir_j()


def diagnostico_tipo_tema9(ctx: Contexto) -> pd.DataFrame:
    """RD (paso 3): M7 usa un tipo imputable medio del 17,7-17,8 % (ponderado por la base) frente al 18,53 % (C) y 18,61 % (A) del
    tema 9, y aun así la persona C cuadra. Se ejecuta la TIR nominal con (1) el tipo año a año de M7, (2) el tipo constante del tema,
    (3) el tipo año a año escalado para que su media ponderada por la base sea la del tema; y, a partir de (2), la sensibilidad de la
    TIR a otras diferencias posibles (momento de pago de las cotizaciones, base de un año antes o después, revalorización de la pensión
    ±0,1 puntos, cotización solo de 25 años...) para ver cuál compensa la diferencia de tipo. No se modifica M7."""
    d, per = ctx.d, PERSONA_TEMA9
    filas = []
    for pid in ("C", "A", "B"):
        objetivo = TIPO_MEDIO_TEMA9[pid]
        bases = {e: base_nominal_corriente(d, pid, per.nacimiento + e, e) for e in per.edades()}
        medio = tipo_medio_ponderado(d, pid, per)
        k = objetivo / medio
        c_m7 = {e: 12 * bases[e] * d.tipo_imputable(per.nacimiento + e) for e in bases}
        c_const = {e: 12 * bases[e] * objetivo for e in bases}
        c_esc = {e: v * k for e, v in c_m7.items()}
        # sensibilidades a otras diferencias, sobre el tipo constante del tema
        c_fin = {e + 1: v for e, v in c_const.items()}  # pago a final de año (un año menos de capitalización)
        c_base_antes = {e: 12 * (base_nominal_corriente(d, pid, per.nacimiento + e - 1, e - 1) if e > per.edad_alta else bases[e]) * objetivo for e in bases}
        c_base_despues = {e: 12 * (base_nominal_corriente(d, pid, per.nacimiento + e + 1, e + 1) if e < per.edad_jub - 1 else bases[e]) * objetivo for e in bases}
        escenarios = [
            ("1 · tipo año a año de M7", c_m7, None),
            ("2 · tipo constante del tema", c_const, None),
            ("3 · tipo año a año escalado a la media del tema", c_esc, None),
            ("S1 · sobre 2: cotizaciones pagadas a final de año", c_fin, None),
            ("S2 · sobre 2: base de cada año sustituida por la del año anterior", c_base_antes, None),
            ("S3 · sobre 2: base de cada año sustituida por la del año siguiente", c_base_despues, None),
            ("S4 · sobre 2: pensión revalorizada 0,1 puntos más (1,64 %)", c_const, IPC_PREVISTO_TEMA9 + 0.001),
            ("S5 · sobre 2: pensión revalorizada 0,1 puntos menos (1,44 %)", c_const, IPC_PREVISTO_TEMA9 - 0.001),
            ("S6 · sobre 2: pensión inicial implícita en la Ts del tema", c_const, None, "ts"),
            ("S7 · sobre 2: pensión de la Ts del tema y cotizaciones a final de año", c_fin, None, "ts"),
        ]
        for s in SEXOS:
            tema = next(v for v in TEMA9.values() if v[0] == pid and v[1] == s)
            ref = {"a priori": tema[2], "a la jubilación": tema[4]}  # TIR nominales del tema
            base2 = _tir_nominal_con(ctx, pid, s, c_const)
            f0, info0 = flujos_nominales_tema9(ctx, pid, s)
            base_ult = base_nominal_corriente(d, pid, per.anio_jub - 1, per.edad_jub - 1)
            mult_ts = tema[6] * 12 * base_ult / 14 / info0["pension_mensual"]  # pensión implícita en la Ts del tema / la de M7
            for esc in escenarios:
                nombre, cot, g = esc[:3]
                if len(esc) > 3 and pid == "B":  # la Ts del tema no corresponde a la persona B de M7 (definición de la base intermedia desconocida)
                    continue
                ta, tj = _tir_nominal_con(ctx, pid, s, cot, g, mult_ts if len(esc) > 3 else 1.0)
                for medida, t, b2 in (("a priori", ta, base2[0]), ("a la jubilación", tj, base2[1])):
                    filas.append({
                        "persona": pid, "sexo": s, "medida": medida, "escenario": nombre,
                        "tipo_medio_ponderado": sum(cot[e] for e in cot) / (12 * sum(bases.values())),
                        "tir_nominal_m7": t, "tir_nominal_tema": ref[medida], "dif_con_tema_pp": (t - ref[medida]) * 100,
                        "dif_con_escenario_2_pp": (t - b2) * 100,
                        "dif_con_m7_actual_pp": (t - (_tir_nominal_con(ctx, pid, s, c_m7)[0 if medida == "a priori" else 1])) * 100})
    return pd.DataFrame(filas)


def main(argv: list[str]) -> None:
    ctx = preparar(regenerar_motor="--sin-motor" not in argv)
    res = recorrer(ctx)
    res.to_csv(AQUI / "m7_resultados.csv", index=False, float_format="%.10g")
    rs = resumen(res)
    rs.to_csv(AQUI / "m7_resumen.csv", index=False, float_format="%.10g")
    with tempfile.TemporaryDirectory() as tmp:
        ctx_antes = preparar(regenerar_motor=True, d=DatosM7.cargar(con_1986_1999=False), carpeta=Path(tmp))
        t9 = contraste_tema9(ctx, ctx_antes)
    t9.to_csv(AQUI / "m7_contraste_tema9.csv", index=False, float_format="%.10g")
    fe = factor_equivalente_tema9(ctx)
    fe.to_csv(AQUI / "m7_contraste_tema9_factor.csv", index=False, float_format="%.10g")
    nom = contraste_nominal_tema9(ctx)
    nom.to_csv(AQUI / "m7_contraste_tema9_nominal.csv", index=False, float_format="%.10g")
    diagnostico_pension_persona_a(ctx).to_csv(AQUI / "m7_diagnostico_persona_a.csv", index=False, float_format="%.10g")
    comparacion_le65_publicada(ctx).to_csv(AQUI / "m7_comparacion_le65_pensionistas.csv", index=False, float_format="%.6g")
    contraste_fdea_publicado(ctx).to_csv(AQUI / "m7_contraste_fdea_publicado.csv", index=False, float_format="%.6g")
    diagnostico_tipo_tema9(ctx).to_csv(AQUI / "m7_diagnostico_tipo_tema9.csv", index=False, float_format="%.8g")
    var = variantes(ctx)
    var.to_csv(AQUI / "m7_variantes.csv", index=False, float_format="%.10g")
    escribir_leeme(ctx, res, t9, var, nom)
    with pd.option_context("display.width", 220, "display.max_columns", 30):
        print(rs.round(4).to_string(index=False))
        print("\nContraste con el tema 9 (9.5 y A10)")
        print(t9.round(5).to_string(index=False))


if __name__ == "__main__":
    main(sys.argv[1:])
