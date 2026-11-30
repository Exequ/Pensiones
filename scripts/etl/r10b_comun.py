"""Utilidades comunes de la fase R10b («Otros sistemas» ampliado): lectura de documentos y citas comprobadas.

Cada cita literal de los datos de la fase se localiza en el texto del documento (PDF o HTML) y el script se detiene si no está:
ninguna cita se da por buena sin comprobarla. Los documentos de `data-raw/` se leen en modo local (solo lectura). Los que se descargaron
en la sesión de trabajo y no están en `data-raw/` (porque esa carpeta no se modifica) se leen de la carpeta que indique la variable
de entorno `R10B_CACHE`; la URL exacta, la fecha de descarga y la huella SHA-256 constan en cada dato (campos `source.url`, `fetchedAt`
y `notes`). Para repetir la descarga basta con pedir esas URL (ver `DOCUMENTOS`).

Uso desde `r10b.py`: `d = documento('orange25')` y `d.dato(id, valor, unidad, cita, notas, ...)`.
"""
import hashlib
import html
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO  # noqa: E402

CACHE = os.environ.get('R10B_CACHE', os.path.expanduser('~/.cache/pensiones-r10b'))
FECHA_SESION = os.environ.get('FECHA_R10B', '2026-11-30')

OCDE = 'OECD (Organización para la Cooperación y el Desarrollo Económicos)'
CE = 'Comisión Europea (DG ECFIN) y Comité de Política Económica (Grupo de Trabajo sobre Envejecimiento)'

