"""Fase RC «Escala del gasto en pensiones», pestaña de recaudación: ingresos por impuestos de las Administraciones Públicas (SEC).

Escribe data/internacional/eurostat-recaudacion-espana.json: cuatro categorías de impuestos del sector Administraciones Públicas (S13,
Eurostat, gov_10a_taxag, unidad MIO_EUR, España) con los rótulos de la propia fuente (D51A_C1, D51B_C2, D211 y D214A), más el criterio de
registro, el perímetro y las definiciones de los metadatos de Eurostat como datos sueltos con cita literal y ubicación.

La correspondencia de estas categorías del SEC con los impuestos concretos del sistema tributario español no la fija la fuente y no se
supone. Los documentos de la sesión se guardan en RC_CACHE (data-raw no se modifica). `MODO=local` solo lee la caché. Las citas literales se
comprueban en el texto del documento: si no están, el script se detiene. Uso: RC_CACHE=/ruta python3 -I scripts/etl/rc_recaudacion.py
"""
import hashlib
import html
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO  # noqa: E402

CACHE = os.environ.get('RC_CACHE', os.path.expanduser('~/.cache/pensiones-rc'))
MODO = os.environ.get('MODO', 'descargar')
FECHA = os.environ.get('FECHA_RC', '2026-12-02')
ESTAT = 'Eurostat'
IMPUESTOS = ['D51A_C1', 'D51B_C2', 'D211', 'D214A']
PARAMS = '&'.join(['geo=ES', 'sector=S13', 'unit=MIO_EUR'] + [f'na_item={c}' for c in IMPUESTOS] + ['format=JSON', 'lang=EN'])
API = f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_taxag?{PARAMS}'
DOCUMENTOS = {
    'gov-10a-taxag': ('eurostat-gov_10a_taxag-es.json', API, 'Main national accounts tax aggregates (gov_10a_taxag)',
                      'https://ec.europa.eu/eurostat/databrowser/view/gov_10a_taxag/default/table?lang=en'),
    'esms': ('eurostat-gov_10a_taxag_esms.html', 'https://ec.europa.eu/eurostat/cache/metadata/en/gov_10a_taxag_esms.htm',
             'Main national accounts tax aggregates (gov_10a_taxag): metadatos de referencia',
             'https://ec.europa.eu/eurostat/cache/metadata/en/gov_10a_taxag_esms.htm'),
}


