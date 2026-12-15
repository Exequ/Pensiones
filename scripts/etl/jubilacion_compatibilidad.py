"""Fase RS3: reglas numéricas de la jubilación activa (art. 214 TRLGSS) y de la jubilación flexible (RD 416/2026).

Lee los textos de data-raw/boe-rs3/ (origen, fecha y SHA-256 en data-raw/boe-rs3/LEEME-rs3.txt) y escribe en
data/parametros/:

  jubilacion-compatibilidad-reglas   escala de la jubilación activa (art. 214.2 y 214.3), incremento por permanencia,
                                     vigencia de la redacción vigente y reglas de la jubilación flexible (arts. 3 y 4 del
                                     RD 416/2026, en vigor desde el 28-08-2026)

Cada dato lleva cita literal, que el propio script comprueba contra el texto descargado (dentro del artículo
correspondiente: si no aparece, falla). Los valores que la norma escribe con letras («tres años», «un año») o en años
se pasan a meses en `value`; la conversión se explica en `notes`. Ejecutar con `python3 -I`."""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO, BOE, fusionar

RAW = f'{REPO}/data-raw/boe-rs3'
FETCHED = '2026-12-15'

ART214 = ('trlgss-2015-a214-vigente.txt', 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
          'Real Decreto Legislativo 8/2015, de 30 de octubre, texto refundido de la Ley General de la Seguridad Social, art. 214 (texto consolidado; última versión publicada el 24/12/2024, en vigor desde el 01/04/2025)')
RD416 = ('rd-416-2026.txt', 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-11474',
         'Real Decreto 416/2026, de 27 de mayo, por el que se regula el régimen jurídico de la jubilación flexible y otros aspectos comunes a las modalidades de compatibilidad de la pensión contributiva de jubilación con el trabajo, y se modifica el régimen de la jubilación demorada (BOE núm. 130, 28-05-2026)')

_texto = {}


def lineas(nombre):
    if nombre not in _texto:
        with open(f'{RAW}/{nombre}', encoding='utf-8') as f:
            _texto[nombre] = f.read().split('\n')
    return _texto[nombre]


def norm(s):
    return re.sub(r'\s+', ' ', s)


def bloque(doc, inicio, fin=None):
    """Líneas desde la primera que empieza por `inicio` hasta la anterior a la primera posterior que empieza por `fin`."""
    L = lineas(doc[0])
    i = next((k for k in range(len(L)) if L[k].startswith(inicio)), None)
    if i is None:
        raise SystemExit(f'BLOQUE NO ENCONTRADO en {doc[0]}: {inicio[:60]}')
    j = len(L)
    if fin:
        j = next((k for k in range(i + 1, len(L)) if L[k].startswith(fin)), None)
        if j is None:
            raise SystemExit(f'FIN DE BLOQUE NO ENCONTRADO en {doc[0]}: {fin[:60]}')
    return L[i:j]


def mk(id_, periodo, valor, unidad, doc, blk, cita, loc, notas=None):
    """Dato con cita literal verificada dentro del bloque `blk`."""
    texto = norm(' '.join(blk))
    if norm(cita) not in texto:
        raise SystemExit(f'CITA NO ENCONTRADA ({id_}) en {doc[0]}: {cita[:100]}')
    d = {'id': id_, 'value': valor, 'unit': unidad, 'period': str(periodo),
         'source': {'title': doc[2], 'publisher': BOE, 'url': doc[1]}, 'fetchedAt': FETCHED, 'confidence': 'alta'}
    if notas:
        d['notes'] = notas
    d['quote'] = cita
    d['location'] = loc
    return d


