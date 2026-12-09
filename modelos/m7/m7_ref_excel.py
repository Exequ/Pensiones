"""Reproducción del Excel del tema 4 (INE 2020 hombres) y valores derivados para M7.

Uso: python -I m7_ref_excel.py  (lee lx_ine2020_hombres_excel_tema4.csv de la misma carpeta)
"""
import csv
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
OMEGA = 110


def leer_lx(ruta):
    lx = {}
    with open(ruta, newline="") as fh:
        for fila in csv.DictReader(fh):
            lx[int(fila["edad"])] = float(fila["lx"])
    for e in range(OMEGA + 1, OMEGA + 60):
        lx[e] = 0.0
    return lx


def perfil_salarial():
    """Salario real por edad 20..69 del Excel: 3 % (21-30), 3 %·1,01 (31-40),
    ×0,98 (41-57), ×0,98 otra vez (58-64); de 65 a 69, constante (caso de 70)."""
    w = {20: 12000.0}
    f = 1.03
    for e in range(21, 65):
        if e == 31:
            f = f * 1.01
        if e == 41:
            f = f * 0.98
        if e == 58:
            f = f * 0.98
        w[e] = w[e - 1] * f
    for e in range(65, 70):
        w[e] = w[64]
    return w


def p(lx, x, n):
    return lx[x + n] / lx[x] if lx[x] > 0 else 0.0


def anualidad(lx, R, i, factor_q=1.0, desde_q=0):
    """ä_R prepagable, pensión constante en términos reales (α = 0).
    factor_q multiplica q_x para edades >= desde_q (proxy de pensionistas)."""
    v = 1.0 / (1.0 + i)
    s, sup = 0.0, 1.0
    for k in range(0, OMEGA - R + 1):
        s += sup * v ** k
        e = R + k
        q = 1.0 - (lx[e + 1] / lx[e] if lx[e] > 0 else 0.0)
        if e >= desde_q:
            q = min(1.0, q * factor_q)
        sup *= (1.0 - q)
    return s


def capital(lx, w, R, c=0.24, r=0.02, x=20, dividendo=False):
    k = 0.0
    for t in range(x, R):
        a = c * w[t] * (1 + r) ** (R - t)
        if dividendo:
            a /= p(lx, t, R - t)
        k += a
    return k


def vp_cotizaciones(lx, w, R, i, c, x=20, ponderar=True):
    """Valor en la edad R de las cotizaciones (a priori: ponderadas por supervivencia
    desde x y llevadas a R dividiendo por R-x p x)."""
    s = 0.0
    for t in range(x, R):
        a = c * w[t] * (1 + i) ** (R - t)
        if ponderar:
            a *= p(lx, x, t - x) / p(lx, x, R - x)
        s += a
    return s


def biseccion(f, a=-0.05, b=0.20, tol=1e-12):
    fa = f(a)
    for _ in range(300):
        m = (a + b) / 2
        fm = f(m)
        if (fm > 0) == (fa > 0):
            a, fa = m, fm
        else:
            b = m
        if b - a < tol:
            break
    return (a + b) / 2


def tir(lx, w, R, P, c, x=20, ponderar=True):
    return biseccion(lambda i: P * anualidad(lx, R, i) - vp_cotizaciones(lx, w, R, i, c, x, ponderar))


def mwr(lx, w, R, P, c, i, x=20, ponderar=True):
    return P * anualidad(lx, R, i) / vp_cotizaciones(lx, w, R, i, c, x, ponderar)


def calibrar_factor(lx, R, objetivo, i=0.02):
    """Factor k sobre q_x (edades >= R) tal que ä_R(i) = objetivo."""
    a, b = 0.2, 3.0
    for _ in range(200):
        m = (a + b) / 2
        if anualidad(lx, R, i, m, R) > objetivo:
            a = m
        else:
            b = m
    return (a + b) / 2