def sha256(r):
    with open(r, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def ruta(clave):
    return os.path.join(CACHE, DOCUMENTOS[clave][0])


def asegura(clave):
    r = ruta(clave)
    if not os.path.exists(r):
        if MODO == 'local':
            raise SystemExit(f'Falta {r} (MODO=local)')
        os.makedirs(CACHE, exist_ok=True)
        subprocess.run(['curl', '-sS', '-L', '--max-time', '180', '-o', r, DOCUMENTOS[clave][1]], check=True)
    return r


def fuente(clave):
    _, _, titulo, url = DOCUMENTOS[clave]
    return {'title': titulo, 'publisher': ESTAT, 'url': url}


def nota_descarga(clave):
    return f'Descargado en la sesión el {FECHA} de {DOCUMENTOS[clave][1]} (SHA-256 del fichero leído: {sha256(ruta(clave))}).'


def norm(s):
    s = re.sub(r'\s+', ' ', s).replace(' ', ' ')
    return re.sub(r' ([,.;:])', r'\1', s).strip()


def texto_html(clave):
    t = open(asegura(clave), encoding='utf-8', errors='replace').read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return norm(html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def comprueba(texto, cita):
    if norm(cita) not in texto:
        raise SystemExit(f'Cita no encontrada: {cita[:90]}…')
    return cita


def dato_suelto(id_, clave, valor, cita, ubicacion, periodo):
    return {'id': id_, 'value': valor, 'unit': 'texto', 'period': periodo, 'source': fuente(clave), 'fetchedAt': FECHA, 'confidence': 'alta',
            'quote': cita, 'location': ubicacion, 'notes': f'Texto de la fuente en inglés. {nota_descarga(clave)}'}


def main():
    d = json.load(open(asegura('gov-10a-taxag'), encoding='utf-8'))
    dims, tam = d['id'], d['size']
    cat = d['dimension']
    assert cat['sector']['category']['label'] == {'S13': 'General government'}
    assert cat['unit']['category']['label'] == {'MIO_EUR': 'Million euro'}
    assert cat['geo']['category']['label'] == {'ES': 'Spain'}
    rotulos = cat['na_item']['category']['label']
    tiempos = list(cat['time']['category']['index'])
    estado = d.get('status', {})

    def posicion(codigo, t):
        clave = {'freq': 'A', 'unit': 'MIO_EUR', 'sector': 'S13', 'geo': 'ES', 'na_item': codigo, 'time': t}
        f = 0
        for dim, n in zip(dims, tam):
            f = f * n + cat[dim]['category']['index'][clave[dim]]
        return f

    series = []
    for codigo in IMPUESTOS:
        pts, marcas = [], []
        for t in tiempos:
            v = d['value'].get(str(posicion(codigo, t)))
            if v is None:
                continue
            pts.append({'period': t, 'value': float(v)})
            if str(posicion(codigo, t)) in estado:
                marcas.append(t)
        nota_marca = (f' Años con marca de la fuente: {", ".join(marcas)}.' if marcas else ' Ningún año lleva marca de la fuente.')
        series.append({
            'id': f'recaudacion-{codigo.lower().replace("_", "-")}-es',
            'title': f'{rotulos[codigo]} ({codigo}), ingresos de las Administraciones Públicas, España',
            'unit': 'millones de euros corrientes',
            'source': fuente('gov-10a-taxag'), 'fetchedAt': FECHA, 'confidence': 'alta', 'naturaleza': 'observado',
            'notes': (f'Dataset gov_10a_taxag de Eurostat, filtro: periodicidad anual (A), sector S13 (General government), unidad MIO_EUR (Million euro), '
                      f'na_item {codigo} («{rotulos[codigo]}»), geo ES. El rótulo es el de la fuente, en inglés. Registro según el SEC 2010 (apartado 18.5 de los metadatos).{nota_marca} '
                      + nota_descarga('gov-10a-taxag')),
            'points': pts})

    t_esms = texto_html('esms')
    q = {
        'base': comprueba(t_esms, 'The indicators are compiled on a national accounts (ESA 2010) basis. They comprise detailed tax and social contribution revenue of the general government '
                                  'sector (S.13) and its subsectors (central, state, local and social security funds) plus the Institutions of the EU (S.212), using the ESA 2010 classification '
                                  'but in a more detail breakdown than in ESA table 2.'),
        'registro': comprueba(t_esms, 'Accounting conventions are those of ESA 2010. Time of recording of taxes and social contributions should also be in accordance with Commission Regulation (EC) '
                                      'N° 995/2001 of 22 May 2001 implementing Council and European Parliament Regulation (EC) N° 2516/2000 of 10 July 2000.'),
        'sector': comprueba(t_esms, 'General government sector (S.13) as well as subsectors as well as the Institutions of the EU (S.212).'),
        'ajuste': comprueba(t_esms, '18.6. Adjustment Data are not adjusted.'),
    }
    data = [
        dato_suelto('base-contable-gov-10a-taxag', 'esms', 'Los indicadores se elaboran con la base de la contabilidad nacional (SEC 2010) y recogen los ingresos por impuestos y cotizaciones sociales del sector y de sus subsectores.',
                    q['base'], 'Metadatos de gov_10a_taxag, apartado 3.4, «Statistical concepts and definitions»', '2026'),
        dato_suelto('registro-gov-10a-taxag', 'esms', 'El criterio de registro es el del SEC 2010; el momento de registro de los impuestos sigue un reglamento de la Comisión de 2001.',
                    q['registro'], 'Metadatos de gov_10a_taxag, apartado 18.5, «Data compilation»', '2026'),
        dato_suelto('sector-gov-10a-taxag', 'esms', 'El conjunto cubre el sector Administraciones Públicas, sus subsectores y las instituciones de la Unión Europea.',
                    q['sector'], 'Metadatos de gov_10a_taxag, apartado 3.3, «Coverage - sector»', '2026'),
        dato_suelto('sin-ajuste-gov-10a-taxag', 'esms', 'Los datos no se ajustan (no hay desestacionalización ni otro ajuste).',
                    q['ajuste'], 'Metadatos de gov_10a_taxag, apartado 18.6, «Adjustment»', '2026'),
    ]
    primero, ultimo = min(s['points'][0]['period'] for s in series), max(s['points'][-1]['period'] for s in series)
    out = {
        'tipo': 'datos', 'id': 'eurostat-recaudacion-espana',
        'title': f'Ingresos por impuestos de las Administraciones Públicas (SEC), España, {primero}-{ultimo}',
        'description': ('Cuatro categorías de impuestos del sector Administraciones Públicas (S13) en millones de euros corrientes, con los rótulos de Eurostat y '
                        'el criterio de registro del SEC 2010. Las categorías son las del SEC: la fuente no las pone en correspondencia con los impuestos concretos del sistema tributario español.'),
        'data': data, 'series': series}
    with open(f'{REPO}/data/internacional/eurostat-recaudacion-espana.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('escrito eurostat-recaudacion-espana', len(series), 'series', len(data), 'datos; años', primero, ultimo)


if __name__ == '__main__':
    main()