# El texto de la última versión del art. 214 va seguido de la «Redacción anterior» (que el BOE anota): se corta ahí,
# salvo para la fecha de entrada en vigor, que consta en la nota que precede a esa redacción.
a214_completo = bloque(ART214, 'Artículo 214. ')
corte = next(k for k, l in enumerate(a214_completo) if l.startswith('Téngase en cuenta'))
a214 = a214_completo[:corte]
a214_nota = a214_completo[corte:corte + 1]
L214 = 'art. 214 TRLGSS'
PERIODO_A = 2025   # la redacción vigente rige desde el 01/04/2025
PERIODO_F = 2026   # el RD 416/2026 rige desde el 28/08/2026

datos = [
    mk('activa-demora-minima-meses', PERIODO_A, 12, 'meses desde la edad ordinaria hasta el hecho causante para acceder a la jubilación activa', ART214, a214,
       'haya transcurrido al menos un año, la percepción de la pensión de jubilación, en su modalidad contributiva, será compatible', L214 + '.1',
       'Conversión: un año = 12 meses. Si el periodo mínimo de cotización se reúne después de la edad ordinaria, el año se cuenta desde esa fecha (art. 214.1, párrafo 2.º).'),
    mk('activa-pct-demora-1-anio', PERIODO_A, 45, '% de la pensión compatible con el trabajo con un año de demora', ART214, a214,
       'Si se demora un año el acceso a la pensión de jubilación de acuerdo con lo establecido en el apartado 1.a), el porcentaje será del 45 por ciento de la pensión.',
       L214 + '.2.a)', 'Años completos, sin que se equiparen a ellos las fracciones (art. 214.2, último párrafo).'),
    mk('activa-pct-demora-2-anios', PERIODO_A, 55, '% de la pensión compatible con el trabajo con dos años de demora', ART214, a214,
       'Si se demora dos años el acceso a la pensión de jubilación, el porcentaje a percibir será del 55 por ciento de la pensión.', L214 + '.2.b)'),
    mk('activa-pct-demora-3-anios', PERIODO_A, 65, '% de la pensión compatible con el trabajo con tres años de demora', ART214, a214,
       'Si se demora tres años el acceso a la pensión de jubilación, el porcentaje será del 65 por ciento de la pensión.', L214 + '.2.c)'),
    mk('activa-pct-demora-4-anios', PERIODO_A, 80, '% de la pensión compatible con el trabajo con cuatro años de demora', ART214, a214,
       'Si se demora cuatro años el acceso a la pensión de jubilación, el porcentaje será del 80 por ciento de la pensión.', L214 + '.2.d)'),
    mk('activa-pct-demora-5-anios-o-mas', PERIODO_A, 100, '% de la pensión compatible con el trabajo con cinco o más años de demora', ART214, a214,
       'Si se demora cinco años o más el acceso a la pensión de jubilación, el porcentaje será del 100 por ciento de la pensión.', L214 + '.2.e)'),
    mk('activa-incremento-puntos', PERIODO_A, 5, 'puntos porcentuales de incremento por cada periodo ininterrumpido en jubilación activa', ART214, a214,
       'se incrementará 5 puntos porcentuales por cada 12 meses ininterrumpidos que permanezca en la situación de jubilación activa, con el máximo del 100 por ciento de la pensión',
       L214 + '.2', 'El incremento comienza a percibirse el día primero del mes siguiente a aquel en que se haya cumplido el periodo.'),
    mk('activa-incremento-periodo-meses', PERIODO_A, 12, 'meses ininterrumpidos en jubilación activa que dan cada incremento', ART214, a214,
       'por cada 12 meses ininterrumpidos que permanezca en la situación de jubilación activa', L214 + '.2'),
    mk('activa-maximo-pct', PERIODO_A, 100, '% máximo de la pensión compatible con el trabajo', ART214, a214,
       'con el máximo del 100 por ciento de la pensión', L214 + '.2'),
    mk('activa-autonomo-pct', PERIODO_A, 75, '% de la pensión compatible con el trabajo por cuenta propia con un trabajador por cuenta ajena indefinido', ART214, a214,
       'la cuantía de la pensión compatible con el trabajo alcanzará el 75 por ciento, cuando la demora en el acceso a la pensión de jubilación haya sido entre uno y tres años',
       L214 + '.3', 'Desde el cuarto año se aplica la escala del apartado 2. En ambos casos rige el incremento de 5 puntos por cada 12 meses.'),
    mk('activa-autonomo-demora-minima-anios', PERIODO_A, 1, 'años de demora mínimos del tramo del 75 % (cuenta propia con trabajador contratado)', ART214, a214,
       'cuando la demora en el acceso a la pensión de jubilación haya sido entre uno y tres años', L214 + '.3'),
    mk('activa-autonomo-demora-maxima-anios', PERIODO_A, 3, 'años de demora máximos del tramo del 75 % (cuenta propia con trabajador contratado)', ART214, a214,
       'cuando la demora en el acceso a la pensión de jubilación haya sido entre uno y tres años', L214 + '.3', 'Años completos: con cuatro o más años de demora rige la escala general.'),
    mk('activa-autonomo-antiguedad-trabajador-meses', PERIODO_A, 18, 'meses de antigüedad mínima del trabajador por cuenta ajena indefinido contratado por el autónomo', ART214, a214,
       'al menos, a un trabajador por cuenta ajena con carácter indefinido con una antigüedad mínima de 18 meses', L214 + '.3',
       'Alternativa de la norma: contratar con carácter indefinido a un nuevo trabajador que no haya tenido vínculo laboral con el autónomo en los dos años anteriores al inicio de la jubilación activa.'),
    mk('activa-vigencia-desde', PERIODO_A, 20250401, 'fecha AAAAMMDD desde la que rige la redacción del art. 214 TRLGSS que se transcribe', ART214, a214_nota,
       'entra en vigor el 1 de abril de 2025, según determina su disposición final 3.', L214 + ' (redacción del art. 1.3 del RDL 11/2024)',
       'Antes de esa fecha regía otra redacción (pensión compatible del 50 % del importe, con límite máximo), que no se ha transcrito.'),
]