# id -> (ruta, es_html, título, organismo, url, fecha de descarga, desfase de página del informe respecto del PDF, nota de edición)
DOCUMENTOS = {
    'paag': ('data-raw/oecd/Pensions at a Glance 2025 OCDE.pdf', False, 'Pensions at a Glance 2025: OECD and G20 Indicators', OCDE,
             'https://doi.org/10.1787/e40274c1-en', '2026-11-12', -2, ''),
    'essp': ('data-raw/eurostat/ESSPROS-manual-2026-KS-01-25-046-EN-N.pdf', False, 'ESSPROS Manual and user guidelines (edición 2026)', 'Eurostat',
             'https://ec.europa.eu/eurostat/documents/3859598/23009546/KS-01-25-046-EN-N.pdf/5a1e58c5-1ff3-5503-0b39-efd1da3739cf?version=1.0',
             '2026-11-30', 0, ''),
    'ageing': ('data-raw/ce-ageing/Ageing-Report-2024-IP279-volumen-2.pdf', False,
               '2024 Ageing Report. Economic and budgetary projections for the EU Member States (2022-2070), Institutional Paper 279', CE,
               'https://economy-finance.ec.europa.eu/system/files/2024-04/ip279_en.pdf', '2026-11-30', 0, ''),
    'ageing-esp': ('data-raw/ce-ageing/ficha-espana-2024.pdf', False, '2024 Ageing Report, country fiche for España', CE,
                   'https://economy-finance.ec.europa.eu/document/download/392994f2-c025-4066-bea8-f65cf4bcd411_en?filename=2024-ageing-report-country-fiche-Spain.pdf',
                   '2026-11-11', 0, ''),
    'ageing-swe': ('$CACHE/2024-ageing-report-country-fiche-Sweden.pdf', False, '2024 Ageing Report, country fiche for Suecia', CE,
                   'https://economy-finance.ec.europa.eu/document/download/1a05f725-4231-411e-bcde-7d567ddd7689_en?filename=2024-ageing-report-country-fiche-Sweden.pdf',
                   FECHA_SESION, 0, ''),
    'ageing-deu': ('$CACHE/2024-ageing-report-country-fiche-Germany.pdf', False, '2024 Ageing Report, country fiche for Alemania', CE,
                   'https://economy-finance.ec.europa.eu/document/download/e8f41d38-6d27-45b4-8919-c9348720fcfc_en?filename=2024-ageing-report-country-fiche-Germany.pdf',
                   FECHA_SESION, 0, ''),
    'ageing-ita': ('$CACHE/2024-ageing-report-country-fiche-Italy.pdf', False, '2024 Ageing Report, country fiche for Italia', CE,
                   'https://economy-finance.ec.europa.eu/document/download/82b762d7-21ce-4992-aa97-888fd2c66205_en?filename=2024-ageing-report-country-fiche-Italy.pdf',
                   FECHA_SESION, 0, ''),
    'orange25': ('$CACHE/orange-rapport-2025.pdf', False, 'Orange rapport 2025 (informe anual del sistema de pensiones sueco)',
                 'Pensionsmyndigheten (Agencia sueca de pensiones)',
                 'https://www.pensionsmyndigheten.se/statistik/publikationer/orange-rapport-2025/orange-rapport-2025.pdf', FECHA_SESION, 0, ''),
    'cpp32': ('$CACHE/cpp32-rev-ed-en.pdf', False, 'Actuarial Report (32nd) on the Canada Pension Plan as at 31 December 2024 (revised version)',
              'Office of the Chief Actuary, OSFI (Canadá)', 'https://www.osfi-bsif.gc.ca/sites/default/files/documents/cpp32-rev-ed-en.pdf', FECHA_SESION, 0, ''),
    'cpp33': ('$CACHE/cpp33-rpc33-supplement-en.pdf', False, '33rd Actuarial Report supplementing the Revised 32nd Actuarial Report on the Canada Pension Plan as at 31 December 2024',
              'Office of the Chief Actuary, OSFI (Canadá)', 'https://www.osfi-bsif.gc.ca/sites/default/files/documents/cpp33-rpc33-supplement-en.pdf', FECHA_SESION, 0, ''),
    'cppi26': ('$CACHE/cppi-f26.pdf', False, 'CPP Investments, Fiscal 2026 Annual Report', 'CPP Investments (Canada Pension Plan Investment Board)',
               'https://www.cppinvestments.com/wp-content/uploads/attachments/CPP-Investments-F26-Annual-Report-English.pdf', FECHA_SESION, 0, ''),
    'crs': ('$CACHE/crs-if13256.html', True, 'Social Security: Selected Findings of the 2026 Annual Report (CRS Insight IF13256)', 'Congressional Research Service (Estados Unidos)',
            'https://www.everycrsreport.com/reports/IF13256.html', FECHA_SESION, 0, ''),
    'palmer': ('$CACHE/wb-ndc-book.utf8.txt', False, 'Pension Reform: Issues and Prospects for Non-Financial Defined Contribution (NDC) Schemes (R. Holzmann y E. Palmer, eds.)',
               'Banco Mundial', 'https://openknowledge.worldbank.org/bitstreams/d7a68615-1e95-598d-a02c-2f79bfb662e2/download', FECHA_SESION, 0, ''),
    'abcs': ('$CACHE/abcs-ndcs.pdf', False, 'The ABCs of NDCs (R. Holzmann), Social Protection & Jobs Discussion Paper n.º 1908', 'Banco Mundial',
             'https://documents1.worldbank.org/curated/en/349741556880626886/pdf/The-ABCs-of-NDCs.pdf', FECHA_SESION, 0, ''),
    'mhlw': ('$CACHE/mhlw-hakusyo21.pdf', False, 'Annual Health, Labour and Welfare Report, [11] Pension Security: Outline of Pension System (edición de 2021)',
             'Ministerio de Sanidad, Trabajo y Bienestar de Japón', 'https://www.mhlw.go.jp/wp/hakusyo/kousei/21-2/dl/11_en.pdf', FECHA_SESION, 0, ''),
    'inps': ('$CACHE/inps-calcolo.html', True, 'Il calcolo della pensione (portale INPS, última actualización 3 de julio de 2025)', 'Istituto Nazionale della Previdenza Sociale (INPS, Italia)',
             'https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.49949.il-calcolo-della-pensione.html', FECHA_SESION, 0, ''),
    'etk': ('$CACHE/etk-lec.html', True, 'Life expectancy coefficient and how it is determined', 'Finnish Centre for Pensions (Eläketurvakeskus)',
            'https://www.etk.fi/en/finnish-pension-system/pension-security/life-expectancy-coefficient/', FECHA_SESION, 0, ''),
}


