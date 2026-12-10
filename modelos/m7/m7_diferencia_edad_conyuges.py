"""RD (A5): diferencia media de edad entre contrayentes de matrimonios de distinto sexo, INE, Movimiento Natural de la Población,
tabla 77158 («Por sexo y edad de los cónyuges. Total nacional y provincia de residencia»), 2016-2025.

La diferencia de edades medias (hombres − mujeres) es la media de las diferencias de edad de las parejas, aunque la tabla solo dé la edad de
cada sexo por separado. Los tramos abiertos («menos de 15 años», «60 y más años») se valoran con una edad supuesta; la columna de
sensibilidad usa 65, 70 y 75 años para «60 y más» (afecta más a los hombres, con más casos en ese tramo).
Entrada: data-raw/rd/ine-mnp-matrimonios-77158-edad-conyuges-2016-2025.json.gz. Salida: m7_diferencia_edad_conyuges.csv.
Ejecutar con `python3 -I m7_diferencia_edad_conyuges.py`."""
import csv, gzip, json, re
from collections import defaultdict
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ENTRADA = AQUI.parent.parent / "data-raw" / "rd" / "ine-mnp-matrimonios-77158-edad-conyuges-2016-2025.json.gz"


def medias(datos, cola):
    filas = defaultdict(dict)
    for s in datos:
        partes = [p.strip() for p in s["Nombre"].split(".")]
        if partes[0] != "Total Nacional" or partes[1] != "Matrimonio diferente sexo" or partes[4] != "Total":
            continue
        for x in s["Data"]:
            filas[x["Anyo"]][(partes[2], partes[3])] = x["Valor"]
    out = {}
    for y, r in sorted(filas.items()):
        m = {}
        for sexo in ("Hombres", "Mujeres"):
            n = t = 0.0
            for (sx, e), v in r.items():
                if sx != sexo or v is None:
                    continue
                g = re.match(r"(\d+) años?", e)
                a = int(g.group(1)) if g else 14 if e.startswith("Menos") else cola if "y más" in e else None
                if a is None:
                    continue
                n += v
                t += a * v
            m[sexo] = (n, t / n)
        out[y] = m
    return out


def main():
    datos = json.load(gzip.open(ENTRADA, "rt", encoding="utf-8"))
    res = {c: medias(datos, c) for c in (65, 70, 75)}
    with open(AQUI / "m7_diferencia_edad_conyuges.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["anio", "matrimonios_distinto_sexo", "edad_media_hombres_cola65", "edad_media_mujeres_cola65",
                    "diferencia_cola65", "diferencia_cola70", "diferencia_cola75"])
        for y, m in res[65].items():
            w.writerow([y, int(m["Hombres"][0]), f'{m["Hombres"][1]:.3f}', f'{m["Mujeres"][1]:.3f}',
                        *(f'{res[c][y]["Hombres"][1] - res[c][y]["Mujeres"][1]:.3f}' for c in (65, 70, 75))])


if __name__ == "__main__":
    main()
