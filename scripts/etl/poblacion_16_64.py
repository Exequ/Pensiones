"""Fase RD (B20): población residente de 16 a 64 años a 1 de julio por nacionalidad, de las series por edad simple del INE.

Añade tres series (`poblacion-1-julio-16-64-{total,espanola,extranjera}`) a data/demografia/poblacion-nacionalidad-ine.json, que
genera `r14_cotizantes.py` (si se vuelve a ejecutar ese script, hay que ejecutar este después). Las series de 15 a 64 años se mantienen.
Entrada: data-raw/rd/ine-ecp-edad-simple-nacionalidad-16-64-series.json.gz (147 series ECP de Tempus3, edades 16 a 64 × total, española y
extranjera, ambos sexos, Total Nacional, descargadas el 2026-12-10; la API del INE no permite pedir la tabla completa por restricciones de volumen).
Cada serie se suma de 16 a 64 años y se toma el dato de 1 de julio (FK_Periodo 21); solo hay datos definitivos (las series por edad simple
no incluyen los provisionales de 2026). Ejecutar con `python3 -I` y después `npx prettier --write` sobre el JSON.
"""
import gzip, hashlib, json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO, INE

RAW = f'{REPO}/data-raw/rd/ine-ecp-edad-simple-nacionalidad-16-64-series.json.gz'
SALIDA = f'{REPO}/data/demografia/poblacion-nacionalidad-ine.json'
FECHA = '2026-12-10'
NOMBRES = {'total': ('Total', 'total de nacionalidades'), 'espanola': ('Española', 'de nacionalidad española'),
           'extranjera': ('Extranjera', 'de nacionalidad extranjera')}


def main():
    bruto = open(RAW, 'rb').read()
    sha = hashlib.sha256(bruto).hexdigest()
    series = json.loads(gzip.decompress(bruto))
    por = {}
    for cod, s in series.items():
        g = re.fullmatch(r'Total Nacional\. Total\. (\d+) años?\. (Española|Extranjera|Total)\. Total\. Población\. Número\. ', s['Nombre'])
        assert g, s['Nombre']
        edad, nac = int(g.group(1)), g.group(2)
        assert 16 <= edad <= 64
        por.setdefault(nac, {})[edad] = (cod, {p['Anyo']: p['Valor'] for p in s['Data'] if p['FK_Periodo'] == 21 and p['Valor'] is not None})
    assert all(len(v) == 49 for v in por.values()) and set(por) == {'Total', 'Española', 'Extranjera'}
    suma, codigos = {}, {}
    for nac, v in por.items():
        anios = set.intersection(*(set(x[1]) for x in v.values()))
        suma[nac] = {a: sum(x[1][a] for x in v.values()) for a in sorted(anios)}
        codigos[nac] = sorted(x[0] for x in v.values())
    anios = sorted(set(suma['Total']) & set(suma['Española']) & set(suma['Extranjera']))
    for a in anios:
        assert abs(suma['Española'][a] + suma['Extranjera'][a] - suma['Total'][a]) <= 50, a
    archivo = json.load(open(SALIDA, encoding='utf-8'))
    s15 = {s['id']: {p['period']: p['value'] for p in s['points']} for s in archivo['series'] if '15-64' in s['id']}
    for k, (nac, _) in NOMBRES.items():  # coherencia con la serie de 15 a 64 (tabla 59585): un año de edad menos, entre el 1,5 % y el 2,5 %
        for a in anios:
            r = suma[nac][a] / s15[f'poblacion-1-julio-15-64-{k}'][str(a)]
            assert 0.97 < r < 0.99, (k, a, r)
    archivo['series'] = [s for s in archivo['series'] if '16-64' not in s['id']]
    for k, (nac, texto) in NOMBRES.items():
        archivo['series'].append({
            'id': f'poblacion-1-julio-16-64-{k}', 'title': f'Población residente de 16 a 64 años a 1 de julio {texto}', 'unit': 'personas',
            'source': {'title': 'Estadística Continua de Población: población residente por fecha, sexo, edad simple y nacionalidad (series de edad simple, Tempus3)',
                       'publisher': INE, 'url': 'https://servicios.ine.es/wstempus/js/ES/SERIES_OPERACION/450'},
            'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'derivado',
            'notes': ('Suma de las 49 series por edad simple de 16 a 64 años (' + f'{codigos[nac][0]} a {codigos[nac][-1]}, ' + 'ambos sexos, Total Nacional), dato a 1 de julio de cada año; '
                      'solo datos definitivos (hasta 2025: las series por edad simple no incluyen los provisionales de 2026). '
                      'Coincide con la serie de 15 a 64 años de la tabla 59585 menos la edad de 15 años (cociente entre 0,97 y 0,99 en todos los años). '
                      f'Descargado en la sesión el {FECHA} (SHA-256 del fichero de series leído, data-raw/rd/: {sha}).'),
            'points': [{'period': str(a), 'value': suma[nac][a]} for a in anios]})
    archivo['description'] = (archivo['description'].split(' Además,')[0].rstrip('.') +
                              '. Además, de 16 a 64 años (edad simple, series de la misma estadística, hasta 2025).')
    with open(SALIDA, 'w', encoding='utf-8') as f:
        json.dump(archivo, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(anios[0], anios[-1], {k: suma[n][anios[-1]] for k, (n, _) in NOMBRES.items()})


if __name__ == '__main__':
    main()