def main():
    lx = leer_lx(os.path.join(AQUI, "lx_ine2020_hombres_excel_tema4.csv"))
    w = perfil_salarial()
    excel = {
        (60, False): 17406.34554801813, (65, False): 25163.610257147484, (70, False): 36633.791595125855,
        (60, True): 18447.449879430107, (65, True): 27857.243690073534, (70, True): 43438.17794976037,
    }
    print("Reproducción del Excel (hombre, INE 2020, c = 24 %, r = 2 %, α = 0)")
    print("R  DS   ä_R          K                 P (modelo)        P (Excel)         dif. rel.")
    pens = {}
    for R in (60, 65, 70):
        a = anualidad(lx, R, 0.02)
        for ds in (False, True):
            K = capital(lx, w, R, dividendo=ds)
            P = K / a
            pens[(R, ds)] = P
            print(f"{R} {'sí' if ds else 'no'}  {a:.9f}  {K:,.6f}  {P:,.6f}  {excel[(R, ds)]:,.6f}  {P / excel[(R, ds)] - 1:.2e}")
    print("salario medio 20-64:", sum(w[e] for e in range(20, 65)) / 45, " último salario (64):", w[64])
    print()
    print("Valores derivados (no están en el Excel): TIR y MWR de las pensiones del Excel")
    print("R  DS   TIR_a_priori  TIR_jubilación  MWR_a_priori(2%)  MWR_jubilación(2%)")
    for R in (60, 65, 70):
        for ds in (False, True):
            P = pens[(R, ds)]
            t1 = tir(lx, w, R, P, 0.24, ponderar=True)
            t2 = tir(lx, w, R, P, 0.24, ponderar=False)
            m1 = mwr(lx, w, R, P, 0.24, 0.02, ponderar=True)
            m2 = mwr(lx, w, R, P, 0.24, 0.02, ponderar=False)
            print(f"{R} {'sí' if ds else 'no'}  {t1:.8%}  {t2:.8%}  {m1:.8f}  {m2:.8f}")
    print()
    print("MWR de la pensión de 65 sin dividendo con otros tipos de descuento")
    for i in (0.0, 0.01, 0.03):
        print(f"i = {i:.0%}: a priori {mwr(lx, w, 65, pens[(65, False)], 0.24, i):.6f}  jubilación {mwr(lx, w, 65, pens[(65, False)], 0.24, i, ponderar=False):.6f}")
    print()
    print("Proxy de mortalidad de pensionistas: ä65 implícito en las cifras del tema 4 y factor k sobre q_x (65+)")
    K65 = capital(lx, w, 65)
    for etiqueta, P in (("total", 22111.75), ("cuartil bajo", 23915.53), ("cuartil alto", 21113.69)):
        objetivo = K65 / P
        k = calibrar_factor(lx, 65, objetivo)
        print(f"hombres {etiqueta}: ä65 = {objetivo:.6f}  k = {k:.6f}  comprobación P = {K65 / anualidad(lx, 65, 0.02, k, 65):,.2f}")
    print("mujeres (ä65 implícito; falta la tabla INE 2020 mujeres para calibrar k):")
    for etiqueta, P in (("INE 2020", 21392.014716349775), ("total", 19297.23), ("cuartil bajo", 20246.90), ("cuartil alto", 18684.57)):
        print(f"  {etiqueta}: ä65 = {K65 / P:.6f}")
    print("e65 (periodo, sin descuento, ä a 0 % - 0,5):", anualidad(lx, 65, 0.0) - 0.5)


