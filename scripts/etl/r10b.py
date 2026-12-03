"""Fase R10b («Otros sistemas» ampliado): glosario, perímetro del gasto, fichas, principios de diseño, ajuste automático y fondos de reserva.

Escribe en data/internacional/: glosario-conceptos.json, perimetro-gasto.json, fichas-paises.json, principios-diseno.json,
ajuste-automatico.json y fondos-reserva.json. Cada afirmación cita el documento (cita literal comprobada en el texto, con su página y su
huella SHA-256); las cifras se extraen del documento, no se escriben a mano. Los documentos de `data-raw/` se leen en modo local; los
descargados en la sesión (ver `r10b_comun.DOCUMENTOS`) se leen de R10B_CACHE. Las respuestas de España de los principios de diseño se
copian de los ficheros de data/parametros y data/normativa (no se escriben aquí).
Uso: R10B_CACHE=/ruta/cache python3 scripts/etl/r10b.py
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO  # noqa: E402
from r10b_comun import documento  # noqa: E402

SALIDA = f'{REPO}/data/internacional'


def escribe(nombre, id_, titulo, descripcion, data=None, series=None):
    out = {'tipo': 'datos', 'id': id_, 'title': titulo, 'description': descripcion}
    if data is not None:
        ids = [d['id'] for d in data]
        assert len(ids) == len(set(ids)), f'ids repetidos en {nombre}: ' + str([i for i in ids if ids.count(i) > 1])
        out['data'] = data
    if series is not None:
        out['series'] = series
    with open(f'{SALIDA}/{nombre}.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(nombre, len(data or []), 'datos', len(series or []), 'series')


# ───────────────────────────── 1. Glosario ─────────────────────────────
def glosario():
    o, a, pg, pa, ab, ag = (documento(k) for k in ('orange25', 'ageing', 'paag', 'palmer', 'abcs', 'ageing'))
    d = []
    d.append(o.dato('glosario-reparto-orange', 'Definición de «fördelningssystem» (reparto) del glosario del informe anual de la agencia sueca de pensiones.', 'texto',
                    'pensionssystem där inbetalda pensionsavgifter eller premier under ett visst år används för att finansiera samma års utbetalningar. I ett fördelningssystem med buffertfond används eventuella överskott till att finansiera andra års underskott.',
                    'anexo C «Ordlista», entrada «fördelningssystem»',
                    'Glosario institucional de un organismo público; la entrada define el término en general, no solo para el sistema sueco.', 'alta', '2025'))
    d.append(ag.dato('glosario-reparto-ageing', 'Descripción del reparto («pay-as-you-go») en el Ageing Report 2024 de la Comisión Europea.', 'texto',
                     'Most public pension schemes operate on a pay-as-you-go (PAYG) basis, whereby current contributions fund current benefits.',
                     'parte I, capítulo 1, apartado sobre los sistemas de pensiones públicos',
                     'Descripción dentro del texto del informe, no una entrada de glosario.', 'media', '2024'))
    d.append(o.dato('glosario-capitalizacion-orange', 'Definición de «fonderat system» (sistema de capitalización) del glosario del informe anual de la agencia sueca de pensiones.', 'texto',
                    'pensionssystem där inbetalda pensionsavgifter eller premier fonderas och sparas separat för varje enskild person eller ett kollektiv.',
                    'anexo C «Ordlista», entrada «fonderat system»',
                    'Glosario institucional de un organismo público; la entrada define el término en general.', 'alta', '2025'))
    d.append(pg.dato('glosario-capitalizacion-paag', 'Descripción de los planes de aportación definida de capitalización (FDC) en «Pensions at a Glance 2025».', 'texto',
                     'When the accounts accumulate capital in the form of financial assets, these schemes are classified as funded defined contribution (FDC).',
                     'capítulo 3, indicador «Mandatory earnings-related pensions»',
                     'Descripción dentro del texto del informe, no una entrada de glosario.', 'media', '2024'))
    d.append(pa.dato('glosario-nocionales-palmer', 'Descripción de un esquema de cuentas nocionales (NDC) en el capítulo 2 del libro editado por Holzmann y Palmer (Banco Mundial, 2006).', 'texto',
                     'An NDC scheme is a defined contribution, pay-as-you-go (PAYG) pension scheme.',
                     'capítulo 2 (E. Palmer, «What Is NDC?»), apartado «A First Description of NDC»',
                     'Capítulo académico de un libro del Banco Mundial; se leyó el texto del libro descargado (UTF-8 convertido del fichero original). '
                     'El capítulo 23 del mismo libro (Vidal-Meliá y Domínguez-Fabián), sobre España, se leyó y no define el concepto: solo lo usa.', 'media', '2006', pagina_libro='18'))
    d.append(pa.dato('glosario-nocionales-palmer-cuentas', 'Las cotizaciones se anotan en una cuenta individual pero ese dinero no se invierte en activos financieros (Holzmann y Palmer, 2006).', 'texto',
                     'These contributions are noted on an individual account. As opposed to a financial defined contribution (FDC) scheme, the contributions of participants noted on individual accounts are not “funded.”'.replace('“', '"').replace('”', '"'),
                     'capítulo 2 (E. Palmer, «What Is NDC?»), apartado «A First Description of NDC»',
                     'Misma fuente que el dato anterior; en el texto del libro las comillas de «funded» son rectas.', 'media', '2006', pagina_libro='18'))
    d.append(pg.dato('glosario-nocionales-paag', 'En las cuentas nocionales los saldos existen solo en los libros de la institución gestora y se les aplica una tasa de rentabilidad nocional («Pensions at a Glance 2025»).', 'texto',
                     'Individual notional accounts apply a notional rate of return to contributions made, mimicking FDC plans. The accounts are “notional” in that the balances exist only on the books of the managing institution.',
                     'capítulo 3, apartado «Mandatory earnings-related pensions» (arquitectura de los sistemas)',
                     'Descripción dentro del texto del informe, no una entrada de glosario.', 'media', '2024'))
    d.append(pg.dato('glosario-nocionales-paag-conversion', 'Al jubilarse, el capital nocional acumulado se convierte en pensión mensual con una fórmula basada en la esperanza de vida o las tasas de mortalidad, las reglas de indexación y los tipos de descuento («Pensions at a Glance 2025»).', 'texto',
                     'At retirement, the accumulated notional capital is converted into a monthly pension using a formula based on life expectancy or mortality rates, indexation rules and discount rates.',
                     'capítulo 3, apartado «Mandatory earnings-related pensions» (arquitectura de los sistemas)',
                     'Descripción dentro del texto del informe, no una entrada de glosario.', 'media', '2024'))
    d.append(ab.dato('glosario-nocionales-abcs', 'Esquema con el vínculo contribución-prestación de uno de aportación definida financiero, pero basado en el reparto (Banco Mundial, 2019).', 'texto',
                     'The NDC approach features the lifelong contribution–benefit link of a financial defined contribution scheme, but is based on the pay-as-you-go format.',
                     'resumen («Abstract»)',
                     'Documento de debate del Banco Mundial (autoría individual), no una entrada de glosario.', 'media', '2019'))
    escribe('glosario-conceptos', 'glosario-conceptos',
            'Definiciones de reparto, capitalización y cuentas nocionales según glosarios y publicaciones institucionales o académicas',
            'Frases de definición con cita literal, página y huella del documento: glosario del informe anual de la agencia sueca de pensiones (Orange rapport 2025), Ageing Report 2024, '
            '«Pensions at a Glance 2025» de la OCDE y publicaciones del Banco Mundial sobre cuentas nocionales (Holzmann y Palmer, 2006; Holzmann, 2019). Confianza «alta» solo en las entradas de un glosario institucional.',
            data=d)


# ───────────────────────────── 2. Perímetro del gasto ─────────────────────────────
ASPECTOS = ['vejez', 'anticipada', 'invalidez', 'supervivencia', 'funcionarios', 'no-contributivas', 'privadas', 'complementos']


def _tabla9():
    """Tabla 9 de la ficha de España del Ageing Report 2024 (definición de Eurostat y del Grupo de Trabajo sobre Envejecimiento)."""
    f = documento('ageing-esp')
    pag = f.pagina('TABLE 9 – ESSPROS AND AWG DEFINITION OF PENSION EXPENDITURE (%GDP)', True)
    texto = f.paginas(True)[pag - 1]
    ini = texto.index('TABLE 9 – ESSPROS AND AWG DEFINITION')
    cuerpo = texto[ini:ini + 900]
    anios = [str(a) for a in range(2013, 2022)]
    filas = {
        'tabla9-eurostat-total': ('Gasto total en pensiones (Eurostat)', 'Eurostat total pension expenditure'),
        'tabla9-eurostat-publico': ('Gasto público en pensiones (Eurostat)', 'Eurostat public pension expenditure (A)'),
        'tabla9-awg-publico': ('Gasto público en pensiones (definición del Grupo de Trabajo sobre Envejecimiento)', 'Public pension expenditure (AWG: outcome) (B)'),
        'tabla9-diferencia': ('Diferencia Eurostat − AWG, publicada en la ficha', 'Difference Eurostat/AWG: (A)-(B)'),
    }
    series = []
    for id_, (titulo, etiqueta) in filas.items():
        i = cuerpo.index(etiqueta) + len(etiqueta)
        valores = re.findall(r'(?<![\w.])(?:-?\d+\.\d|:)(?![\w.])', cuerpo[i:])[:9]
        assert len(valores) == 9, (id_, valores)
        puntos = [{'period': a, 'value': float(v)} for a, v in zip(anios, valores) if v != ':']
        series.append({'id': id_, 'title': titulo, 'unit': '% del PIB', 'source': f.fuente(), 'fetchedAt': f.fecha, 'confidence': 'alta', 'naturaleza': 'observado',
                       'notes': f'Fichero: {f.fichero}; SHA-256: {f.sha256}. Tabla 9 de la ficha («ESSPROS and AWG definition of pension expenditure», fuente: Eurostat y Comisión Europea), '
                                f'pág. {pag} del PDF. Los años sin dato en la tabla («:») no se incluyen.',
                       'points': puntos})
    return series


def perimetro():
    e, ai, ae, pg = documento('essp'), documento('ageing'), documento('ageing-esp'), documento('paag')
    d = []

    def essp(id_, valor, cita, apartado, nota='', conf='alta'):
        d.append(e.dato(f'perimetro-essp-{id_}', valor, 'texto', cita, apartado, nota, conf, '2026'))

    essp('vejez-1', 'La función «vejez» recoge las prestaciones que sustituyen la renta de la persona que se retira del mercado laboral, las que garantizan una renta al alcanzar una edad fijada y los bienes o servicios que exigen las circunstancias de las personas mayores.',
         'provide a replacement income when the aged person retires from the labour market', 'parte 2, apartado 4.1, §33')
    essp('vejez-2', 'Pensión de vejez: pagos periódicos para mantener la renta tras la jubilación a la edad de referencia o para sostener la renta de personas mayores.',
         'Old age pension: periodic payments intended to i) maintain the income of the beneficiary after retirement from gainful employment at the reference age or ii) support the income of elderly persons',
         'parte 2, apartado 4.2.1, §35')
    essp('anticipada-1', 'La pensión de vejez anticipada, pagada antes de la edad de referencia del régimen, se incluye en la función «vejez», con o sin reducción de la pensión normal.',
         'Anticipated old age pension: periodic payments intended to maintain the income of beneficiaries who retire before the reference age as established in the relevant scheme. This may occur with or without a reduction of the normal pension.',
         'parte 2, apartado 4.2.1, §36')
    essp('anticipada-2', 'Las prestaciones de prejubilación pagadas por razones del mercado laboral o por capacidad reducida de trabajo no se incluyen en «vejez»: van a las funciones de desempleo e invalidez.',
         'early retirement benefits paid for labour market reasons or in case of reduced capacity to work, which are reported under the functions Unemployment and Disability respectively.',
         'parte 2, apartado 4.1, §34')
    essp('invalidez-1', 'Las pensiones de invalidez que cobran personas por encima de la edad de referencia del régimen se registran como pensión de vejez.',
         'disability pensions paid to beneficiaries over the reference retirement age as established in the reference scheme must be recorded under the item old age pension.',
         'parte 2, apartado 4.2.3, §43E')
    essp('invalidez-2', 'La edad de referencia se define para cada régimen según su edad normal de jubilación, la edad legal del país o la de un régimen de referencia; el manual advierte de que la comparabilidad entre países puede ser limitada.',
         'The reference age is usually defined for each scheme separately according to the standard retirement age set by the scheme, the legal retirement age of the country or, in some cases, the standard retirement age set by a scheme or schemes of reference.',
         'parte 2, apartado 1, §6')
    essp('supervivencia-1', 'Pensión de supervivientes: pagos periódicos a personas cuyo derecho procede de su relación con una persona fallecida protegida por el régimen (viudos, viudas, huérfanos y similares).',
         'Survivors’ pension: periodic payments to people whose entitlement derives from their relationship with a deceased person protected by the scheme (widows, widowers, orphans and similar).',
         'parte 2, apartado 5.2.1, §47')
    essp('supervivencia-2', 'Las pensiones de supervivientes siguen en la función «supervivientes» aunque se cobren por encima de la edad de referencia.',
         'In contrast and with regard to the importance of the functional classification, survivors’ pensions remain under the survivors function.',
         'parte 2, apartado 4.2.3, §43E')
    essp('funcionarios-1', 'El manual distingue como regímenes especiales los reservados a funcionarios públicos y a otro personal de las administraciones, sin referirse a ningún régimen concreto de un país.',
         'Schemes for public servants (ref. 431) are those reserved for established and acting public servants, other members of general government staff and officials of public corporations insofar as they have official status under public law.',
         'parte 1, apartado sobre los regímenes especiales, §64')
    textos = ' '.join(e.paginas(False)).lower()
    assert 'clases pasivas' not in textos and 'clases_pasivas' not in textos, 'el manual menciona las Clases Pasivas: revisar la fila'
    d.append(e.dato('perimetro-essp-funcionarios-2', 'El manual no menciona las Clases Pasivas españolas: no se indica cómo se clasifican sus pensiones.', 'texto', None,
                    'búsqueda en el texto completo del manual: el término «Clases Pasivas» no aparece', 'Comprobación hecha por el script al generar este dato (cadena ausente del texto extraído del PDF).', 'media', '2026'))
    essp('no-contributivas-1', 'Los regímenes públicos no contributivos y sujetos a comprobación de recursos que garantizan un mínimo en caso de vejez, invalidez o desempleo se incluyen en la función correspondiente y no en la de exclusión social.',
         'all non-contributory and means-tested public schemes providing a minimum entitlement in the case of old age, disability or unemployment must be incorporated in the corresponding functions and not under the present function.',
         'parte 2, apartado 9.1 (función «exclusión social»), §80')
    essp('privadas-1', 'La estadística recoge los regímenes de protección social controlados por el gobierno y los no controlados por él (por ejemplo, de entidades sin ánimo de lucro, aseguradoras comerciales o empresas).',
         'Not government-controlled schemes (ref. 12) are all social protection schemes which are not controlled by government in its role of public authority.',
         'parte 1, apartado sobre las clases de regímenes, §52')
    essp('complementos-1', 'Los complementos por hijos o cónyuge a cargo se separan de la prestación principal y se registran en la función «familia e hijos».',
         'These family/children supplements are paid either in addition to or to replace the family allowance, and should therefore be separated from the main benefit and included in the Family/children function',
         'parte 2, apartado 4.2.3, §43F')

    def awg(id_, valor, doc, cita, apartado, nota='', conf='media', layout=False):
        d.append(doc.dato(f'perimetro-awg-{id_}', valor, 'texto', cita, apartado, nota, conf, '2024', layout))

    awg('vejez-1', 'El informe aplica una definición amplia del gasto público en pensiones.', ai, 'The Ageing Report applies a broad definition of public pension expenditure.', 'parte I, capítulo 1')
    awg('vejez-2', 'En España, las pensiones de jubilación y de jubilación anticipada se proyectan juntas.', ae, 'Retirement and early retirement pensions represent', 'apartado 3.1 «Coverage of the pension projections»')
    awg('invalidez-1', 'Las prestaciones de invalidez se consideran pensiones y se recogen en las proyecciones de pensiones de invalidez aunque, en algunos países, no se consideren pensiones sino parte del seguro de enfermedad.',
        ai, 'such benefits are considered to be pension benefits and captured by the disability pension projections', 'parte I, capítulo 1')
    awg('supervivencia-1', 'En España, las pensiones de supervivencia incluyen viudedad, orfandad y las pensiones a favor de familiares.', ae,
        'Survivors’ pensions, comprising widow(er)s, orphans and survivors’ pensions other than spouses and children (‘favor de familiares’ by its Spanish denomination)', 'apartado 3.1 «Coverage of the pension projections»')
    awg('funcionarios-1', 'En España la proyección cubre los tres componentes del sistema público: Seguridad Social, Clases Pasivas y pensiones no relacionadas con ingresos.', ae,
        'the projection covers the three components of the public system (Social Security, Clases Pasivas and non-earning related pensions) as well as private pension schemes', 'apartado 3.1 «Coverage of the pension projections»')
    awg('funcionarios-2', 'Los regímenes especiales (por ejemplo, de ciertos empleados públicos) se incluyen en general en las proyecciones porque estas pretenden ser exhaustivas.', ai,
        'As the projections are exhaustive, special schemes are generally included in the projections.', 'parte I, capítulo 1')
    awg('no-contributivas-1', 'También se tratan como pensiones las ayudas de asistencia social que en la práctica garantizan una pensión mínima a quien no accede al régimen contributivo o ha acumulado pocos derechos.', ai,
        'The same holds for social assistance schemes that in practice provide a (quasi) minimum pension for people who do not qualify for the earnings-related scheme or have accrued limited pension rights.', 'parte I, capítulo 1')
    awg('privadas-1', 'La ficha de España proyecta las pensiones privadas aparte del gasto público bruto; en el conjunto del informe, su cobertura en las proyecciones es limitada.', ai,
        'Private pensions exist in all Member States but their coverage in the projections is limited.', 'parte I, capítulo 1')

    def oc(id_, valor, cita, apartado, nota='', conf='media', layout=False):
        d.append(pg.dato(f'perimetro-ocde-{id_}', valor, 'texto', cita, apartado, nota, conf, '2024', layout))

    oc('vejez-1', 'El indicador de gasto público de «Pensions at a Glance 2025» se refiere al gasto público en pensiones de vejez en efectivo y en prestaciones de supervivientes.',
       'Public spending on cash old-age pensions and survivors’ benefits', 'capítulo 8, indicador «Public expenditure on pensions», resultados principales',
       'El indicador lleva el mismo nombre que la medida de la base de datos de la OCDE que usa esta web; la web no afirma que las dos series coincidan, porque los metadatos de la base no lo detallan.')
    oc('supervivencia-1', 'La tabla del indicador recoge el gasto público en prestaciones de vejez y de supervivientes en efectivo, en porcentaje del PIB y del gasto público total.',
       'Table 8.2 Public expenditure on cash old-age and survivor benefits Level (% of total', 'capítulo 8, tabla 8.2')
    oc('funcionarios-1', 'En las proyecciones del gasto, los datos de varios países incluyen los regímenes especiales de empleados del sector público.',
       'data for a number of countries include special schemes for public-sector workers', 'capítulo 8, indicador «Long-term projections of public pension expenditure»',
       'Se refiere a las proyecciones, no a la serie histórica del indicador.')
    oc('no-contributivas-1', 'En las proyecciones del gasto, según el país se incluye o se excluye el gasto en prestaciones sujetas a comprobación de recursos para personas jubiladas.',
       'projections can either include or exclude spending on resource-tested benefits for retirees', 'capítulo 8, indicador «Long-term projections of public pension expenditure»',
       'Se refiere a las proyecciones, no a la serie histórica del indicador.')
    oc('privadas-1', 'El gasto privado en pensiones se trata en otro indicador del mismo capítulo, distinto del gasto público.',
       'The third indicator focuses on private pension spending', 'capítulo 8, introducción')
    oc('complementos-1', 'La última columna de la tabla añade el gasto bruto total en personas mayores incluidas las prestaciones no monetarias, como las ayudas a la vivienda.',
       'The final column of the table shows total gross public spending on older people, including non-cash benefits.', 'capítulo 8, indicador «Public expenditure on pensions»')
    escribe('perimetro-gasto', 'perimetro-gasto',
            'Perímetro del gasto en pensiones según ESSPROS (Eurostat), el Ageing Report 2024 y «Pensions at a Glance 2025» (OCDE)',
            'Qué prestaciones y regímenes incluye, según cada documento, cada medida del gasto en pensiones: manual ESSPROS (edición 2026), Ageing Report 2024 (IP279 y ficha de España) y «Pensions at a Glance 2025», '
            'con cita literal, página y huella SHA-256 de cada documento, y la Tabla 9 de la ficha de España (definición de Eurostat y del Grupo de Trabajo sobre Envejecimiento, 2013-2021). '
            'Lo que el documento no dice explícitamente no se incluye: la interfaz lo muestra como «no se indica».',
            data=d, series=_tabla9())


# ───────────────────────────── 3. Fichas de Suecia, Italia, Estados Unidos y Canadá ─────────────────────────────
def _num(cita, patron, tipo=float):
    m = re.search(patron, cita)
    assert m, (patron, cita)
    return tipo(m.group(1).replace(',', '.').replace(' ', ''))


def fichas():
    sw, o, it, pg, us, ca, ci, ag = (documento(k) for k in ('ageing-swe', 'orange25', 'inps', 'paag', 'crs', 'cpp32', 'cppi26', 'ageing'))
    d = []

    def add(doc, id_, valor, cita, apartado, nota='', conf='media', periodo='2024', layout=False, unidad='texto'):
        d.append(doc.dato(id_, valor, unidad, cita, apartado, nota, conf, periodo, layout))

    # Suecia ---------------------------------------------------------------
    add(sw, 'ficha-swe-tipo-1', 'Sistema público de pensiones de vejez con un componente principal de cuentas nocionales de aportación definida y de reparto, y un componente de capitalización de aportación definida, ambos basados en los ingresos de toda la vida y en cuentas individuales.',
        'an earnings-related notionally defined contribution (NDC) pay-as-you-go component and a fully funded, defined contribution (DC) pension component', 'apartado 1.1, «Pillar 1 – The public old-age pension system»')
    add(sw, 'ficha-swe-tipo-2', 'Además existe una pensión garantizada para quien tiene ingresos de toda la vida bajos, que se reduce a medida que aumenta la pensión pública ligada a los ingresos y se financia con impuestos generales.',
        'In addition, there is the guaranteed pension, which is given with a low lifetime earned income and is reduced as public earned-related pension increases.', 'apartado 1.1, «Pillar 1 – The public old-age pension system»')
    c = 'pension rights are credited to the individual accounts for 18.5 per cent of the annual pensionable income up to a ceiling amounting to 8.07 income base amounts (IBA)'
    add(sw, 'ficha-swe-financiacion-1', 'Los derechos de pensión se anotan en las cuentas individuales con un porcentaje de los ingresos pensionables anuales, hasta un tope; las cotizaciones por encima del tope pasan al presupuesto del Estado como impuesto general.',
        c, 'apartado 1.1, «Pillar 1 – The public old-age pension system»', 'Las cotizaciones por encima del tope «do not affect the income-based pension system» según la misma ficha.')
    c2 = '16 percentage points are paid to the NDC system and 2.5 percentage points to the funded DC system'
    add(sw, 'ficha-swe-cifra-tipo-total', _num(c, r'(\d+\.\d+) per cent'), c, 'apartado 1.1, «Pillar 1 – The public old-age pension system»', 'Porcentaje de los ingresos pensionables anuales que se anota en las cuentas individuales.', 'media', '2023', unidad='% de los ingresos pensionables')
    add(sw, 'ficha-swe-cifra-tipo-nocional', _num(c2, r'(\d+) percentage points are paid to the NDC'), c2, 'apartado 1.1, «Pillar 1 – The public old-age pension system»', 'Parte del porcentaje total que va al componente de cuentas nocionales.', 'media', '2023', unidad='% de los ingresos pensionables')
    add(sw, 'ficha-swe-cifra-tipo-capitalizacion', _num(c2, r'and (\d+\.\d+) percentage points to the funded'), c2, 'apartado 1.1, «Pillar 1 – The public old-age pension system»', 'Parte del porcentaje total que va al componente de capitalización.', 'media', '2023', unidad='% de los ingresos pensionables')
    add(sw, 'ficha-swe-financiacion-2', 'La parte de la pensión ligada a los ingresos es independiente: sus ingresos y gastos se rigen por un conjunto de reglas fijas y no forman parte del presupuesto del Estado.',
        'The earnings-related part of the old-age pension system is independent in the sense that income and expenditure are governed by a fixed set of rules, and not part of the central government budget.', 'apartado 1.1, «Pillar 1 – The public old-age pension system»')
    add(sw, 'ficha-swe-inicial-1', 'Al jubilarse, el capital acumulado en la cuenta se divide por un divisor que refleja la esperanza de vida unisex de la cohorte en la fecha de jubilación.',
        'At the time of retirement an annuity is calculated by dividing the individual’s cumulated assets by a divisor reflecting unisex life expectancy at the specific date of retirement.', 'apartado 1.1, «The NDC pay-as-you-go system»')
    add(sw, 'ficha-swe-inicial-2', 'No hay una edad legal de jubilación: la edad es flexible y se puede cobrar desde una edad mínima.', 'There is no statutory retirement age', 'apartado 1.1, «There is no statutory retirement age»')
    add(sw, 'ficha-swe-revalorizacion-1', 'El saldo de las cuentas nocionales gana un interés anual igual al aumento medio de los ingresos en Suecia, salvo que se active el mecanismo de equilibrio.',
        'Accumulated assets earn a yearly interest equal to the average income increase in Sweden (unless the balancing mechanism is activated).', 'apartado 1.1, «The NDC pay-as-you-go system»')
    add(sw, 'ficha-swe-revalorizacion-2', 'Las pensiones del componente nocional se indexan, por regla general, con el crecimiento medio de los ingresos por cotizante.',
        'Pension payments from the NDC system are as a rule indexed by the average rate of growth of earnings per contributor.', 'apartado 1.1, «The NDC pay-as-you-go system»')
    q = 'Sweden indexes pensions based on wage growth minus 1.6%.'
    add(pg, 'ficha-swe-cifra-indexacion-descuento', _num(q, r'minus (\d+\.\d+)%'), q, 'capítulo 3, indicador «Mandatory earnings-related pensions»', 'Descuento sobre el crecimiento de los salarios en la indexación de las pensiones, según la OCDE (Pensions at a Glance 2025).', 'media', '2024', unidad='puntos porcentuales')
    add(o, 'ficha-swe-fondo-1', 'El sistema de reparto tiene un fondo colchón, formado por los fondos AP, que gestiona las diferencias entre las cotizaciones y los gastos de pensiones de un año.',
        'De över- eller underskott som uppstår när pensionsavgifterna är större eller mindre än pensionsutbetalningarna hanteras av Första–Fjärde samt Sjätte AP-fonderna, som tillsammans utgör systemets buffertfond.',
        'capítulo 1, apartado «Inkomstpension»', 'Texto en sueco (el informe se publica en sueco).', 'alta', '2025')
    add(o, 'ficha-swe-fondo-2', 'El primero y el sexto de los fondos AP se han disuelto y sus activos se han traspasado a los demás; los cambios legales entraron en vigor al inicio de 2026.',
        'Första AP-fonden (AP1) och Sjätte AP-fonden (AP6) har avvecklats, och deras tillgångar har överförts till de övriga fonderna.', 'prólogo («Förord»)', 'Texto en sueco.', 'alta', '2025')
    add(o, 'ficha-swe-ajuste-1', 'El mecanismo de equilibrio («balansering») se activa si el índice de balance (cociente entre activos y pasivos del sistema) cae por debajo de la unidad, y deja de aplicarse cuando el índice de balance recupera el nivel del índice de ingresos.',
        'Balanseringen aktiveras om balanstalet faller under 1,0000, det vill säga när systemets pensionsskuld är större än systemets tillgångar och avslutas när balansindex når samma nivå som inkomstindex.',
        'anexo C «Ordlista», entrada «balansering»', 'Entrada de glosario institucional (en sueco).', 'alta', '2025')
    add(o, 'ficha-swe-ajuste-2', 'Mientras el mecanismo está activo, los saldos de las cuentas y las pensiones se indexan con el índice de balance en lugar de con el índice de ingresos.',
        'När balanseringen är aktiv indexeras pensionsbehållningar och pensioner med förändringen i balansindex i stället för inkomstindex', 'anexo C «Ordlista», entrada «balansindex»', 'Entrada de glosario institucional (en sueco).', 'alta', '2025')
    q = 'För årsredovisningsåret 2025 och balanseringsåret 2027 är balanstalet 1,1472, vilket innebär ett överskott på 15 procent.'
    add(o, 'ficha-swe-cifra-balanstal', _num(q, r'balanstalet (\d,\d+)'), q, 'capítulo 1, «Pensionssystemets resultat i korthet»', 'Cociente entre activos y pasivos del sistema de pensión por ingresos; es el índice con el que se decide si se activa el equilibrio.', 'alta', '2025', unidad='cociente activos / pasivos')
    add(o, 'ficha-swe-ajuste-3', 'En agosto de 2025 el grupo de pensiones del Parlamento acordó introducir una «gas» (acelerador) que permitiría subir las pensiones cuando el sistema muestre un superávit a largo plazo, como complemento del freno ya existente.',
        'Den 26 augusti 2025 kom Riksdagens pensionsgrupp överens om att införa en så kallad “gas” i pensionssystemet, som gör det möjligt att höja pensionerna när systemet uppvisar ett långsiktigt överskott.', 'prólogo («Förord»)',
        'Acuerdo político citado por el informe; el informe no detalla aquí si ya está en vigor.', 'alta', '2025')

    # Italia ---------------------------------------------------------------
    add(it, 'ficha-ita-tipo-1', 'La pensión se calcula con el sistema contributivo (cuentas nocionales) para quien no tenía cotizaciones a 31 de diciembre de 1995; con el sistema retributivo y mixto para quien sí las tenía.',
        'La pensione è calcolata con il sistema di calcolo contributivo per i lavoratori privi di anzianità contributiva al 31 dicembre 1995', 'texto principal de la página', 'Texto en italiano. La página habla de «sistema contributivo»; que equivalga a las cuentas nocionales lo dice la OCDE (dato siguiente).', 'alta', '2025')
    add(pg, 'ficha-ita-tipo-2', 'La OCDE incluye a Italia entre los cinco países de la OCDE en los que las cuentas nocionales de aportación definida están en el núcleo del sistema de pensiones.',
        'The notional defined contribution (NDC) schemes are at the core of the pension system in five OECD countries (Italy, Latvia, Norway, Poland and Sweden).', 'capítulo 3, apartado «Architecture of pension systems»', '', 'media', '2024')
    add(pg, 'ficha-ita-tipo-5', 'Para quienes se jubilan en 2024, la OCDE describe el sistema italiano como de prestación definida más cuentas nocionales, según la legislación vigente donde difiere de la más reciente.', 'Italy ✓ DB + NDC', 'capítulo 3, tabla 3.1, panel B', 'Fila del panel B de la tabla (legislación vigente para quienes se jubilan en 2024, donde difiere del panel A).', 'media', '2024', True)
    add(it, 'ficha-ita-tipo-3', 'Con menos de 18 años de cotización a 31 de diciembre de 1995, la pensión se calcula en parte con el sistema retributivo (hasta 1995) y en parte con el contributivo (desde 1996); desde 2012 el contributivo se aplica a toda la antigüedad nueva de todos los trabajadores.',
        'Per i lavoratori con un\'anzianità contributiva inferiore a 18 anni al 31 dicembre 1995 la pensione viene calcolata in parte secondo il sistema retributivo, per l\'anzianità maturata fino al 31 dicembre 1995, in parte con il sistema contributivo, per l\'anzianità maturata dal 1° gennaio 1996.',
        'apartado «Il sistema misto»', 'Texto en italiano.', 'alta', '2025')
    add(it, 'ficha-ita-tipo-4', 'Con al menos 18 años de cotización a 31 de diciembre de 1995, el sistema retributivo se aplicaba a la antigüedad hasta 2011; desde 2012 la antigüedad nueva se calcula con el sistema contributivo.',
        'Il sistema retributivo si applica alle anzianità contributive maturate fino al 31 dicembre 2011 dai lavoratori con almeno 18 anni di contributi al 31 dicembre 1995.', 'apartado «Il sistema retributivo»', 'Texto en italiano.', 'alta', '2025')
    q = 'calcolare i contributi di ogni anno sulla base dell\'aliquota di computo (33% per i dipendenti.'
    add(it, 'ficha-ita-cifra-tipo-computo', _num(q, r'\((\d+)%'), q, 'apartado «Il sistema contributivo»', 'Tipo de cómputo de las cotizaciones de los trabajadores por cuenta ajena; para autónomos y parasubordinados el tipo es el vigente cada año.', 'alta', '2025', unidad='% de la retribución anual')
    add(it, 'ficha-ita-financiacion-1', 'Las cotizaciones de cada año se revalorizan con la variación media quinquenal del PIB nominal para formar el montante individual.',
        'sommare l\'ammontare dei contributi di ciascun anno, rivalutato annualmente sulla base del tasso annuo di capitalizzazione risultante dalla variazione media quinquennale del PIL nominale', 'apartado «Il sistema contributivo»', 'Texto en italiano. La frase describe la revalorización del montante, no la financiación.', 'alta', '2025')
    add(it, 'ficha-ita-inicial-1', 'El montante individual se multiplica por un coeficiente de transformación que varía con la edad del trabajador al jubilarse.',
        'applicare al montante contributivo il coefficiente di trasformazione', 'apartado «Il sistema contributivo»', 'Texto en italiano.', 'alta', '2025')
    q = 'Italy: indexation is to price inflation for low pensions and 75% of price inflation for high pensions.'
    add(pg, 'ficha-ita-revalorizacion-1', 'Las pensiones en curso se indexan con la inflación para las pensiones bajas y con una parte de la inflación para las altas.', q, 'capítulo 3, tabla 3.4 (nota)', 'Se refiere a la legislación para quien entra en el mercado laboral en 2024.', 'media', '2024')
    add(pg, 'ficha-ita-revalorizacion-2', 'Las cuentas nocionales se actualizan con el crecimiento del PIB.', 'Italy uses GDP growth as the notional interest rate applied to NDC accounts', 'capítulo 1, recuadro 1.1', 'La frase del recuadro compara países; la del PIB nominal quinquenal de INPS es la regla detallada.', 'media', '2024')
    add(ag, 'ficha-ita-ajuste-1', 'Italia figura entre los ocho países con un factor de sostenibilidad: determina la pensión inicial en función de la esperanza de vida.',
        'Another adjustment mechanism found in eight countries (FR, FI, IT, LV, PL, PT, SE and NO) is a sustainability factor, which determines the initial pension benefit in function of life expectancy.', 'parte I, capítulo 1, tabla I.1.2 y texto', 'Italia aparece también entre los países con la edad de jubilación ligada a la esperanza de vida en la tabla I.AI.3 del anexo I.', 'media', '2024')

    # Estados Unidos ---------------------------------------------------------
    add(us, 'ficha-usa-tipo-1', 'Programa federal de seguro social financiado con sus propias cotizaciones, formado por el seguro de vejez y supervivencia (OASI) y el de incapacidad (DI), que se tratan conjuntamente (OASDI).',
        'Social Security is composed of Old-Age and Survivors Insurance (OASI) and Disability Insurance (DI), referred to collectively as OASDI.', 'apartado «Social Security Overview»', 'Resumen del Servicio de Investigación del Congreso (CRS) sobre el informe de 2026 de los administradores (Trustees Report).', 'media', '2026')
    add(pg, 'ficha-usa-tipo-2', 'La OCDE lo clasifica como un único componente obligatorio, público y de prestación definida, con una tasa de acumulación que varía con los ingresos y la media de los mejores años de la carrera como base.',
        'United States DB 1.21 [w] B35 w or p p 2.39 0.88', 'capítulo 3, tabla 3.4', 'Fila de la tabla: tipo de plan, tasa de acumulación nominal, medida de ingresos (los mejores años), revalorización, indexación, tope e ingresos pensionables.', 'media', '2024', True)
    add(us, 'ficha-usa-financiacion-1', 'Se financia principalmente con un impuesto sobre la nómina aplicado a los ingresos cubiertos hasta un límite anual.',
        'The OASDI program is primarily financed (91.3% of total revenues in 2025) through a payroll tax applied to Social Security–covered earnings up to an annual limit.', 'apartado «Social Security Overview»', 'El porcentaje es de los ingresos totales de 2025.', 'media', '2025')
    add(us, 'ficha-usa-cifra-peso-impuesto-nomina', 91.3, 'The OASDI program is primarily financed (91.3% of total revenues in 2025) through a payroll tax applied to Social Security–covered earnings up to an annual limit.', 'apartado «Social Security Overview»',
        'Peso del impuesto sobre la nómina en los ingresos totales de 2025.', 'media', '2025', unidad='% de los ingresos totales')
    add(us, 'ficha-usa-financiacion-2', 'Una parte de las prestaciones tributa en el impuesto sobre la renta y esa recaudación es una segunda fuente de financiación; los intereses de los fondos son una tercera.',
        'Some beneficiaries pay income tax on a portion of their Social Security benefits, providing a second source of program financing (4.0% of total revenue in 2025).', 'apartado «Social Security Overview»', '', 'media', '2025')
    q = 'United States 5.3 5.3 10.6 2.39 10.6'
    add(pg, 'ficha-usa-cifra-cotizacion-total', _num(q, r'5\.3 5\.3 (\d+\.\d+)'), q, 'capítulo 8, tabla 8.1', 'Cotización obligatoria a pensiones de personas trabajadoras del sector privado en 2024 (trabajador 5,3 % y empresa 5,3 %); la tabla no marca para Estados Unidos que la cotización financie también la incapacidad.', 'media', '2024', True, '% del salario')
    q = 'United States: valorisation with earnings growth to age 60, no adjustment from 60 to 62, valorisation with price inflation from 62 to 67.'
    add(pg, 'ficha-usa-inicial-1', 'Los ingresos pasados se revalorizan con el crecimiento de los salarios hasta los 60 años, no se ajustan de los 60 a los 62 y se revalorizan con la inflación de los 62 a los 67.', q, 'capítulo 3, tabla 3.4 (nota)', '', 'media', '2024')
    add(pg, 'ficha-usa-inicial-2', 'La pensión se calcula sobre los mejores años de la carrera con una tasa de acumulación que es mayor para los ingresos bajos.',
        'However, in Czechia, Portugal, the United States and for the public scheme in Switzerland, entitlements vary with earnings levels, granting higher accrual rates to lower earners.', 'capítulo 3, apartado «Mandatory earnings-related pensions»', '', 'media', '2024')
    add(pg, 'ficha-usa-revalorizacion-1', 'Las pensiones en curso se indexan con los precios.', 'United States DB 1.21 [w] B35 w or p p 2.39 0.88', 'capítulo 3, tabla 3.4 (columna de indexación)', 'La columna «Indexation rate» de la fila de Estados Unidos es «p» (inflación de precios) según la leyenda de la tabla.', 'media', '2024', True)
    add(us, 'ficha-usa-fondo-1', 'Los ingresos superiores a los gastos se mantienen en valores del Tesoro que devengan intereses y quedan reservados en los fondos fiduciarios para pagar prestaciones y ciertos gastos administrativos.',
        'Excess revenues are held in interest-bearing U.S. Treasury securities, providing a third source of funding for the program', 'apartado «Social Security Overview»', 'Los fondos y sus cifras figuran en el apartado de fondos colchón.', 'media', '2026')
    add(us, 'ficha-usa-ajuste-1', 'Si se agotan los fondos, el programa solo podría pagar en prestaciones lo que reciba en ingresos; la fuente consultada no describe un mecanismo de ajuste automático previo al agotamiento.',
        'If assets held in the trust funds were to be depleted, the OASDI program could pay out in benefits only what it receives in revenues.', 'apartado «The Trust Funds»', 'La segunda parte de la frase es una limitación de esta web: el resumen del CRS no menciona ese mecanismo y el Trustees Report original no era accesible desde el entorno de trabajo (ver docs/PENDIENTE_DATOS.md).', 'media', '2026')

    # Canadá -------------------------------------------------------------------
    add(ca, 'ficha-can-tipo-1', 'El Plan de Pensiones de Canadá (CPP) tiene un plan base, financiado parcialmente, y un plan adicional, financiado totalmente, con cotizaciones sobre ingresos del trabajo.',
        'the CPP and QPP each consist of base and additional plans, which are, respectively, partially and fully funded based on contributions on employment earnings', 'apéndice sobre el sistema canadiense de ingresos de jubilación', '', 'alta', '2024')
    add(ca, 'ficha-can-tipo-2', 'Nació como un plan de reparto con una reserva pequeña, equivalente a unos dos años de prestaciones; las condiciones demográficas y económicas llevaron a prefinanciarlo.',
        'The CPP was initially established as a pay-as-you-go plan with a small reserve fund worth about two years of benefits.', 'apéndice sobre el sistema canadiense de ingresos de jubilación', '', 'alta', '2024')
    t = 'The CPP statute gives the federal and provincial Ministers of Finance the authority to make changes to the Plan’s contribution rates through regulation, in connection with a triennial review.'
    add(ca, 'ficha-can-financiacion-1', 'Los ministros de Finanzas federal y provinciales pueden modificar los tipos de cotización por reglamento en una revisión trienal; los aumentos anuales no pueden superar un límite y, por encima, hace falta una ley.', t, 'apéndice A, «Contribution rates»', 'El límite del aumento anual consta en la frase siguiente del informe.', 'alta', '2024')
    q = '2024 and later 9.9 2.0 8.0'
    add(ca, 'ficha-can-cifra-tipo-base', 9.9, q, 'apéndice A, tabla de tipos de cotización', 'Tipo de cotización del plan base (suma de trabajador y empresa) sobre los ingresos cotizables.', 'alta', '2024', unidad='% de los ingresos cotizables')
    add(ca, 'ficha-can-cifra-tipo-adicional-1', 2.0, q, 'apéndice A, tabla de tipos de cotización', 'Primer tipo adicional (plan adicional), desde 2023.', 'alta', '2024', unidad='% de los ingresos cotizables')
    add(ca, 'ficha-can-cifra-tipo-adicional-2', 8.0, q, 'apéndice A, tabla de tipos de cotización', 'Segundo tipo adicional (plan adicional), aplicable a los ingresos entre el primer y el segundo límite.', 'alta', '2024', unidad='% de los ingresos entre los dos límites')
    add(pg, 'ficha-can-inicial-1', 'La pensión base de jubilación se calcula como porcentaje de la media de los ingresos de toda la vida laboral, con los ingresos pasados revalorizados con los salarios.',
        'Canada DB 0.83 L w p [c]', 'capítulo 3, tabla 3.4', 'Fila de la tabla: tasa de acumulación nominal, media de toda la vida («L»), revalorización con los salarios («w») e indexación de las pensiones con condiciones («p [c]»).', 'media', '2024', True)
    add(pg, 'ficha-can-inicial-2', 'La acumulación de derechos se detiene tras una duración máxima de la carrera.', 'This is the case in Belgium (45 years), Canada (40 years), Portugal (40 years), Spain (100%), Türkiye (90%) and the United States (35 years).', 'capítulo 3, tabla 3.4 (nota)', 'La nota enumera los países en los que la acumulación se detiene tras cierto número de años de cotización o al alcanzar cierta tasa total.', 'media', '2024')
    add(pg, 'ficha-can-revalorizacion-1', 'Las pensiones en curso se indexan con los precios, condicionadas a la sostenibilidad financiera.', '[c] = valorisation/indexation conditional on financial sustainability', 'capítulo 3, tabla 3.4 (nota)', 'La marca [c] figura en la columna de indexación de Canadá.', 'media', '2024', True)
    add(ci, 'ficha-can-fondo-1', 'Las cotizaciones que no hacen falta para pagar las prestaciones corrientes se transfieren a CPP Investments, que las invierte; esas cotizaciones y sus rendimientos respaldan las prestaciones futuras.',
        'Contributions made to the CPP by individuals and employers that are not needed to pay current CPP benefits are transferred to CPP Investments.', 'apartado de gobernanza', 'La cifra del fondo figura en el apartado de fondos colchón.', 'alta', '2026')
    t = 'The base CPP contribution rate would then be increased in stages and a possible temporary freeze on inflation adjustments to benefits in pay would apply.'
    add(ca, 'ficha-can-ajuste-1', 'Si el informe actuarial trienal proyecta un tipo mínimo por encima del legal y los ministros no recomiendan subirlo ni mantenerlo, se aplicarían las disposiciones de «tipos insuficientes»: el tipo base aumentaría por etapas y podría congelarse temporalmente la indexación de las prestaciones en curso.',
        t, 'apéndice A, «Contribution rates»', 'Es un mecanismo mixto: se activa por defecto si los ministros no actúan.', 'alta', '2024')
    t = 'Pension Plan Sustainability Regulations would provide the actions to take: changes to benefits and possibly the additional contribution rates.'
    add(ca, 'ficha-can-ajuste-2', 'En el plan adicional, si el tipo mínimo se desvía del tipo legal y los ministros no acuerdan cómo corregirlo, un reglamento de sostenibilidad fija las medidas: cambios en las prestaciones y, en su caso, en los tipos adicionales.',
        t, 'apéndice A, «Contribution rates»', '', 'alta', '2024')
    c33 = documento('cpp33')
    q = 'This report confirms that if the base CPP is amended as per Division 5 of Part 3 of Bill C-30 – Spring Economic Update 2026 Implementation Act, the reduced statutory contribution rate of 9.5% for the year 2027 and thereafter is sufficient to finance the base CPP over the long term.'
    add(c33, 'ficha-can-financiacion-2', 'Un informe actuarial suplementario evalúa el efecto de reducir el tipo legal del plan base si se modifica el plan según un proyecto de ley; no consta en las fuentes consultadas si esa modificación está aprobada.', q, 'apartado 1 «Highlights of the report»',
        'El informe es condicional («if the base CPP is amended»); el tipo legal vigente en la fecha del informe sigue siendo el del apéndice A del informe 32.º.', 'alta', '2026')
    add(c33, 'ficha-can-cifra-tipo-base-propuesto', _num(q, r'rate of (\d+\.\d+)%'), q, 'apartado 1 «Highlights of the report»', 'Tipo legal base que resultaría desde 2027 si se aprobara la modificación; no es el tipo vigente.', 'alta', '2026', unidad='% de los ingresos cotizables')
    q = 'The minimum contribution rate (MCR) to sustain the base Plan is 9.21% of contributory earnings'
    add(ca, 'ficha-can-cifra-tipo-minimo-base', 9.21, q, 'capítulo 1, «Highlights»', 'Tipo mínimo del plan base que, según el actuario jefe, sostiene el plan (años 2028 a 2033); es inferior al legal.', 'alta', '2024', unidad='% de los ingresos cotizables')

    escribe('fichas-paises', 'fichas-paises',
            'Fichas de Suecia, Italia, Estados Unidos y Canadá: tipo de sistema, financiación, pensión inicial, revalorización, fondo de reserva y ajuste',
            'Rasgos de cada sistema con cita literal, página y huella del documento: ficha de Suecia del Ageing Report 2024 y Orange rapport 2025 (Pensionsmyndigheten); portal de INPS y Ageing Report 2024 para Italia; '
            'resumen del CRS sobre el Trustees Report de 2026, «Pensions at a Glance 2025» para Estados Unidos; informe actuarial 32.º del CPP (OSFI) y CPP Investments para Canadá.',
            data=d)


# ───────────────────────────── 6. Fondos colchón ─────────────────────────────
def fondos():
    o, ci, us = documento('orange25'), documento('cppi26'), documento('crs')
    d = []
    d.append(o.dato('fondo-swe-descripcion', 'Un fondo colchón («buffertfond») gestiona las diferencias periódicas entre cotizaciones y gastos de pensiones en un sistema de reparto; su fin principal es estabilizar los pagos o el tipo de cotización frente a las variaciones económicas y demográficas.', 'texto',
                    'hanterar periodiska skillnader mellan pensionsavgifter och pensionsutgifter i ett fördelningssystem. En buffertfonds främsta syfte är att stabilisera pensionsutbetalningarna och/eller pensionsavgiften i förhållande till ekonomiska och demografiska variationer.',
                    'anexo C «Ordlista», entrada «buffertfond»', 'Entrada de glosario institucional (en sueco).', 'alta', '2025'))
    d.append(o.dato('fondo-swe-composicion', 'El fondo colchón de la pensión por ingresos está formado por cinco fondos AP: el primero a cuarto y el sexto; el sexto no recibe cotizaciones ni paga pensiones.', 'texto',
                    'Den Sjätte AP-fonden tilldelas inte några avgiftsinkomster och betalar inte pensioner.', 'anexo C «Ordlista», entrada «AP-fonderna»', 'Texto en sueco. A comienzos de 2026 el primero y el sexto se disuelven (véase la ficha de Suecia).', 'alta', '2025'))
    q = 'Buffertfonden 1 696 2 004 1 826 1 950 2 130 2 234'
    d.append(o.dato('fondo-swe-cifra-valor', _num(q, r'2 130 (2 \d{3})', int), 'miles de millones de coronas suecas (al cierre de 2025)', q, 'capítulo 1, tabla 1.1 «Inkomstpensionssystemets tillgångar och skulder», fila «Buffertfonden»',
                    'Valor del fondo colchón en el año de cálculo 2025, es decir, al cierre de 2025 («vid årsskiftet 25/26» según el texto del informe). La tabla da la serie de 2020 a 2025.', 'alta', '2025', True))
    d.append(ci.dato('fondo-can-descripcion', 'Las cotizaciones al CPP que no hacen falta para pagar las prestaciones corrientes se transfieren a CPP Investments, que las invierte; esas cotizaciones y sus rendimientos respaldan las prestaciones futuras.', 'texto',
                     'These contributions and investment returns generated by CPP Investments support the payment of future retirement benefits at the benefit levels set by the CPP’s government stewards.', 'apartado de gobernanza', '', 'alta', '2026'))
    q = 'CPP Investments ended its fiscal year on March 31, 2026 with net assets of $793.3 billion'
    d.append(ci.dato('fondo-can-cifra-activos-netos', _num(q, r'\$(\d+\.\d)', float), 'miles de millones de dólares canadienses (a 31 de marzo de 2026)', q, 'Management’s Discussion and Analysis, «Fund Composition and Performance»',
                     'Activos netos del fondo a 31 de marzo de 2026 (cierre del ejercicio fiscal 2026 de CPP Investments), con los del plan base y los del adicional por separado en los dos datos siguientes.', 'alta', '2026'))
    q = 'The base CPP account ended fiscal 2026 with net assets of $712.9 billion'
    d.append(ci.dato('fondo-can-cifra-plan-base', _num(q, r'\$(\d+\.\d)', float), 'miles de millones de dólares canadienses (a 31 de marzo de 2026)', q, 'Management’s Discussion and Analysis, «Fund Composition and Performance»', 'Activos netos del plan base a 31 de marzo de 2026.', 'alta', '2026'))
    q = 'The additional CPP account ended fiscal 2026 with net assets of $80.4 billion'
    d.append(ci.dato('fondo-can-cifra-plan-adicional', _num(q, r'\$(\d+\.\d)', float), 'miles de millones de dólares canadienses (a 31 de marzo de 2026)', q, 'Management’s Discussion and Analysis, «Fund Composition and Performance»', 'Activos netos del plan adicional a 31 de marzo de 2026.', 'alta', '2026'))
    d.append(us.dato('fondo-usa-descripcion', 'Los fondos fiduciarios (uno de vejez y supervivencia y otro de incapacidad, entidades legalmente distintas) llevan la cuenta de ingresos y costes de cada programa y conservan lo acumulado en los años en que los ingresos superan a los costes.', 'texto',
                     'Using a trust fund allows the OASI and DI programs to track their respective programs\' revenues and costs and to hold any accumulated assets from years when revenues exceed costs.', 'apartado «The Trust Funds»',
                     'Resumen del CRS sobre el informe de 2026 de los administradores; el Trustees Report original (SSA) no era accesible desde el entorno de trabajo.', 'media', '2026'))
    q = 'Ending trust funds\' reserves 2,540.0 2,561.3 2,357.7'
    d.append(us.dato('fondo-usa-cifra-reservas', 2561.3, 'miles de millones de dólares (al cierre de 2025)', q, 'tabla 2 del resumen del CRS («Financial Operations for the Social Security Trust Funds»), columna «2025 (actual)»',
                     'Reservas de los fondos fiduciarios (OASDI) al cierre de 2025 según el informe de 2026 de los administradores, bajo sus hipótesis intermedias. Las otras dos cifras de la fila son la proyección del informe de 2025 para ese cierre y la proyección del informe de 2026 para el cierre de 2026.', 'media', '2025'))
    d.append(us.dato('fondo-usa-escenario', 'Hipótesis intermedias del informe de los administradores, que reflejan sus mejores estimaciones de la experiencia futura.', 'texto',
                     'Table 1 shows the trust funds\' key dates under the trustees\' intermediate assumptions, which reflect their best estimates of future experience.', 'apartado «The Trust Funds»', 'Escenario de las fechas de agotamiento y de las reservas proyectadas del resumen.', 'media', '2026'))
    d.append(us.dato('fondo-usa-agotamiento-oasdi', 'Tercer trimestre de 2034 (fondos de vejez y supervivencia e incapacidad, en conjunto).', 'texto',
                     'On a combined basis, this year\'s report projects the OASDI trust funds to become depleted in the third quarter of 2034.', 'apartado «The Trust Funds»', 'Fecha proyectada de agotamiento de las reservas, tal como la recoge el resumen del CRS del informe de 2026, bajo las hipótesis intermedias.', 'media', '2026'))
    d.append(us.dato('fondo-usa-agotamiento-oasi', 'Cuarto trimestre de 2032 (fondo de vejez y supervivencia).', 'texto',
                     'the trustees project the OASI trust fund reserves to be depleted in the fourth quarter of 2032', 'apartado «The Trust Funds»', 'Bajo las hipótesis intermedias.', 'media', '2026'))
    d.append(us.dato('fondo-usa-agotamiento-di', 'El fondo de incapacidad no se proyecta que se agote en el periodo de proyección de 75 años.', 'texto',
                     'The DI trust fund is not projected to become depleted in the 75-year projection period.', 'apartado «The Trust Funds»', 'Bajo las hipótesis intermedias.', 'media', '2026'))
    q = 'income from tax revenues is projected to cover approximately 83% of scheduled benefits in 2034 and decrease to 65% by 2100'
    d.append(us.dato('fondo-usa-cifra-prestaciones-pagables-2034', _num(q, r'approximately (\d+)%', int), '% de las prestaciones programadas (en 2034)', q, 'apartado «The Trust Funds»',
                     'Parte de las prestaciones programadas que podrían pagarse con los ingresos por impuestos en 2034, tras el agotamiento de las reservas (bajo las hipótesis intermedias); la misma frase da una cifra menor para 2100.', 'media', '2034'))
    escribe('fondos-reserva', 'fondos-reserva',
            'Fondos colchón de Suecia (fondos AP), Canadá (CPP Investments) y Estados Unidos (fondos fiduciarios del OASDI)',
            'Descripción, cifra más reciente y fecha de cada fondo, con cita literal, página y huella del documento: Orange rapport 2025 (Pensionsmyndigheten), informe anual del ejercicio fiscal 2026 de CPP Investments y resumen del CRS '
            'sobre el informe de 2026 de los administradores de la Seguridad Social de EE. UU., con la fecha de agotamiento proyectada y su escenario.', data=d)


# ───────────────────────────── 5. Países con mecanismo de ajuste automático ─────────────────────────────
def mfa():
    o, sw, de, ai, et, mh, ca = (documento(k) for k in ('orange25', 'ageing-swe', 'ageing-deu', 'ageing', 'etk', 'mhlw', 'cpp32'))
    d = []

    def add(doc, id_, valor, cita, apartado, nota='', conf='media', periodo='2024', layout=False):
        d.append(doc.dato(id_, valor, 'texto', cita, apartado, nota, conf, periodo, layout))

    # Suecia
    add(o, 'mfa-swe-mecanismo-1', 'Mecanismo de equilibrio («balansering»): método para restablecer el equilibrio financiero del sistema de pensión por ingresos.', 'metod för att återställa den finansiella balansen i systemet för inkomst- och tilläggspension inom den allmänna pensionen.',
        'anexo C «Ordlista», entrada «balansering»', 'Entrada de glosario institucional (en sueco).', 'alta', '2025')
    add(o, 'mfa-swe-indicador-1', 'Índice de balance («balanstal»): cociente entre los activos y la deuda por pensiones del sistema; el equilibrio se activa si baja de la unidad.', 'tal som uttrycker förhållandet mellan tillgångar och pensionsskuld i systemet för inkomstpension och tilläggspension',
        'anexo C «Ordlista», entrada «balanstal»', 'Entrada de glosario institucional (en sueco).', 'alta', '2025')
    add(o, 'mfa-swe-parte-1', 'Ajusta las pensiones y los saldos de las cuentas: mientras está activo se indexan con el índice de balance en vez de con el índice de ingresos.', 'När balanseringen är aktiv indexeras pensionsbehållningar och pensioner med förändringen i balansindex i stället för inkomstindex',
        'anexo C «Ordlista», entrada «balansindex»', 'Entrada de glosario institucional (en sueco).', 'alta', '2025')
    add(sw, 'mfa-swe-parte-2', 'El mecanismo permite al sistema financiar sus obligaciones con un tipo de cotización fijo y reglas sin cambios, sea cual sea la evolución demográfica o económica; no actúa sobre la cotización.',
        'The automatic balancing mechanism guarantees that the system will be able to finance its obligations with a fixed contribution rate and unchanged rules regardless of the demographic or economic development.', 'apartado 1.1, «The NDC pay-as-you-go system»')
    # Alemania
    add(ai, 'mfa-deu-mecanismo-1', 'La Comisión Europea incluye a Alemania entre los países con mecanismo de equilibrio automático, que reduciría la indexación de las pensiones si el sistema incurriera en déficit.',
        'four countries (DE, LT, LU and SE) have automatic balancing mechanisms, which would reduce pension indexation if the pension system were to incur a deficit', 'parte I, capítulo 1, tabla I.1.2 y texto')
    add(de, 'mfa-deu-indicador-1', 'Factor de sostenibilidad: mide la variación del número de cotizantes estandarizados respecto del de pensionistas estandarizados, es decir, el cociente entre pensionistas y cotizantes del sistema.',
        'The ‘sustainability factor(sf), that measures the change in the number of standardised contributors in relation to the number of standardised pensioners, links the adjustment of the pension point value to the changes in the statutory pension scheme’s dependency ratio',
        'apartado 1.2 (indexación del valor del punto de pensión)')
    add(de, 'mfa-deu-parte-1', 'Ajusta la pensión: el valor del punto de pensión evoluciona con un factor salarial, un factor de cotización (si sube el tipo de cotización, se reduce la subida del punto) y el factor de sostenibilidad.',
        'An increase of contribution rates will reduce the adjustment of the pension point value and respectively vice versa.', 'apartado 1.2 (indexación del valor del punto de pensión)')
    add(ai, 'mfa-deu-parte-2', 'El tipo de cotización se ajusta para que el «fondo de sostenibilidad» mantenga una cantidad dentro de un intervalo respecto del gasto mensual en pensiones.',
        'In Germany, the contribution rate is adjusted to ensure that the ‘sustainability fund’ holds an amount between 20% and 150% of the monthly pension expenditure.', 'parte I, capítulo 1, apartado sobre financiación y saldo del sistema')
    add(de, 'mfa-deu-parte-3', 'Hasta 2025 se aplica una «doble barrera» temporal: un nivel mínimo de la pensión neta antes de impuestos y un tope del tipo de cotización.',
        'Temporarily, until 2025 a so-called “double boundary” is applicable that sets a pension value', 'apartado 1.2 (indexación del valor del punto de pensión)')
    # Finlandia
    add(ai, 'mfa-fin-mecanismo-1', 'Finlandia figura entre los países con un factor de sostenibilidad que determina la pensión inicial en función de la esperanza de vida.',
        'Another adjustment mechanism found in eight countries (FR, FI, IT, LV, PL, PT, SE and NO) is a sustainability factor, which determines the initial pension benefit in function of life expectancy.', 'parte I, capítulo 1, tabla I.1.2 y texto')
    add(et, 'mfa-fin-mecanismo-2', 'Coeficiente de esperanza de vida: se aplica a la pensión al empezar, afecta a su cuantía de forma permanente y se introdujo en la reforma de 2005 para limitar el crecimiento del gasto por mayor esperanza de vida y retrasar la jubilación.',
        'The purpose of the coefficient is to limit the growth in pension expenditure due to rising life expectancy and to defer retirement.', 'sección «Life expectancy coefficient and how it is determined»', '', 'alta', '2026')
    add(et, 'mfa-fin-indicador-1', 'Se determina para cada cohorte de nacimiento a los 62 años, con la esperanza de vida y las tasas de mortalidad, y no cambia una vez confirmado.',
        'The life expectancy coefficient is determined for each birth cohort at age 62. It will not change after it has been confirmed.', 'sección «Determining the life expectancy coefficient»', '', 'alta', '2026')
    add(et, 'mfa-fin-parte-1', 'Ajusta la pensión inicial: al aumentar la esperanza de vida el coeficiente reduce la pensión mensual, y el efecto puede compensarse retrasando la jubilación.',
        'As life expectancy rises, the life expectancy coefficient reduces the monthly pension.', 'sección «Effect of life expectancy coefficient on monthly pension…»', '', 'alta', '2026')
    add(ai, 'mfa-fin-parte-2', 'El tipo de cotización se fija en un nivel que cubre la parte capitalizada del sistema público y mantiene los fondos colchón en su nivel objetivo.',
        'the contribution rate in Finland is set at a level that covers the funded part of the public scheme and keeps the buffer funds at their target level', 'parte I, capítulo 1, apartado sobre financiación y saldo del sistema')
    # Japón
    add(mh, 'mfa-jpn-mecanismo-1', 'Indexación macroeconómica («macro-economic slide»): desde la reforma de 2004 el crecimiento de las pensiones se ajusta, en vez de seguir directamente los salarios y los precios, hasta que las prestaciones se equilibran con los costes.',
        'With the 2004 revision, a system was introduced that the growth of pension amounts is adjusted instead of directly utilizing wage and price increases in calculating the pension amounts, until pension benefits are balanced within the costs.', 'sección «Detailed Information 1 Macro-Economic Slide Formula»',
        'Edición de 2021 del libro blanco del ministerio japonés; no se ha comprobado una edición posterior.', 'media', '2021')
    add(mh, 'mfa-jpn-indicador-1', 'La tasa de ajuste depende de la caída de la población cubierta por las pensiones públicas y de una tasa fija que tiene en cuenta el aumento de la esperanza de vida media.',
        'Decrease rate of the total number of people covered by public pensions + fixed rate with consideration of growth rate of average life expectancy', 'sección «Detailed Information 1 Macro-Economic Slide Formula»', '', 'media', '2021')
    add(mh, 'mfa-jpn-indicador-2', 'El ajuste entra en vigor si las verificaciones actuariales, que se hacen al menos cada cinco años, prevén que es difícil mantener el equilibrio financiero durante un periodo de unos cien años.',
        'The adjustment of the amount of benefits is put in force in case it is anticipated, in actuarial verifications that are held at least once in five years, that keeping the financial equilibrium of pension is difficult throughout the financial equilibrium period', 'sección «Detailed Information 1 Macro-Economic Slide Formula»', '', 'media', '2021')
    add(mh, 'mfa-jpn-parte-1', 'Ajusta las pensiones: las de nuevos beneficiarios siguen el crecimiento de los salarios menos la tasa de ajuste, y las de quienes ya cobran, el de los precios menos la tasa de ajuste.',
        'People who newly start receiving pension (new decision recipients) : wage growth - slide adjustment rate*', 'sección «Detailed Information 1 Macro-Economic Slide Formula»', '', 'media', '2021')
    # Canadá
    add(ca, 'mfa-can-mecanismo-1', 'Mecanismo mixto, no puramente automático. Disposiciones sobre «tipos insuficientes»: si el informe actuarial trienal proyecta un tipo mínimo por encima del legal y los ministros de Finanzas no recomiendan subirlo ni mantenerlo, el tipo base aumentaría por etapas y podría congelarse temporalmente la indexación de las pensiones en curso.',
        'the insufficient rates provisions of the Canada Pension Plan would apply', 'apéndice A, «Contribution rates»', 'Mecanismo mixto: se activa por defecto si los ministros no actúan (no es puramente automático).', 'alta', '2024')
    add(ca, 'mfa-can-indicador-1', 'El informe actuarial trienal proyecta un tipo mínimo de cotización por encima del tipo legal del plan base.',
        'if a triennial CPP actuarial report projects a minimum contribution rate in excess of the statutory rate', 'apéndice A, «Contribution rates»', '', 'alta', '2024')
    add(ca, 'mfa-can-parte-1', 'Ajusta ambos lados: el tipo de cotización base aumentaría por etapas y la indexación de las prestaciones en curso podría congelarse temporalmente.',
        'The base CPP contribution rate would then be increased in stages and a possible temporary freeze on inflation adjustments to benefits in pay would apply.', 'apéndice A, «Contribution rates»', '', 'alta', '2024')
    add(ca, 'mfa-can-parte-2', 'En el plan adicional, si no se acuerda cómo corregir la desviación, un reglamento de sostenibilidad fija cambios en las prestaciones y, en su caso, en los tipos adicionales.',
        'Pension Plan Sustainability Regulations would provide the actions to take: changes to benefits and possibly the additional contribution rates.', 'apéndice A, «Contribution rates»', '', 'alta', '2024')
    escribe('ajuste-automatico', 'ajuste-automatico',
            'Mecanismos de ajuste automático de Suecia, Alemania, Finlandia, Japón y Canadá: qué indicador los activa y qué parte ajustan',
            'Descripción de cada mecanismo con cita literal, página y huella del documento: Orange rapport 2025 y ficha de Suecia, ficha de Alemania y tablas del Ageing Report 2024, Centro Finlandés de Pensiones, libro blanco del ministerio japonés (edición de 2021) e informe actuarial 32.º del CPP. '
            'Sin valoración de si los mecanismos funcionan. La edición de 2021 de «Pensions at a Glance» sobre ajuste automático no se pudo descargar (OCDE devuelve 403): ver docs/PENDIENTE_DATOS.md.', data=d)


# ───────────────────────────── 4. Cinco principios de diseño: Suecia, Estados Unidos y España ─────────────────────────────
def _item(fichero, id_):
    d = json.load(open(f'{REPO}/data/{fichero}'))
    for x in d['data']:
        if x['id'] == id_:
            return x
    raise KeyError((fichero, id_))


def _copia(fichero, id_, nuevo_id, valor, nota=''):
    """Dato de España copiado de data/parametros o data/normativa: misma fuente, fecha, cita y ubicación; solo cambia la etiqueta."""
    x = _item(fichero, id_)
    n = f'Copiado de data/{fichero}#{id_}.' + (f' {nota}' if nota else '')
    out = {'id': nuevo_id, 'value': valor, 'unit': 'texto', 'period': x['period'], 'source': x['source'], 'fetchedAt': x['fetchedAt'], 'confidence': x['confidence'],
           'notes': n, 'quote': x['quote'], 'location': x['location']}
    return out


def _copia_norma(norma_id, parametro, nuevo_id, valor, nota=''):
    """Dato de España copiado de data/normativa/cronologia.json (cambio de una norma): la evidencia es la cita y los artículos, la ubicación."""
    d = json.load(open(f'{REPO}/data/normativa/cronologia.json'))
    n = next(x for x in d['normas'] if x['id'] == norma_id)
    c = next(x for x in n['cambios'] if x['parametro'] == parametro)
    return {'id': nuevo_id, 'value': valor, 'unit': 'texto', 'period': n['fecha'][:4],
            'source': {'title': n['titulo'], 'publisher': 'Boletín Oficial del Estado (BOE)', 'url': f"https://www.boe.es/buscar/doc.php?id={n['boeId']}", 'docId': n['boeId']},
            'fetchedAt': n['fetchedAt'], 'confidence': n['confidence'],
            'notes': f'Copiado de data/normativa/cronologia.json (norma {norma_id}, cambio «{parametro}»).' + (f' {nota}' if nota else ''),
            'quote': c['evidencia'], 'location': c['articulos']}


def principios():
    sw, o, pg, us = documento('ageing-swe'), documento('orange25'), documento('paag'), documento('crs')
    d = []

    def add(doc, id_, valor, cita, apartado, nota='', conf='media', periodo='2024', layout=False):
        d.append(doc.dato(id_, valor, 'texto', cita, apartado, nota, conf, periodo, layout))

    # Suecia
    add(sw, 'principio-swe-q1-1', 'Sí: la prestación se basa en las cotizaciones de toda la vida, de modo que todos los años con ingresos aumentan la pensión.',
        'First, the benefit is based on lifetime contributions, which implies that all years with earnings will increase the benefit.', 'apartado 1.1, «There is no statutory retirement age»')
    add(sw, 'principio-swe-q2-1', 'Sí: la pensión se calcula con la esperanza de vida unisex de la cohorte en la fecha de jubilación (divisor de la anualidad).',
        'the level of the benefit is calculated using the cohort-specific unisex life expectancy at the date of retirement.', 'apartado 1.1, «There is no statutory retirement age»')
    add(sw, 'principio-swe-q3-1', 'Las cuentas ganan un interés anual igual al aumento medio de los ingresos en Suecia, salvo que el mecanismo de equilibrio esté activo (entonces se usa el índice de balance).',
        'Accumulated assets earn a yearly interest equal to the average income increase in Sweden (unless the balancing mechanism is activated).', 'apartado 1.1, «The NDC pay-as-you-go system»')
    add(o, 'principio-swe-q4-1', 'La cotización a pensiones tiene un tipo propio, igual al derecho de pensión que se anota en las cuentas individuales.',
        'Pensionsrätten är 18,5 procent av pensionsunderlaget, lika stor som den sammanlagda pensionsavgiften som tillfaller pensionssystemet.', 'anexo C «Ordlista», entrada «pensionsrätt»', 'Texto en sueco.', 'alta', '2025')
    add(o, 'principio-swe-q5-1', 'Las pensiones en curso se indexan con el cambio del índice de ingresos reducido en un tipo ya anticipado en el divisor; durante un periodo de equilibrio se sustituye por el índice de balance.',
        'årlig omräkning av inkomstpension och tilläggspension utifrån förändring i inkomstindex. Förändringen i index reduceras med den ränta om 1,6 procent som tillgodoräknats i delningstalet.', 'anexo C «Ordlista», entrada «följsamhetsindexering»', 'Texto en sueco.', 'alta', '2025')
    # Estados Unidos
    add(pg, 'principio-usa-q1-1', 'La base de cálculo toma los mejores años de la carrera, no toda la carrera.',
        'Portugal, Slovenia and the United States also come close by using the best 40, 35 and 35 years, respectively.', 'capítulo 3, apartado «Mandatory earnings-related pensions»')
    add(pg, 'principio-usa-q3-1', 'Los ingresos pasados se revalorizan con el crecimiento de los salarios hasta una edad, no se ajustan en un tramo de edad y se revalorizan con los precios después.',
        'United States: valorisation with earnings growth to age 60, no adjustment from 60 to 62, valorisation with price inflation from 62 to 67.', 'capítulo 3, tabla 3.4 (nota)')
    add(us, 'principio-usa-q4-1', 'El impuesto sobre la nómina financia el programa OASDI: el seguro de vejez y supervivencia y el seguro de incapacidad, con fondos fiduciarios legalmente distintos.',
        'The OASDI program is primarily financed (91.3% of total revenues in 2025) through a payroll tax applied to Social Security–covered earnings up to an annual limit.', 'apartado «Social Security Overview»', 'La composición del programa consta en la frase anterior del resumen del CRS.', 'media', '2025')
    add(pg, 'principio-usa-q5-1', 'Las pensiones en curso se indexan con los precios.', 'United States DB 1.21 [w] B35 w or p p 2.39 0.88', 'capítulo 3, tabla 3.4 (columna de indexación)', 'La columna «Indexation rate» de la fila de Estados Unidos es «p».', 'media', '2024', True)
    # España (copiado de data/parametros y data/normativa)
    x = _item('parametros/periodo-calculo-base-reguladora.json', '2026')
    n_bases = _num(x['quote'], r'las (\d+) bases de cotización de mayor importe', int)
    d.append(_copia('parametros/periodo-calculo-base-reguladora.json', '2026', 'principio-esp-q1-1',
                    f'Para las pensiones causadas en 2026 la base reguladora toma las {n_bases} bases de cotización de mayor importe dentro de los {int(x["value"])} meses anteriores al hecho causante, no toda la carrera; el periodo se amplía según el calendario de la disposición transitoria.',
                    'Etiqueta construida con las cifras del dato original.'))
    d.append(_copia_norma('ley-21-2021', 'factor-sostenibilidad', 'principio-esp-q2-1', 'La Ley 21/2021 deroga el factor de sostenibilidad de la Ley 23/2013 (que ajustaba la pensión inicial a la esperanza de vida) y lo sustituye por un mecanismo de equidad intergeneracional.',
                          'La descripción del factor derogado consta en el cambio «factor-sostenibilidad» de la Ley 23/2013 de la misma cronología.'))
    d.append(_copia_norma('rdl-2-2023', 'mei', 'principio-esp-q2-2', 'El mecanismo de equidad intergeneracional que lo sustituye es una cotización finalista que nutre el Fondo de Reserva, no un ajuste de la pensión inicial a la esperanza de vida.',
                          'La segunda parte de la etiqueta se apoya en que la cita describe una cotización finalista, no un coeficiente sobre la pensión.'))
    d.append(_copia('parametros/actualizacion-bases.json', '2026-meses-nominales', 'principio-esp-q3-1',
                    'Las bases de los 24 meses inmediatamente anteriores al mes previo al hecho causante se computan en su valor nominal; las anteriores se actualizan con un índice de precios (el IPC general, según las notas del dato original).',
                    'La mención del IPC consta en las notas del dato original, no en la cita.'))
    d.append(_copia('parametros/tipo-cc-empresa.json', '2026', 'principio-esp-q4-1', 'El tipo es el de contingencias comunes en conjunto; la norma no separa qué parte corresponde a las pensiones.', 'Etiqueta: la cita no desglosa por contingencias.'))
    add(pg, 'principio-esp-q4-2', 'La OCDE señala que en España es difícil separar la cotización por pensiones del resto del seguro social, como invalidez, enfermedad o desempleo.',
        'in Belgium, Ireland, Norway, Spain and the United Kingdom, it is difficult to separate the pension contributions from the other parts of social insurance such as disability benefits, sickness, unemployment, etc.', 'capítulo 8, indicador «Pension contributions»')
    d.append(_copia('parametros/mei-reglas.json', 'aplicable-contingencia-jubilacion', 'principio-esp-q4-3', 'El mecanismo de equidad intergeneracional es una cotización finalista aplicable cuando se cotice por la contingencia de jubilación.', ''))
    d.append(_copia('parametros/revalorizacion-regla.json', '2024-meses-medicion', 'principio-esp-q5-1', 'Las pensiones se revalorizan al comienzo de cada año con el valor medio de las tasas de variación interanual del IPC de los doce meses previos a diciembre del año anterior.', ''))
    escribe('principios-diseno', 'principios-diseno',
            'Cinco preguntas de diseño aplicadas a Suecia, Estados Unidos y España: cotizaciones de la carrera, esperanza de vida, revalorización de las bases, cotización por contingencias y revalorización de las pensiones en curso',
            'Respuestas descriptivas con cita de la fuente oficial de cada sistema. Las de España se copian de data/parametros y data/normativa (legislación vigente, incluida la reforma de 2023); las de Suecia y Estados Unidos, de Orange rapport 2025, la ficha de Suecia del Ageing Report 2024, '
            '«Pensions at a Glance 2025» y el resumen del CRS del informe de 2026 de la Seguridad Social estadounidense. Las cinco preguntas son de esta web: no se atribuyen a ninguna publicación (ver docs/DECISIONES_ACTUARIALES.md). Lo que la fuente no dice no se incluye.',
            data=d)


if __name__ == '__main__':
    quien = sys.argv[1:] or ['glosario', 'perimetro', 'fichas', 'principios', 'mfa', 'fondos']
    for q in quien:
        globals()[q]()