def norm(t):
    t = t.replace('­', '').replace('​', '')
    return re.sub(r'\s+', ' ', t).strip()


def _sha256(ruta):
    h = hashlib.sha256()
    with open(ruta, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


class Documento:
    def __init__(self, clave):
        ruta, self.es_html, self.titulo, self.organismo, self.url, self.fecha, self.desfase, self.edicion = DOCUMENTOS[clave]
        self.clave = clave
        self.ruta = ruta.replace('$CACHE', CACHE) if ruta.startswith('$CACHE') else os.path.join(REPO, ruta)
        if not os.path.exists(self.ruta):
            raise SystemExit(f'falta {self.ruta} (documento «{clave}»; descárgalo de {self.url} o fija R10B_CACHE)')
        self.sha256 = _sha256(self.ruta)
        self.fichero = os.path.basename(self.ruta)
        self._pag = {}

    def paginas(self, layout=False):
        if layout in self._pag:
            return self._pag[layout]
        if self.es_html:
            t = open(self.ruta, encoding='utf-8', errors='ignore').read()
            t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
            t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
            pags = [norm(t)]
        elif self.ruta.endswith('.txt'):
            bruto = open(self.ruta, encoding='utf-8').read()
            # El texto de un libro conserva los guiones de final de línea: se aceptan las dos lecturas (con y sin ellos).
            pags = [norm(bruto), norm(re.sub(r'(\w)-\s*\n\s*(\w)', r'\1\2', bruto))]
        else:
            args = ['pdftotext'] + (['-layout'] if layout else []) + [self.ruta, '-']
            t = subprocess.run(args, capture_output=True, text=True, check=True).stdout
            pags = [norm(p) for p in t.split('\f')]
        self._pag[layout] = pags
        return pags

    def pagina(self, cita, layout=False):
        """Número de página (del PDF) en que está la cita literal; detiene el script si no está."""
        c = norm(cita)
        if self.ruta.endswith('.txt'):
            if any(c in p for p in self.paginas(layout)):
                return 1
            raise AssertionError(f'cita no encontrada en «{self.clave}» ({self.fichero}): {cita[:90]}')
        for i, p in enumerate(self.paginas(layout), 1):
            if c in p:
                return i
        for i, p in enumerate(self.paginas(not layout), 1):
            if c in p:
                return i
        raise AssertionError(f'cita no encontrada en «{self.clave}» ({self.fichero}): {cita[:90]}')

    def ubicacion(self, cita, apartado, layout=False, pagina_libro=None):
        if self.es_html or self.ruta.endswith('.txt'):
            self.pagina(cita, layout)
            extra = f'; p. {pagina_libro} del libro' if pagina_libro else ''
            return f'{apartado}{extra}'
        p = self.pagina(cita, layout)
        if self.desfase:
            return f'{apartado}; p. {p + self.desfase} del informe (pág. {p} del PDF)'
        return f'{apartado}; pág. {p} del PDF'

    def fuente(self):
        return {'title': self.titulo, 'publisher': self.organismo, 'url': self.url, 'docId': self.clave}

    def dato(self, id_, valor, unidad, cita, apartado, notas='', confianza='alta', periodo='2024', layout=False, pagina_libro=None, naturaleza=None):
        n = f'Fichero: {self.fichero}; SHA-256: {self.sha256}.' + (f' {notas}' if notas else '')
        d = {'id': id_, 'value': valor, 'unit': unidad, 'period': periodo, 'source': self.fuente(), 'fetchedAt': self.fecha, 'confidence': confianza,
             'notes': n}
        if naturaleza:
            d['naturaleza'] = naturaleza
        if cita is not None:
            d['quote'] = cita
            d['location'] = self.ubicacion(cita, apartado, layout, pagina_libro)
        else:
            d['location'] = apartado
        return d


_docs = {}


def documento(clave):
    if clave not in _docs:
        _docs[clave] = Documento(clave)
    return _docs[clave]
