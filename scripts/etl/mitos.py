"""B de la Fase 1C: catálogo de afirmaciones circulantes sobre las pensiones (sin veredictos).

Escribe data/mitos/afirmaciones-circulantes.json. Cada afirmación remite a datos de /data (el validador comprueba que existan),
lista las definiciones alternativas que condicionan el resultado y dice cuáles son los límites de los datos.
Ejecutar con `python3 -I scripts/etl/mitos.py [salida.json]` (sin argumento, escribe el fichero versionado).
"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from comun import REPO

OUT = f'{REPO}/data/mitos'


def M(id_, enunciado, datos, definiciones, no_concluir, pregunta, faltan=None):
    m = {'id': id_, 'enunciado': enunciado, 'datos': datos,
         'definiciones': [({'nombre': n, 'literal': l, **({'datos': d} if d else {})} if l is not None else {'nombre': n, 'definicionId': d})
                          for n, l, d in definiciones],
         'noSePuedeConcluir': no_concluir}
    if faltan:
        m['faltan'] = faltan
    m['revisionActuarial'] = 'pendiente'
    m['preguntaActuarial'] = pregunta
    return m


MITOS = [
    M('hucha-vaciada', '«La hucha de las pensiones se ha vaciado.»',
      ['sistema/fondo-reserva-series.json#valor-fin-ano', 'sistema/fondo-reserva-series.json#disposiciones-anuales', 'sistema/fondo-reserva-anual.json', 'parametros/fondo-reserva-desembolso-maximo.json', 'parametros/mei-destino.json#destino-fondo-reserva'],
      [('Valor del Fondo de Reserva a 31 de diciembre', 'Valor acumulado que publican los informes a las Cortes (a precio de adquisición, no a precio de mercado), con las dotaciones, rendimientos y disposiciones de cada año.', ['sistema/fondo-reserva-series.json#valor-fin-ano']),
       ('Importe retirado del Fondo cada año', 'Importes que se han retirado del Fondo para pagar prestaciones, por año.', ['sistema/fondo-reserva-series.json#disposiciones-anuales']),
       ('Disposición del Fondo y límite anual del desembolso', None, 'fondo-de-reserva-limite-de-desembolso'),
       ('Reservas de la Seguridad Social en sentido amplio', 'La afirmación puede referirse al Fondo de Reserva o a otros activos de la Seguridad Social; la tarjeta mide el Fondo de Reserva.', None)],
      ['El Fondo se compara con su máximo y con el gasto mensual en pensiones, no con los pagos futuros previstos.', 'El valor es a precio de adquisición; a precio de mercado puede ser distinto.', 'Las series publicadas dan las disposiciones de cada año, no un desglose completo de los demás movimientos (dotaciones y rendimientos).'],
      'Comprobar el criterio de valoración (precio de adquisición) y la secuencia dotaciones, rendimientos y disposiciones del Fondo de Reserva; decidir con qué referencia (valor máximo, saldo actual, años de gasto cubiertos) se formula «vaciado» y calcular los meses de gasto en pensiones que cubre el valor de cada año.'),
    M('pensiones-con-impuestos', '«Las pensiones se pagan con los impuestos.»',
      ['sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes', 'sistema/presupuesto-ss-ejecucion.json', 'sistema/gastos-impropios.json#transferencia-prevista-pge-2021', 'parametros/prestamos-estado-seguridad-social.json#2021-importe-maximo'],
      [('Transferencias corrientes del Estado', 'Transferencias del Estado y organismos autónomos a la Seguridad Social que recoge la ejecución presupuestaria, clasificadas por origen.', ['sistema/deficit-presupuestario-seguridad-social.json#transferencias-estado-corrientes']),
       ('Financiación por cotizaciones', 'Cotizaciones sociales como capítulo de ingresos de la ejecución del presupuesto del Sistema de la Seguridad Social.', ['sistema/presupuesto-ss-ejecucion.json']),
       ('Gastos «impropios»', 'Expresión de una fuente institucional para prestaciones no contributivas, reducciones de cuotas y otras partidas que el Pacto de Toledo propone financiar con impuestos; su cuantía depende de qué partidas se incluyan.', ['sistema/gastos-impropios.json#transferencia-prevista-pge-2021']),
       ('Préstamos del Estado', 'Operaciones financieras (no son transferencias corrientes) autorizadas a la Seguridad Social.', ['parametros/prestamos-estado-seguridad-social.json#2021-importe-maximo'])],
      ['La ejecución del presupuesto clasifica las transferencias del Estado por origen, no por finalidad: no separa la parte que paga pensiones contributivas de la que paga otras prestaciones.'],
      'Comprobar la separación de fuentes de financiación (contributivas frente a no contributivas) y el desglose de las transferencias por finalidad; decidir cómo se atribuyen los complementos a mínimos y las reducciones de cuotas al calcular la proporción financiada con cotizaciones.',
      ['Desglose de las transferencias del Estado por finalidad.']),
    M('menos-cotizantes-por-pensionista', '«Hay cada vez menos cotizantes por pensionista.»',
      ['sistema/relacion-afiliados-pensiones.json#afiliados-diciembre-por-pensionista', 'sistema/relacion-afiliados-pensiones.json#afiliados-media-anual-por-pension', 'sistema/relacion-afiliados-pensiones-alternativa-1.json#afiliados-por-pension-alternativa-1', 'demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-84', 'demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-59'],
      [('Afiliados por pensionista', 'Afiliados (relaciones laborales en alta, con pluriempleo) entre pensionistas (personas), con afiliados medios de diciembre o media anual.', ['sistema/relacion-afiliados-pensiones.json#afiliados-diciembre-por-pensionista']),
       ('Afiliados por pensión', 'Los mismos afiliados entre pensiones (una persona puede cobrar varias).', ['sistema/relacion-afiliados-pensiones.json#afiliados-media-anual-por-pension']),
       ('Alternativa 1', 'Afiliados a último día de diciembre entre pensiones en vigor a 1 de enero siguiente, sin desfase temporal.', ['sistema/relacion-afiliados-pensiones-alternativa-1.json#afiliados-por-pension-alternativa-1']),
       ('Ratio de apoyo del Ageing Report 2024', 'Cotizantes por cada 100 pensionistas públicos, proyección de la Comisión Europea.', ['demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-84']),
       ('Tasa de dependencia de mayores', 'Población de 65 o más años entre población de 20 a 64 años (proyección).', ['demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-59'])],
      ['El signo de la tendencia observada cambia con el periodo elegido, y las cinco medidas no están definidas igual.', 'Las tres series observadas cuentan afiliados y pensiones, con doble cómputo (pluriempleo, varias pensiones por persona).'],
      'Comprobar qué es un «cotizante» frente a un afiliado (pluriempleo, regímenes especiales, situaciones sin cotización) y un «pensionista» frente a una pensión; elegir la definición coherente con el uso en el modelo y valorar el efecto del doble cómputo sobre el nivel y la tendencia.',
      ['Relación cotizantes/pensionistas sin doble cómputo.']),
    M('jubilados-cobran-mas-de-lo-cotizado', '«Los jubilados de ahora cobran más de lo que cotizaron.»',
      ['proyecciones/m7-resumen.json', 'sistema/fdea-devesa-2025.json#fdea-contributivo-altas-2023', 'sistema/fdea-devesa-2025.json#fdea-altas-2023', 'sistema/pensiones-vigor-pension-media.json#jubilacion-ambos', 'demografia/esperanza-vida-anual.json#esperanza-vida-65-hombres', 'demografia/esperanza-vida-anual.json#esperanza-vida-65-mujeres', 'parametros/tipo-cc-empresa.json', 'parametros/escala-porcentajes-jubilacion.json', 'internacional/ocde-espana.json'],
      [('Equilibrio actuarial individual', 'Valor actual de las cotizaciones por contingencias comunes frente al valor actual de las pensiones esperadas, con un tipo de descuento y una tabla de mortalidad.', None),
       ('Cotizaciones pagadas por el trabajador', 'Solo la parte del trabajador, o también la de la empresa (en el tipo de cotización de contingencias comunes).', ['parametros/tipo-cc-empresa.json']),
       ('Riqueza de pensiones de la OCDE', 'Valor actual de las prestaciones esperadas expresado en múltiplos del salario anual (medidas GPW y NPW) para una carrera completa teórica.', ['internacional/ocde-espana.json'])],
      ['El cociente de la web es el de personas tipo con carrera completa y regular (base mínima, media o máxima de cada año); el de los jubilados reales, con carreras más cortas o irregulares, es el que calculan Devesa et al. (2025) con las altas de 2023.', 'La cifra cambia con el tipo de descuento, con la parte del tipo de cotización que se impute a la jubilación y con las prestaciones que se cuenten (viudedad, complemento a mínimos).'],
      'Definir el cociente valor actual de prestaciones / valor actual de cotizaciones por cohorte (tipo de descuento, mortalidad de data/demografia, cotización de trabajador y de empresa) y decidir qué datos de historiales de cotización harían falta; comparar con la riqueza de pensiones de la OCDE.',
      ['Historiales de cotización por cohorte (Muestra Continua de Vidas Laborales).']),
    M('sistema-en-deficit', '«El sistema de pensiones está en déficit.»',
      ['sistema/deficit-presupuestario-seguridad-social.json#saldo-presupuestario-no-financiero', 'sistema/deficit-presupuestario-seguridad-social.json#saldo-presupuestario-total', 'sistema/deficit-sec-fondos-seguridad-social.json#b9-mio-eur', 'sistema/deficit-sec-fondos-seguridad-social.json#b9-pc-gdp', 'sistema/deficit-definiciones.json', 'sistema/gastos-impropios.json#deficit-estimado-2023'],
      [('Saldo presupuestario no financiero', 'Derechos reconocidos netos menos obligaciones reconocidas por operaciones no financieras del Sistema de la Seguridad Social (incluye las transferencias del Estado).', ['sistema/deficit-definiciones.json#saldo-presupuestario-no-financiero']),
       ('Saldo presupuestario total', 'El anterior más las operaciones financieras (activos y pasivos financieros, como préstamos).', ['sistema/deficit-definiciones.json#saldo-presupuestario-total']),
       ('Capacidad o necesidad de financiación SEC 2010', 'Saldo B.9 del subsector Fondos de la Seguridad Social según la contabilidad nacional (Eurostat), con criterio de devengo.', ['sistema/deficit-definiciones.json#necesidad-financiacion-sec-s1314']),
       ('Saldo del sistema contributivo sin transferencias', 'Cotizaciones menos prestaciones contributivas sin transferencias del Estado (definición que usan algunos informes).', None)],
      ['La cuantía cambia con la definición: el saldo total suma las operaciones financieras, como los préstamos del Estado.'],
      'Comprobar las definiciones de déficit (presupuestario no financiero, total, SEC 2010 y saldo contributivo ajustado de la AIReF) y su reconciliación (criterio de caja o devengo, sectorización, tratamiento de transferencias y préstamos); decidir cuál se usa en cada magnitud del modelo.',
      ['Saldo contributivo ajustado (AIReF) y capacidad de financiación según la IGAE.']),
    M('edad-real-de-jubilacion-65', '«La edad de jubilación real es 65.»',
      ['parametros/edad-ordinaria-jubilacion.json#2025', 'parametros/carrera-jubilacion-65.json#2025', 'sistema/edad-media-altas-jubilacion.json#edad-media-altas-jubilacion', 'internacional/ocde-espana.json#crplf22-hombres-z-z-y-2024', 'internacional/ocde-espana.json#elmea-hombres-z-z-y', 'internacional/contraste-espana.json#meses-carrera-completa-desde-22-hasta-65'],
      [('Edad ordinaria legal', 'Edad a partir de la cual se accede a la pensión de jubilación sin reducción cuando no se alcanza el periodo cotizado de la jubilación a los 65 años.', ['parametros/edad-ordinaria-jubilacion.json#2025']),
       ('Jubilación a los 65 con carrera larga', 'Periodo cotizado, en meses, que permite jubilarse a los 65 años sin reducción en cada año.', ['parametros/carrera-jubilacion-65.json#2025']),
       ('Edad media de las altas de jubilación', 'Edad media de las altas iniciales de pensión de jubilación del año, según la estadística de altas de la Seguridad Social.', ['sistema/edad-media-altas-jubilacion.json#edad-media-altas-jubilacion']),
       ('Edad efectiva de salida del mercado laboral (OCDE)', 'Medida ELMEA de la OCDE. El método de estimación es el de la OCDE y no consta en las fuentes consultadas.', ['internacional/ocde-espana.json#elmea-hombres-z-z-y']),
       ('Edad de jubilación actual de la OCDE', 'Edad a la que puede jubilarse sin penalización quien entró en el mercado laboral a los 22 años con carrera ininterrumpida (CRPLF22).', ['internacional/ocde-espana.json#crplf22-hombres-z-z-y-2024'])],
      ['Cada medida responde a una pregunta distinta: la edad legal es una norma; la de las altas, el promedio de quienes se jubilan; la de la OCDE, una estimación de la salida del mercado laboral.', 'La edad media de las altas es un promedio: no separa las jubilaciones anticipadas, ordinarias y demoradas.'],
      'Comprobar qué mide cada edad (legal, de alta, efectiva de salida del mercado laboral, de la OCDE para carrera completa), con la dependencia de la carrera cotizada y las modalidades anticipadas, y decidir cuál debe alimentar la edad de jubilación del modelo.'),
    M('pensiones-publicas-insostenibles', '«Las pensiones públicas son insostenibles.»',
      ['demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-64', 'demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-74', 'internacional/ocde-espana.json#ppep-no-aplica-z-z-pt-b1gq', 'demografia/proyecciones-hipotesis.json#tasa-dependencia-proyectada', 'parametros/mei-tipo-total.json', 'internacional/eurostat-espana.json#gasto-old-srv-no-aplica-no-aplica-pc-gdp'],
      [('Gasto bruto en pensiones públicas proyectado (Ageing Report 2024)', None, 'gasto-pensiones-ageing-report'),
       ('Gasto público en pensiones proyectado (OCDE)', None, 'gasto-pensiones-ocde-proyectado'),
       ('Balance del sistema de pensiones', 'Cotizaciones menos gasto bruto de pensiones, en % del PIB, según el Ageing Report 2024.', ['demografia/ageing-report-2024-espana.json#ageing-report-2024-ii-1-74']),
       ('Sostenibilidad', 'No hay una definición única: puede referirse al gasto sobre PIB, al saldo financiero, a la adecuación de las prestaciones o a la capacidad de financiación con las reglas vigentes.', None)],
      ['«Sostenible» no tiene una definición única: la tarjeta da el gasto proyectado sobre el PIB, el balance proyectado y el criterio legal que activa el aumento del Mecanismo de Equidad Intergeneracional.', 'Las proyecciones no son predicciones: son escenarios con hipótesis explícitas.'],
      'Comprobar los criterios de sostenibilidad aplicables (gasto/PIB, saldo, ratio de dependencia, mecanismos automáticos como el MEI), la sensibilidad a las hipótesis de fecundidad, mortalidad y migración (INE, EUROPOP2025, Ageing Report) y las reglas vigentes de revalorización y base máxima.'),
    M('mayores-en-pobreza', '«Las personas mayores son el grupo de edad más perjudicado.»',
      ['internacional/eurostat-renta-mediana-mayores.json#renta-mediana-ge65-es', 'internacional/eurostat-pobreza-sensibilidad.json#riesgo-pobreza-60-ge65-es', 'demografia/ine-ecv-pobreza-escalas.json', 'demografia/ine-ecv-pobreza-grupos-edad.json#riesgo-pobreza-ge65-sin-alquiler', 'demografia/ine-ecv-vivienda-propia-sin-padres.json#vivienda-propia-sin-padres-ge65', 'sistema/pension-y-salario-medios.json#pension-media-en-vigor', 'sistema/pension-y-salario-medios.json#salario-medio', 'demografia/ine-ecv-vivienda-propia-edad.json#vivienda-propia-ge65', 'internacional/eurostat-pobreza-tramos-mayores.json#riesgo-pobreza-ge75-es', 'internacional/eurostat-espana.json#pobreza-o-exclusion-total-y-ge65-pc', 'internacional/ocde-espana.json#oaip-total-y-ge66-z-pt-pop-sex-age', 'parametros/pension-minima-jubilacion.json', 'parametros/pnc-importe-anual.json'],
      [('Renta mediana de las personas mayores', 'Renta del hogar después de impuestos, ajustada al número de personas que viven en él, que deja a la mitad de las personas mayores por encima y a la otra mitad por debajo. Se compara con la de todas las edades.', ['internacional/eurostat-renta-mediana-mayores.json#renta-mediana-ge65-es', 'internacional/eurostat-renta-mediana-mayores.json#renta-mediana-total-es']),
       ('Pensión media y salario medio en términos reales', 'Pensión media en vigor (Banco de España, media de los doce meses) y coste salarial total por trabajador (INE, media de los cuatro trimestres), divididos por el IPC medio del año y con base 100 en 2000.', ['sistema/pension-y-salario-medios.json#pension-media-en-vigor', 'sistema/pension-y-salario-medios.json#salario-medio', 'sistema/pension-y-salario-medios.json#ipc-medio']),
       ('Personas que residen en vivienda propia sin convivir con sus padres', 'Personas cuyo hogar es propietario de la vivienda, con hipoteca o sin ella, y en el que no viven ni su padre ni su madre, entre todas las personas de esa edad. La edad es la del 31 de diciembre anterior a la encuesta.', ['demografia/ine-ecv-vivienda-propia-edad.json#vivienda-propia-ge65']),
       ('Riesgo de pobreza o exclusión social (AROPE) de los mayores de 65', 'Personas de 65 o más años con baja renta, carencia material y social severa o baja intensidad de trabajo en el hogar, según Eurostat. La baja renta se mide con un umbral del 60 % de la mediana y la escala OCDE modificada.', ['internacional/eurostat-espana.json#pobreza-o-exclusion-total-y-ge65-pc', 'internacional/medidas-pobreza-mayores.json#eurostat-situaciones']),
       ('Pobreza de renta de los mayores (OCDE)', 'Personas de 66 o más años con una renta por debajo del 50 % de la mediana, ajustada con la raíz cuadrada del tamaño del hogar.', ['internacional/ocde-espana.json#oaip-total-y-ge66-z-pt-pop-sex-age', 'internacional/medidas-pobreza-mayores.json#ocde-umbral']),
       ('Pensión mínima o no contributiva frente a un umbral', 'Cuantía mínima de la pensión o de la PNC frente a un umbral de pobreza (la regla de las mínimas usa el umbral de pobreza de un hogar de dos adultos).', ['parametros/pension-minima-jubilacion.json'])],
      ['«Más perjudicado» depende de lo que se compare: la tarjeta usa la renta del hogar y la vivienda y añade, como dato secundario, el crecimiento de la pensión media y del salario medio.',
       'La pensión media y el salario medio son promedios de colectivos que cambian cada año: su crecimiento no es el de una persona concreta ni compara lo que cobra un pensionista con lo que cobra un trabajador.',
       'El salario medio es por trabajador, no por hora: cambia también con el peso del tiempo parcial. No incluye el empleo doméstico ni el sector agrario.',
       'La vivienda propia se atribuye a todas las personas del hogar, sean o no dueñas. Los pesos de la encuesta de 2005 son los de la base 2004 y los de 2025, los de la base 2013: una diferencia pequeña entre los dos años puede deberse a la muestra o a ese cambio.',
       'Las cifras de vivienda son de dos años de la encuesta, no una serie: no dicen qué pasó entre uno y otro.',
       'Las tasas de pobreza salen de una encuesta y cambian con el indicador (renta relativa o AROPE), el umbral, la edad de referencia (65 o 66) y lo que se compute como renta.', 'Los indicadores miden a las personas mayores, cobren o no una pensión, no solo a los pensionistas.'],
      'Comprobar la comparación entre la pensión media en vigor y el coste salarial medio por trabajador en términos reales desde 2000 (efecto del relevo de pensiones, del tiempo parcial y del deflactor), el denominador de la vivienda propia por edad (todas las personas, también las que viven con sus padres) y la sensibilidad de las tasas de pobreza al umbral, a la escala de equivalencia y al alquiler imputado.'),
    M('pensiones-sustituyen-casi-todo-el-salario', '«En España la pensión sustituye casi todo el último salario.»',
      ['internacional/ocde-espana.json#gprr100-hombres-z-m-pt-earn-g-pre-ret-inc-2024', 'internacional/ocde-espana.json#nprr100-hombres-z-m-pt-earn-n-pre-ret-inc-2024', 'internacional/ocde-espana.json#gprr200-hombres-z-m-pt-earn-g-pre-ret-inc-2024', 'internacional/contraste-espana.json#pension-altas-sobre-salario-eaes', 'internacional/contraste-espana.json#pension-vigor-sobre-salario-eaes', 'internacional/ocde-pag.json'],
      [('Tasa de reposición bruta teórica (OCDE)', 'Pensión bruta de una persona con carrera completa desde los 22 años como porcentaje de sus ingresos brutos antes de jubilarse a ese mismo nivel de renta (GPRR), con parámetros de 2024.', ['internacional/ocde-espana.json#gprr100-hombres-z-m-pt-earn-g-pre-ret-inc-2024']),
       ('Tasa de reposición neta teórica (OCDE)', 'Pensión neta de impuestos y cotizaciones como porcentaje del ingreso neto previo (NPRR).', ['internacional/ocde-espana.json#nprr100-hombres-z-m-pt-earn-n-pre-ret-inc-2024']),
       ('Cociente empírico pensión media / salario medio', 'Pensión media de las altas de jubilación o de las pensiones en vigor (14 pagas) entre un salario medio anual: compara colectivos, no una carrera.', ['internacional/contraste-espana.json#pension-altas-sobre-salario-eaes', 'internacional/contraste-espana.json#pension-vigor-sobre-salario-eaes'])],
      ['La tasa de la OCDE es teórica: una carrera completa, un nivel de salario dado y los parámetros de un año.', 'El cociente empírico compara medias de colectivos: las carreras reales son más cortas, hay mínimos y topes, y el salario medio no es el de quien se jubila.'],
      'Comprobar la comparabilidad de la tasa de reposición teórica de la OCDE (carrera completa desde los 22, indexación de ingresos y supuestos de crecimiento) con una tasa calculada a partir de las reglas propias (escala de porcentajes, base reguladora, actualización de bases) y con los cocientes empíricos; reproducir el 100 % del salario medio con la fórmula vigente.'),
    M('espana-gasta-mas-que-europa', '«España gasta en pensiones más que la media europea.»',
      ['internacional/eurostat-espana.json#gasto-old-srv-no-aplica-no-aplica-pc-gdp', 'internacional/eurostat-indicadores.json', 'internacional/ocde-espana.json#pep-no-aplica-z-z-pt-b1gq', 'internacional/ocde-pag.json', 'internacional/contraste-espana.json#gasto-pensiones-contributivas-sobre-pib'],
      [('Prestaciones de vejez y supervivencia sobre el PIB (Eurostat, ESSPROS)', 'Gasto en prestaciones de las funciones vejez y supervivencia en porcentaje del PIB, para España y la UE-27.', ['internacional/eurostat-espana.json#gasto-old-srv-no-aplica-no-aplica-pc-gdp']),
       ('Gasto público en pensiones sobre el PIB (OCDE)', 'Gasto público en pensiones (medida PEP, literal «Public expenditure on pensions») según la OCDE; su delimitación es la de la OCDE.', ['internacional/ocde-espana.json#pep-no-aplica-z-z-pt-b1gq']),
       ('Pensiones contributivas del Sistema de la Seguridad Social sobre el PIB', 'Obligaciones por «suma de pensiones» de la ejecución del presupuesto, sin Clases Pasivas ni PNC.', ['internacional/contraste-espana.json#gasto-pensiones-contributivas-sobre-pib'])],
      ['Las cifras son gasto sobre el PIB, sin ajustar por la estructura de edades ni por la tasa de reposición.', 'La media europea depende de qué países entran (UE-27, OCDE, los once de la muestra).'],
      'Comprobar la comparabilidad de las definiciones de gasto (ESSPROS vejez y supervivencia, gasto público en pensiones de la OCDE, pensiones contributivas del Sistema) y plantear una comparación ajustada por estructura de edades (por ejemplo, gasto por mayor de 65 años o relativo al PIB por trabajador).'),
    M('pensiones-siempre-con-el-ipc', '«Las pensiones se revalorizan siempre con el IPC.»',
      ['parametros/revalorizacion-general.json', 'parametros/revalorizacion-regla.json#2024-ultimo-mes-medicion', 'parametros/ipc-variacion-media-anual.json', 'parametros/ipc-variacion-diciembre.json'],
      [('IPC medio anual', 'Variación de la media anual del índice de precios de consumo (INE).', ['parametros/ipc-variacion-media-anual.json']),
       ('IPC de diciembre', 'Variación interanual del índice en diciembre (INE).', ['parametros/ipc-variacion-diciembre.json']),
       ('Regla vigente del artículo 58', 'Media de los IPC interanuales de los meses que fija la regla hasta un último mes de medición, con las reglas de suelo e indicadores.', ['parametros/revalorizacion-regla.json#2024-ultimo-mes-medicion']),
       ('Revalorización aplicada cada año', 'Porcentaje con el que se revalorizaron las pensiones cada año, según la norma de ese año.', ['parametros/revalorizacion-general.json'])],
      ['La comparación cambia con la medida del IPC (media anual o diciembre) y con las reglas de cada año (en algunos años la revalorización publicada es distinta de las variaciones del IPC).', 'El poder adquisitivo de una persona concreta depende de su cesta de consumo y de los complementos que perciba.'],
      'Comprobar año a año la diferencia entre el porcentaje de revalorización de data/parametros/revalorizacion-general y las distintas medidas de IPC (media anual, diciembre, media de 12 meses hasta noviembre), identificar los años con regla distinta y calcular el efecto acumulado sobre el poder adquisitivo con cada medida.'),
    M('sin-nacimientos-no-hay-pensiones', '«Con menos nacimientos no se podrán pagar las pensiones.»',
      ['demografia/fecundidad-indicadores.json#icf-ambas', 'demografia/proyecciones-hipotesis.json#icf-proyectado', 'demografia/proyecciones-hipotesis.json#tasa-dependencia-proyectada', 'demografia/europop2025-indicadores.json#europop2025-olddep1', 'macro/pib-ine.json#pib-corriente', 'demografia/migraciones-exterior-anual.json#saldo-exterior-ambos-publicado-emcr'],
      [('Indicador coyuntural de fecundidad', 'Número medio de hijos por mujer según las tasas de fecundidad por edad del año (INE) y su proyección.', ['demografia/fecundidad-indicadores.json#icf-ambas', 'demografia/proyecciones-hipotesis.json#icf-proyectado']),
       ('Tasa de dependencia demográfica', 'Población fuera de las edades de trabajo entre población en edad de trabajar; hay variantes (15-64 o 20-64, solo mayores o mayores y menores de edad) y proyecciones del INE y de Eurostat.', ['demografia/proyecciones-hipotesis.json#tasa-dependencia-proyectada', 'demografia/europop2025-indicadores.json#europop2025-olddep1']),
       ('Dependencia económica', 'Relaciones entre población inactiva y empleada que publica el Ageing Report 2024 (tablas II.1.61 a II.1.63), que incorporan hipótesis de empleo.', None)],
      ['El gasto en pensiones depende también de la mortalidad, la migración, el empleo, la productividad y las reglas de cálculo, no solo de los nacimientos.', 'Medir el efecto de una variación de la fecundidad en el PIB exige un modelo con hipótesis de empleo y productividad.'],
      'Comprobar la contribución relativa de fecundidad, mortalidad, migración y empleo a la tasa de dependencia y al gasto en pensiones (análisis de sensibilidad del Ageing Report y variantes de EUROPOP2025) y qué hipótesis de empleo y productividad hacen falta para pasar de la dependencia demográfica a la económica.'),
    M('mas-cotizantes-sistema-mas-sano', '«Cuantos más cotizantes por pensionista, más sano está el sistema de pensiones.»',
      ['sistema/relacion-afiliados-pensiones.json#afiliados-diciembre-por-pensionista', 'sistema/garvey-balance-actuarial.json#articulo-2023', 'sistema/garvey-balance-actuarial.json#ratio-cotizantes-pensionistas-2018', 'sistema/garvey-balance-actuarial.json#indicador-solvencia-2018', 'sistema/garvey-balance-actuarial.json#solvencia-2018-revalorizacion-2'],
      [('Afiliados por pensionista', 'Afiliados medios de diciembre (altas, con pluriempleo) entre personas que cobran una pensión contributiva ese mes, según la Seguridad Social.', ['sistema/relacion-afiliados-pensiones.json#afiliados-diciembre-por-pensionista']),
       ('Indicador de solvencia (según los autores citados)', 'Cociente entre los activos y los pasivos del balance actuarial del sistema; los autores consideran solvente un sistema cuando es igual o mayor que uno. Es una definición de esos autores, no una cifra oficial del sistema.', ['sistema/garvey-balance-actuarial.json#definicion-indicador-solvencia']),
       ('Relación entre cotizantes y pensionistas (según los autores citados)', 'Cifra de las tablas de los autores; es casi igual al número de afiliados por pensionista de la Seguridad Social en los mismos años.', ['sistema/garvey-balance-actuarial.json#ratio-cotizantes-pensionistas-2018'])],
      ['«Sano» depende del indicador: los cotizantes por pensionista y el indicador de solvencia de los autores pueden moverse en sentidos opuestos.',
       'El resultado de los autores se refiere a 2014-2018 y a sus hipótesis de valoración: descuentan con el crecimiento medio del PIB y suponen que las pensiones en curso suben un 1 % al año. Con una subida mayor, el indicador es más bajo.',
       'El resultado no mide el efecto de tener más o menos cotizantes: compara dos indicadores en los mismos años.'],
      'Comprobar en el artículo publicado de Garvey, Pérez-Salamero González, Ventura-Marco y Vidal-Meliá (Public Money & Management, 2023) que dice lo mismo que su documento de trabajo y las hipótesis de valoración (tipo de descuento y revalorización de las pensiones en curso).',
      ['El texto completo del artículo de 2023: las cifras salen del documento de trabajo de los mismos autores.']),
    M('pensiones-ayudan-a-los-mas-necesitados', '«Las pensiones sirven para ayudar a los más necesitados.»',
      ['sistema/presupuesto-ss-ejecucion.json', 'sistema/clases-pasivas-estado.json#pensiones-clases-pasivas-2025', 'parametros/pnc-importe-anual.json#2026', 'parametros/pnc-reglas.json#reduccion-por-limite-acumulacion', 'parametros/limite-ingresos-complementos-minimos.json', 'parametros/pension-minima-jubilacion.json', 'parametros/pension-maxima.json', 'proyecciones/m7-no-cotizado.json'],
      [('Gasto en pensiones', 'Lo que se paga en un año en pensiones: las contributivas de la Seguridad Social (sin el complemento a mínimos), el complemento a mínimos, las de Clases Pasivas y las no contributivas. No cuenta las transferencias del Estado, que son financiación, ni la incapacidad temporal ni otras prestaciones que no son pensiones.', ['sistema/clases-pasivas-estado.json#pensiones-clases-pasivas-2025']),
       ('Pensión no contributiva', 'Pensión de jubilación o invalidez que no exige haber cotizado y exige que las rentas de quien la solicita no alcancen la cuantía de la pensión, con la unidad económica de convivencia.', ['parametros/pnc-reglas.json#reduccion-por-limite-acumulacion']),
       ('Complemento a mínimos', 'Importe que se suma a una pensión contributiva inferior a la mínima mientras las rentas de quien la cobra no superen un límite.', ['parametros/limite-ingresos-complementos-minimos.json']),
       ('Más necesitados', 'Personas con rentas bajas, medidas con el criterio de la norma: rentas por debajo del límite de la pensión no contributiva o del complemento a mínimos.', None),
       ('Dinero no cotizado', 'Valor actual de las pensiones que se esperan cobrar menos el valor actual de lo cotizado, a la edad de jubilación, para una persona tipo de M7.', ['proyecciones/m7-no-cotizado.json'])],
      ['El gasto se reparte por clase de pensión, no por renta de quien la cobra: parte de las pensiones contributivas la reciben personas con rentas bajas y la ejecución del presupuesto no separa cuánta.',
       'Las pensiones de Clases Pasivas se cuentan enteras, sin separar los complementos por mínimos que puedan incluir.',
       'El dinero no cotizado de las personas tipo de M7 cambia con el reparto del tipo de cotización entre contingencias y con el tipo de descuento: con todo el tipo de contingencias comunes, la persona de pensión máxima no lo recibe al descuento real de la página.'],
      'Comprobar que repartir el gasto en pensiones entre las clases que exigen rentas bajas (pensión no contributiva y complemento a mínimos) y las que dependen de lo cotizado responde a la afirmación, y si las pensiones mínimas y el tope de la pensión máxima deben contarse como piezas redistributivas del dinero no cotizado de M7.',
      ['Reparto del gasto en pensiones contributivas por nivel de renta del hogar de quien las cobra.']),
]


def aplica_revision():
    """Ajustes actuariales 3: estado de revisión de cada afirmación (docs/revision-actuarial/aplicacion-tanda3.json) y
    los textos que la revisión verificada añade a las definiciones."""
    filas = {f['id']: f for f in json.load(open(f'{REPO}/docs/revision-actuarial/aplicacion-tanda3.json', encoding='utf-8'))['filas']}
    for m in MITOS:
        f = filas.get(f"mito-{m['id']}")
        if f and f['estado'] == 'revisada':
            m['revisionActuarial'] = 'revisada'
            m['respuestaActuarial'] = f['respuestaActuarial']
        else:
            m['revisionActuarial'] = 'pendiente'
    # Cuarta tanda (bloque A): afirmaciones del catálogo cerradas después de la tercera
    for f in json.load(open(f'{REPO}/docs/revision-actuarial/aplicacion-tanda4.json', encoding='utf-8'))['afirmaciones']:
        if f['destino'] == 'mitos' and f['estado'] == 'revisada':
            m = next(m for m in MITOS if m['id'] == f['mito'])
            m['revisionActuarial'] = 'revisada'
            m['respuestaActuarial'] = f['respuestaActuarial']
    por = {m['id']: m for m in MITOS}
    # Consulta del 22-12-2026 (docs/consulta-actuarial/RESPUESTA_2026-12-22.md, punto 4; fase RA5b)
    por['pensiones-ayudan-a-los-mas-necesitados']['revisionActuarial'] = 'revisada'
    por['pensiones-ayudan-a-los-mas-necesitados']['respuestaActuarial'] = 'Consulta del 22-12-2026, punto 4'
    # Consulta del 23-12-2026 (docs/consulta-actuarial/RESPUESTA_2026-12-23.md; fase MT2)
    for id_, punto in (('mayores-en-pobreza', 3), ('mas-cotizantes-sistema-mas-sano', 4)):
        por[id_]['revisionActuarial'] = 'revisada'
        por[id_]['respuestaActuarial'] = f'Consulta del 23-12-2026, punto {punto}'
    # n.º 20: qué es un afiliado (consta en data/sistema/afiliacion-anual: «afiliados medios en alta»)
    por['menos-cotizantes-por-pensionista']['definiciones'].append({
        'nombre': 'Qué es un afiliado',
        'literal': 'Una situación de alta en la Seguridad Social (la fuente cuenta relaciones laborales en alta, con pluriempleo), no una persona: quien tiene más de un alta cuenta más de una vez.',
        'datos': ['sistema/afiliacion-anual.json#media-anual-total-sistema']})
    # n.º 24: criterio legal de la DA 2.ª del RDL 2/2023, con sus términos literales
    por['pensiones-publicas-insostenibles']['datos'] += [
        'parametros/mei-reglas.json#da2-rdl-2023-tope-gasto-pct-pib',
        'parametros/mei-reglas.json#da2-rdl-2023-impacto-medidas-referencia',
        'parametros/mei-reglas.json#da2-rdl-2023-aumento-mei-decimas-del-exceso']
    por['pensiones-publicas-insostenibles']['definiciones'].append({
        'nombre': 'Criterio legal de la disposición adicional segunda del Real Decreto-ley 2/2023',
        'literal': 'Cada tres años, desde marzo de 2025, la AIReF comprueba que el gasto medio bruto público en pensiones en el periodo 2022-2050 del último Informe de Envejecimiento no supere el 15 por ciento del PIB, más o menos la diferencia entre el impacto medio anual de las medidas de ingresos y el 1,7 por ciento del PIB. Si hay exceso y la ley con las medidas correctoras no entra en vigor el 1 de enero del año siguiente, la cotización del Mecanismo de Equidad Intergeneracional aumenta para compensar dos décimas partes del exceso estimado por la AIReF a partir del 1 de enero del año siguiente a la publicación de su informe y otras dos décimas partes en cada uno de los años siguientes, hasta que se adopten nuevas medidas del mismo impacto o el exceso de gasto neto sea corregido.',
        'datos': ['parametros/mei-reglas.json#da2-rdl-2023-tope-gasto-pct-pib', 'parametros/mei-reglas.json#da2-rdl-2023-impacto-medidas-referencia',
                  'parametros/mei-reglas.json#da2-rdl-2023-aumento-mei-decimas-del-exceso']})
    # Fase MT1: el acumulado se da desde 2011, cuando ya no regía la paga por desviación de los años anteriores (n.º 28)
    por['pensiones-siempre-con-el-ipc']['datos'] += [
        'parametros/revalorizacion-consolidada.json', 'normativa/revalorizacion-2013-tramos.json', 'normativa/revalorizacion-2018-compensacion.json#ipc-medio-compensado-2018',
        'normativa/revalorizacion-2021-compensacion.json#ipc-medio-compensado-2021', 'normativa/revalorizacion-2021-compensacion.json#consolidacion-2022', 'parametros/ipc-indice-medio-anual.json']
    por['pensiones-siempre-con-el-ipc']['definiciones'].append({
        'nombre': 'Revalorización acumulada',
        'literal': 'Porcentajes generales que quedaron en la pensión cada año, encadenados desde 2011. El de 2018 es el 1,7 % y el de 2021, el 2,5 %: los que quedaron tras el pago único del año siguiente, no los iniciales (0,25 % y 0,9 %).',
        'datos': ['parametros/revalorizacion-consolidada.json', 'normativa/revalorizacion-2018-compensacion.json#ipc-medio-compensado-2018', 'normativa/revalorizacion-2021-compensacion.json#ipc-medio-compensado-2021']})
    por['pensiones-siempre-con-el-ipc']['noSePuedeConcluir'].append(
        'El acumulado usa el porcentaje general: la revalorización de 2011 es 0 % por la suspensión del Real Decreto-ley 8/2010, con excepciones, y la de 2012 es el 1 % del Real Decreto-ley 20/2011. Las pensiones mínimas y las no contributivas subieron más algunos años.')


# Definiciones del catálogo que se sustituyen por las del módulo src/contenido/definiciones (fase R11):
# solo cuando la del módulo dice lo mismo. Las demás se mantienen y sus diferencias constan como dudas
# actuariales en docs/DECISIONES_ACTUARIALES.md.
SUSTITUCIONES = {
    ('hucha-vaciada', 'Valor del Fondo de Reserva a 31 de diciembre'): 'fondo-de-reserva',
    ('pensiones-con-impuestos', 'Transferencias corrientes del Estado'): 'transferencias-corrientes-del-estado',
    ('pensiones-con-impuestos', 'Préstamos del Estado'): 'prestamos-del-estado-a-la-seguridad-social',
    ('sistema-en-deficit', 'Saldo presupuestario no financiero'): 'saldo-presupuestario-no-financiero',
    ('sistema-en-deficit', 'Saldo presupuestario total'): 'saldo-presupuestario-total',
    ('edad-real-de-jubilacion-65', 'Edad efectiva de salida del mercado laboral (OCDE)'): 'edad-efectiva-de-salida-del-mercado-laboral-ocde',
    ('pensiones-sustituyen-casi-todo-el-salario', 'Tasa de reposición bruta teórica (OCDE)'): 'tasa-de-reposicion-teorica-bruta-ocde',
    ('pensiones-sustituyen-casi-todo-el-salario', 'Tasa de reposición neta teórica (OCDE)'): 'tasa-de-reposicion-teorica-neta-ocde',
    ('pensiones-sustituyen-casi-todo-el-salario', 'Cociente empírico pensión media / salario medio'): 'cociente-pension-media-salario-medio',
    ('espana-gasta-mas-que-europa', 'Prestaciones de vejez y supervivencia sobre el PIB (Eurostat, ESSPROS)'): 'gasto-pensiones-esspros-vejez-supervivientes',
    ('espana-gasta-mas-que-europa', 'Gasto público en pensiones sobre el PIB (OCDE)'): 'gasto-pensiones-ocde',
    ('espana-gasta-mas-que-europa', 'Pensiones contributivas del Sistema de la Seguridad Social sobre el PIB'): 'gasto-pensiones-contributivas-sin-complemento',
}


def sustituye_definiciones():
    usadas = set()
    for m in MITOS:
        nuevas = []
        for d in m['definiciones']:
            clave = (m['id'], d['nombre'])
            if clave in SUSTITUCIONES:
                usadas.add(clave)
                nuevas.append({'nombre': d['nombre'], 'definicionId': SUSTITUCIONES[clave]})
            else:
                nuevas.append(d)
        m['definiciones'] = nuevas
    if usadas != set(SUSTITUCIONES):
        raise SystemExit(f'Sustituciones sin definición en el catálogo: {set(SUSTITUCIONES) - usadas}')


def afirmaciones_por_revisar():
    """Ids de las afirmaciones de docs/claims-web.json de cada tarjeta (por «afirmación N» de su ubicación)
    que están sin verificar o con la revisión actuarial pendiente. La etiqueta de la tarjeta se deriva de aquí."""
    claims = json.load(open(f'{REPO}/docs/claims-web.json', encoding='utf-8'))['claims']
    por = {m['id']: [] for m in MITOS}
    for c in claims:
        n = re.search(r'Mitos y realidades».*afirmación (\d+)', c.get('ubicacion', ''))
        if not n:
            continue
        m = MITOS[int(n.group(1)) - 1]
        if c['estado'] == 'pendiente' or c.get('revisionActuarial') == 'pendiente':
            por[m['id']].append(c['id'])
    for m in MITOS:
        m['afirmacionesPorRevisar'] = sorted(por[m['id']])


def main():
    aplica_revision()
    sustituye_definiciones()
    afirmaciones_por_revisar()
    os.makedirs(OUT, exist_ok=True)
    out = {'tipo': 'mitos', 'id': 'afirmaciones-circulantes', 'title': 'Catálogo de afirmaciones frecuentes sobre las pensiones en España: datos y definiciones',
           'description': 'Trece afirmaciones que circulan sobre las pensiones. Para cada una: los datos de /data que permiten contrastarla, las definiciones alternativas que condicionan el resultado y los límites de los datos. '
                          'Cada afirmación indica si su revisión actuarial está pendiente (con una pregunta concreta) o revisada (con la referencia a la respuesta).',
           'mitos': MITOS}
    destino = sys.argv[1] if len(sys.argv) > 1 else f'{OUT}/afirmaciones-circulantes.json'
    os.makedirs(os.path.dirname(os.path.abspath(destino)), exist_ok=True)
    with open(destino, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write('\n')
    # Mismo formato que el resto de /data: Prettier del proyecto (salida determinista).
    subprocess.run([f'{REPO}/node_modules/.bin/prettier', '--write', '--config', f'{REPO}/.prettierrc.json', destino],
                   check=True, stdout=subprocess.DEVNULL)
    print('mitos', len(MITOS))


if __name__ == '__main__':
    main()