def casos_oro(ruta_csv):
    """Escribe m7_casos_oro.csv con los valores esperados (Excel y derivados)."""
    lx = leer_lx(os.path.join(AQUI, "lx_ine2020_hombres_excel_tema4.csv"))
    w = perfil_salarial()
    filas = []

    def add(id_, desc, mag, valor, tol_rel, tol_abs, origen, nota=""):
        valor = float(valor)
        if mag == "tir" and abs(valor - 0.02) < 1e-9:
            valor = 0.02  # identidad exacta; la bisección deja ~1e-13
        filas.append([id_, desc, mag, repr(valor), tol_rel, tol_abs, origen, nota])

    hoja = "Excel tema 4, hoja «Cálculo para ine 2020 h»"
    res = "Excel tema 4, hoja RESUMEN"
    der = "Derivado con m7_ref_excel.py (no figura en el Excel)"
    celdas_a = {60: "L5", 65: "B5", 70: "Y5"}
    for R in (60, 65, 70):
        add(f"EX-A{R}", f"Hombre INE 2020, ä_{R} prepagable al 2 % real, α = 0", "anualidad", anualidad(lx, R, 0.02),
            "1e-12", "0", f"{hoja}, celda {celdas_a[R]}")
    celdas = {(60, False): "B3/B5", (65, False): "C3/C5", (70, False): "D3/D5",
              (60, True): "E3/E5", (65, True): "F3/F5", (70, True): "G3/G5"}
    excel_P = {(60, False): 17406.34554801813, (65, False): 25163.610257147484, (70, False): 36633.791595125855,
               (60, True): 18447.449879430107, (65, True): 27857.243690073534, (70, True): 43438.17794976037}
    excel_K = {(60, False): 312656.6739583607, (65, False): 387358.2221467196, (70, False): 469554.670359906,
               (60, True): 331357.22293947486, (65, True): 428822.9025733619, (70, True): 556770.0868546854}
    for R in (60, 65, 70):
        for ds in (False, True):
            K = capital(lx, w, R, dividendo=ds)
            P = K / anualidad(lx, R, 0.02)
            etq = "con" if ds else "sin"
            if R == 70:
                nota = (f"Valor CORREGIDO. El Excel da K = {excel_K[(R, ds)]:.6f} y P = {excel_P[(R, ds)]:.6f}: "
                        "en la fila 39 (edad 50) el producto de capitalización omite un factor 1,02 (acaba en AA57 y no en AA58). "
                        "Comprobación: modelo − 0,24·W50·(1,02^20 − 1,02^19)" + ("/20p50" if ds else "") + " = valor del Excel.")
            else:
                nota = ""
            add(f"EX-K{R}{'D' if ds else 'S'}", f"Capital nocional a {R}, {etq} dividendo por supervivencia (hombre, c = 24 %, r = 2 %)",
                "capital_eur", K, "1e-9", "0", f"{res}, celda {celdas[(R, ds)].split('/')[0]}", nota)
            add(f"EX-P{R}{'D' if ds else 'S'}", f"Pensión anual a {R}, {etq} dividendo (hombre)", "pension_anual_eur", P,
                "1e-9", "0", f"{res}, celda {celdas[(R, ds)].split('/')[1]}", nota)
    add("EX-SM65", "Salario medio de carrera 20-64", "eur", sum(w[e] for e in range(20, 65)) / 45, "1e-12", "0", f"{res}, C6")
    add("EX-US65", "Último salario (edad 64)", "eur", w[64], "1e-12", "0", f"{res}, C7")
    add("EX-DIV60", "Efecto dividendo a 60 (K con / K sin − 1)", "ratio", capital(lx, w, 60, dividendo=True) / capital(lx, w, 60) - 1,
        "1e-9", "0", f"{res}, E10")
    add("EX-DIV65", "Efecto dividendo a 65", "ratio", capital(lx, w, 65, dividendo=True) / capital(lx, w, 65) - 1, "1e-9", "0", f"{res}, F10")
    add("EX-DIV70", "Efecto dividendo a 70 (corregido)", "ratio", capital(lx, w, 70, dividendo=True) / capital(lx, w, 70) - 1, "1e-9", "0",
        f"{res}, G10", "El Excel da 0,185740707 con el error de la fila 39")
    a60, a65 = anualidad(lx, 60, 0.02), anualidad(lx, 65, 0.02)
    add("EX-ANT60", "Pensión a 60 / pensión a 65, sin dividendo", "ratio", (capital(lx, w, 60) / a60) / (capital(lx, w, 65) / a65),
        "1e-9", "0", f"{res}, L3")
    add("EX-EFAH60", "Efecto ahorro a 60 (K60 / K65, sin dividendo)", "ratio", capital(lx, w, 60) / capital(lx, w, 65), "1e-9", "0", f"{res}, L4")
    add("EX-EFAC60", "Efecto actuarial a 60 (ä65 / ä60)", "ratio", a65 / a60, "1e-12", "0", f"{res}, L5")
    # mujeres: solo se pueden comprobar con la tabla INE 2020 mujeres del repositorio
    muj = {(60, False): 15037.977283829094, (65, False): 21392.014716349775, (70, False): 30764.411428521988,
           (60, True): 15485.152521493294, (65, True): 22455.916622666522, (70, True): 33242.210920058664}
    for (R, ds), val in muj.items():
        nota = "Necesita la tabla INE 2020 mujeres (no está en el Excel: vínculo externo [1]). Tolerancia 1e-9 si la tabla del repo coincide con la del Excel; si no, documentar la diferencia."
        if R == 70:
            if not ds:
                val_c = capital(lx, w, 70) / (469554.670359906 / 30764.411428521988)
                add("EX-PM70S", "Mujer, pensión a 70, sin dividendo (corregida)", "pension_anual_eur", val_c, "1e-9", "0", f"{res}, D17",
                    "El Excel da 30.764,41 con el mismo error de la fila 39. ä70 de mujeres implícito: 15,262917")
                continue
            nota += " Valor del Excel con el error de la fila 39: comprobar modelo − ΔP(error) = valor."
        add(f"EX-PM{R}{'D' if ds else 'S'}", f"Mujer, pensión a {R}, {'con' if ds else 'sin'} dividendo", "pension_anual_eur", val,
            "1e-9" if R != 70 else "6e-4", "0", f"{res}, {'EFG'[(R - 60) // 5] if ds else 'BCD'[(R - 60) // 5]}17", nota)
    # derivados: TIR y MWR
    for R in (60, 65, 70):
        for ds in (False, True):
            P = capital(lx, w, R, dividendo=ds) / anualidad(lx, R, 0.02)
            etq = "D" if ds else "S"
            add(f"DV-TA{R}{etq}", f"TIR a priori de la pensión del Excel a {R} {'con' if ds else 'sin'} dividendo", "tir",
                tir(lx, w, R, P, 0.24, ponderar=True), "0", "1e-9", der, "Identidad: con dividendo debe salir 2 % exacto")
            add(f"DV-TJ{R}{etq}", f"TIR a la jubilación de la pensión del Excel a {R} {'con' if ds else 'sin'} dividendo", "tir",
                tir(lx, w, R, P, 0.24, ponderar=False), "0", "1e-9", der, "Identidad: sin dividendo debe salir 2 % exacto")
            add(f"DV-MA{R}{etq}", f"MWR a priori al 2 % real, pensión a {R} {'con' if ds else 'sin'} dividendo", "mwr",
                mwr(lx, w, R, P, 0.24, 0.02, ponderar=True), "1e-9", "0", der)
            add(f"DV-MJ{R}{etq}", f"MWR a la jubilación al 2 % real, pensión a {R} {'con' if ds else 'sin'} dividendo", "mwr",
                mwr(lx, w, R, P, 0.24, 0.02, ponderar=False), "1e-9", "0", der)
    P65 = capital(lx, w, 65) / a65
    for i in (0.0, 0.01, 0.03):
        add(f"DV-MA65S-{int(i * 100)}", f"MWR a priori, pensión a 65 sin dividendo, descuento {i:.0%} real", "mwr",
            mwr(lx, w, 65, P65, 0.24, i), "1e-9", "0", der)
        add(f"DV-MJ65S-{int(i * 100)}", f"MWR a la jubilación, pensión a 65 sin dividendo, descuento {i:.0%} real", "mwr",
            mwr(lx, w, 65, P65, 0.24, i, ponderar=False), "1e-9", "0", der)
    # viudedad (prueba de mecánica, con la tabla de hombres para los dos: solo convención de test)
    v = 1 / 1.02
    rev = sum(v ** k * (lx[63 + k] / lx[63]) * (1 - lx[65 + k] / lx[65]) for k in range(1, 60))
    add("DV-VIU1", "Anualidad reversionaria ä_65|63 al 2 % (k ≥ 1), tabla de hombres para ambos (solo prueba)", "anualidad", rev, "1e-12", "0", der,
        "Debe coincidir con ä_63 − ä_65:63 (vidas independientes)")
    add("DV-VIU2", "MWR a la jubilación al 2 % de la pensión a 65 sin dividendo con viudedad del 52 % (BR = pensión, cónyuge 2 años menor, misma tabla)",
        "mwr", (P65 * a65 + 0.52 * P65 * rev) / capital(lx, w, 65), "1e-9", "0", der)
    # proxy de mortalidad de pensionistas (hombres)
    K65 = capital(lx, w, 65)
    for etq, P in (("TOT", 22111.75), ("Q1", 23915.53), ("Q4", 21113.69)):
        add(f"PN-K{etq}", f"Factor k sobre q_x (65+) de INE 2020 hombres que reproduce la pensión de pensionistas {etq} del tema 4", "factor",
            calibrar_factor(lx, 65, K65 / P), "0", "1e-6", der,
            f"Objetivo: pensión a 65 sin dividendo = {P:.2f} € (tema 4, tablas VVRP15-20, cifra tomada del resumen ANALISIS_TEMARIO_MASTER: verificar en la diapositiva)")
    with open(ruta_csv, "w", newline="", encoding="utf-8") as fh:
        wr = csv.writer(fh)
        wr.writerow(["id", "descripcion", "magnitud", "valor_esperado", "tol_rel", "tol_abs", "origen", "nota"])
        wr.writerows(filas)
    return len(filas)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--csv":
        print(casos_oro(os.path.join(AQUI, "m7_casos_oro.csv")), "casos escritos")
    else:
        sys.exit(main())