# --- Jubilación flexible: RD 416/2026 --------------------------------------------------------------------------
a3 = bloque(RD416, 'Artículo 3. ', 'Artículo 5. ')   # arts. 3 y 4
art3 = bloque(RD416, 'Artículo 3. ', 'Artículo 4. ')
art4 = bloque(RD416, 'Artículo 4. ', 'Artículo 5. ')
dfcuarta = bloque(RD416, 'Disposición final cuarta. ', 'Dado el ')
dtunica = bloque(RD416, 'Disposición transitoria única. ', 'Disposición derogatoria única. ')
L3, L4 = 'art. 3 del RD 416/2026', 'art. 4 del RD 416/2026'
datos += [
    mk('flexible-jornada-minima-pct', PERIODO_F, 33, '% mínimo de la jornada de la persona pensionista respecto de la de una persona trabajadora a tiempo completo comparable', RD416, art3,
       'La jornada de trabajo realizada por la persona pensionista deberá estar comprendida entre un 33 y un 80 por ciento, en relación con la de una persona trabajadora a tiempo completo comparable',
       L3 + '.1', 'Con la jornada fuera de ese margen no hay jubilación flexible por cuenta ajena.'),
    mk('flexible-jornada-maxima-pct', PERIODO_F, 80, '% máximo de la jornada de la persona pensionista respecto de la de una persona trabajadora a tiempo completo comparable', RD416, art3,
       'La jornada de trabajo realizada por la persona pensionista deberá estar comprendida entre un 33 y un 80 por ciento, en relación con la de una persona trabajadora a tiempo completo comparable',
       L3 + '.1'),
    mk('flexible-autonomo-sin-alta-meses', PERIODO_F, 36, 'meses inmediatamente anteriores al hecho causante sin alta como persona trabajadora por cuenta propia (actividad por cuenta propia)', RD416, art3,
       'en los tres años inmediatamente anteriores a la fecha del hecho causante de la pensión de jubilación, la persona pensionista no hubiera estado en alta en un régimen de la Seguridad Social como persona trabajadora por cuenta propia',
       L3 + '.2', 'Conversión: tres años = 36 meses.'),
    mk('flexible-incremento-desde-meses', PERIODO_F, 6, 'meses desde el hecho causante a partir de los cuales el inicio de la actividad por cuenta ajena da derecho al incremento de la pensión', RD416, art4,
       'se inicie, por primera vez, transcurridos al menos seis meses desde la fecha en que se hubiera causado la pensión de jubilación', L4 + '.2',
       'Conversión: seis meses = 6. Rige para la actividad por cuenta ajena a tiempo parcial.'),
    mk('flexible-incremento-alto-pct', PERIODO_F, 25, '% adicional sobre la pensión que se percibía antes de la jubilación flexible (jornada del 55 al 80 %)', RD416, art4,
       'el importe de la pensión compatible con el trabajo se incrementará en un 25 por ciento adicional, calculado sobre el importe de la pensión que se viniera percibiendo antes de acceder a la jubilación flexible',
       L4 + '.2.a)'),
    mk('flexible-incremento-alto-jornada-minima-pct', PERIODO_F, 55, '% de jornada a partir del cual (incluido) el incremento es el alto', RD416, art4,
       'Cuando la jornada de trabajo a tiempo parcial sea igual o superior al 55 por ciento e igual o inferior al 80 por ciento', L4 + '.2.a)'),
    mk('flexible-incremento-bajo-pct', PERIODO_F, 15, '% adicional sobre la pensión que se percibía antes de la jubilación flexible (jornada del 33 % al 55 %, sin incluir este)', RD416, art4,
       'el importe de la pensión compatible con el trabajo se incrementará en un 15 por ciento adicional, calculado sobre el importe de la pensión que se viniera percibiendo antes de acceder a la jubilación flexible',
       L4 + '.2.b)', 'Jornada igual o superior al 33 % e inferior al 55 %.'),
    mk('flexible-autonomo-pct', PERIODO_F, 25, '% de la pensión que se percibe al compatibilizarla con una actividad por cuenta propia', RD416, art4,
       'el importe de la pensión a percibir se corresponderá con un porcentaje del 25 por ciento', L4 + '.3'),
    mk('flexible-vigencia-desde', PERIODO_F, 20260828, 'fecha AAAAMMDD desde la que rige el RD 416/2026 (a los tres meses de su publicación en el BOE del 28-05-2026)', RD416, dfcuarta,
       'El presente real decreto entrará en vigor a los tres meses de su publicación en el «Boletín Oficial del Estado».', 'disposición final 4.ª del RD 416/2026',
       'Publicado en el BOE núm. 130 de 28-05-2026; tres meses después, el 28-08-2026 (coincide con la fecha de derogación del RD 1132/2002 que anota el BOE). La disposición transitoria única mantiene la normativa anterior para las pensiones de jubilación flexible iniciadas antes: «Las pensiones de jubilación flexible iniciadas con anterioridad a la entrada en vigor de este real decreto se seguirán rigiendo por la normativa que les fuera aplicable antes de dicha entrada en vigor.»'),
]
# Comprobaciones de coherencia del texto (si la norma cambia, el script falla en lugar de escribir datos distintos).
assert any('Las pensiones de jubilación flexible iniciadas con anterioridad a la entrada en vigor de este real decreto' in l for l in dtunica)
fusionar('parametros', 'jubilacion-compatibilidad-reglas', datos,
         'Compatibilidad de la pensión de jubilación con el trabajo: jubilación activa (art. 214 TRLGSS) y jubilación flexible (RD 416/2026)',
         'Escala de la jubilación activa por años de demora, incremento por permanencia, tramo del trabajo por cuenta propia con trabajador contratado; márgenes de jornada, incrementos y porcentaje de la jubilación flexible; fechas desde las que rigen ambas redacciones. Periodo = año desde el que rige cada regla.')
print('hecho')
