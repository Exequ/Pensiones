# Segunda respuesta actuarial (22-dic-2026)

Encargo de la fase RA6, copiado tal cual.

---

Reglas: probar todo y comprobar que funciona, y encargaros del trabajo de GitHub (rama, PR, CI y merge squash). No cites en la web ninguna sentencia ni criterio sin haberlo descargado y leído.

HILO · RA6 · Segunda respuesta actuarial
Modelo: Opus 5.6, esfuerzo alto. Rama: fase/ra6-autonomos
Guardad este encargo en docs/consulta-actuarial/RESPUESTA_2026-12-22_SEGUNDA.md.

Autónomos

- Meses exentos de cotizar desde la edad ordinaria: separar la lectura jubilacion.mesesExentosAutonomos en dos.
  a) Para el porcentaje por años y el mínimo de 15 años NO cuentan (confianza media; arts. 322 y 320.2 TRLGSS).
  b) Para la demora SÍ cuentan, como lectura pendiente (confianza baja), con línea de aviso: «Si la Seguridad Social no cuenta estos meses para la demora, serían X».
  El caso de oro 21 debe seguir en 1.039,90 €, con 962,87 € en el aviso.
- Los 2 años exigidos dentro de los últimos 15 se cuentan hacia atrás desde que cesó la obligación de cotizar, no desde la jubilación (art. 205.1.b, párrafo 2.º). Comprobar cómo lo hace hoy el motor y corregirlo si hace falta, con una prueba.
- Cese de actividad anterior a 2023: se mantiene la base mínima del régimen, pasa a confianza media, sin aviso. Anotar en docs/PENDIENTE_DATOS.md que solo se rellenan los seis meses que siguen al fin de la prestación, aunque el art. 322 habla de cada periodo.

Textos

- En todos los textos visibles (portada, Proyecciones, Mitos, Metodología) y en docs/modelos/M4_descripcion.md, llamar a las cotizaciones del saldo contributivo, de la brecha y de la ratio «cotizaciones sin MEI ni cese de actividad», no «con derecho a prestación» ni «que dan derecho a prestaciones», sin cambiar titulares, veredictos ni tono. Se autoriza editar esa descripción solo para esto. Los nombres de columna no cambian. Motivo: incluyen cuotas que no generan prestación, como la de solidaridad.
- En la definición del saldo contributivo, decir que quedan fuera el MEI, el cese de actividad, las no contributivas, los complementos a mínimos y Clases Pasivas.
- Mito «En promedio, sí», en el desplegable: añadir que Devesa et al. obtienen 1,61 sin complementos si las pensiones se descuentan al 1,23 % y las cotizaciones al 2,24 %. La cifra sale de data/sistema/fdea-devesa-2025.json.

En el informe, decir qué importes de la calculadora cambian y de cuánto a cuánto.
