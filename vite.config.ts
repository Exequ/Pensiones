/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { calcularRecuentos } from './src/engine/metodologia.ts';
import {
  FICHEROS_DE_ENTRADA,
  leerEntradasMetodologia,
} from './scripts/lib/entradas-metodologia.ts';
import { construirCatalogo, FICHEROS_DEL_CATALOGO } from './scripts/lib/catalogo-fuentes.ts';
import { condicionesDeConsulta, filtrarCsv, SUFIJO_FILAS } from './scripts/lib/csv-filtrado.ts';
import { moduloJsonCompacto } from './scripts/lib/json-compacto.ts';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const MODULO_RECUENTOS = 'virtual:recuentos-metodologia';

/**
 * Módulo virtual con los recuentos de la página «Metodología»: se calculan al compilar, con la
 * función pura `calcularRecuentos`, desde los ficheros del repositorio (nada se escribe a mano y la
 * página no arrastra los ficheros enteros).
 */
function recuentosMetodologia(): Plugin {
  const resuelto = `\0${MODULO_RECUENTOS}`;
  return {
    name: 'recuentos-metodologia',
    resolveId(origen) {
      return origen === MODULO_RECUENTOS ? resuelto : undefined;
    },
    load(id) {
      if (id !== resuelto) return undefined;
      for (const f of FICHEROS_DE_ENTRADA) this.addWatchFile(path.join(RAIZ, f));
      const recuentos = calcularRecuentos(leerEntradasMetodologia(RAIZ));
      return `export default ${JSON.stringify(recuentos)};`;
    },
  };
}

const MODULO_CATALOGO = 'virtual:catalogo-fuentes';

/**
 * Módulo virtual con el catálogo de la página «Fuentes» (fase R15): se calcula al compilar desde los
 * ficheros de /data, el registro de afirmaciones y el grafo de importaciones de cada página. La
 * página lo carga solo al visitarla.
 */
function catalogoFuentes(): Plugin {
  const resuelto = `\0${MODULO_CATALOGO}`;
  return {
    name: 'catalogo-fuentes',
    resolveId(origen) {
      return origen === MODULO_CATALOGO ? resuelto : undefined;
    },
    load(id) {
      if (id !== resuelto) return undefined;
      for (const f of FICHEROS_DEL_CATALOGO) this.addWatchFile(path.join(RAIZ, f));
      return `export default ${JSON.stringify(construirCatalogo(RAIZ))};`;
    },
  };
}

const PREFIJO_JSON_COMPACTO = '\0json-compacto:';

/**
 * Ficheros JSON de /data como módulos compactos (fase R17a): cada objeto y cada cadena larga que se
 * repite (sobre todo el objeto `source` de cada dato) se declara una vez y se reutiliza, con el mismo
 * valor que el fichero (`scripts/lib/json-compacto.ts`). Solo al compilar; las pruebas de unidad
 * importan los ficheros tal cual.
 */
function jsonCompacto(): Plugin {
  const carpetaDatos = path.join(RAIZ, 'data') + path.sep;
  return {
    name: 'json-compacto',
    apply: 'build',
    enforce: 'pre',
    async resolveId(origen, importador, opciones) {
      if (!origen.endsWith('.json')) return null;
      const resuelto = await this.resolve(origen, importador, { ...opciones, skipSelf: true });
      if (!resuelto || resuelto.external) return null;
      if (!resuelto.id.startsWith(carpetaDatos) || !resuelto.id.endsWith('.json')) return null;
      // El id cambia «.json» por «.js»: si acabara en «.json», lo trataría el complemento JSON de Vite.
      // El fragmento conserva así el nombre del fichero (sin «.json»).
      return `${PREFIJO_JSON_COMPACTO}${resuelto.id.slice(0, -'.json'.length)}.js`;
    },
    load(id) {
      if (!id.startsWith(PREFIJO_JSON_COMPACTO)) return null;
      const fichero = `${id.slice(PREFIJO_JSON_COMPACTO.length, -'.js'.length)}.json`;
      this.addWatchFile(fichero);
      return moduloJsonCompacto(readFileSync(fichero, 'utf8'));
    },
  };
}

const PREFIJO_CSV_FILTRADO = '\0csv-filtrado:';

/**
 * CSV de /data con solo las filas que usa una página (fase R17a): `fichero.csv?columna=valor&filas`
 * devuelve el texto con la cabecera y las filas que cumplen las condiciones
 * (`scripts/lib/csv-filtrado.ts`). Al compilar y en las pruebas de unidad.
 */
function csvFiltrado(): Plugin {
  return {
    name: 'csv-filtrado',
    enforce: 'pre',
    async resolveId(origen, importador, opciones) {
      if (!origen.endsWith(SUFIJO_FILAS)) return null;
      const [ruta = '', consulta = ''] = origen.split('?');
      const resuelto = await this.resolve(ruta, importador, { ...opciones, skipSelf: true });
      if (!resuelto || resuelto.external || !resuelto.id.endsWith('.csv')) return null;
      return `${PREFIJO_CSV_FILTRADO}${resuelto.id}?${consulta}`;
    },
    load(id) {
      if (!id.startsWith(PREFIJO_CSV_FILTRADO)) return null;
      const [fichero = '', consulta = ''] = id.slice(PREFIJO_CSV_FILTRADO.length).split('?');
      this.addWatchFile(fichero);
      const texto = filtrarCsv(readFileSync(fichero, 'utf8'), condicionesDeConsulta(consulta));
      return `export default ${JSON.stringify(texto)};`;
    },
  };
}

// La web se publica en https://exequ.github.io/Pensiones/, de ahí la ruta base.
export default defineConfig({
  base: '/Pensiones/',
  plugins: [react(), recuentosMetodologia(), catalogoFuentes(), jsonCompacto(), csvFiltrado()],
  build: {
    // Las fuentes se empaquetan como ficheros propios; nada se carga de dominios externos.
    assetsInlineLimit: 0,
    // El chunk de «Calcula tu pensión» (motor + /data/parametros) supera los 500 kB a propósito: no se divide
    // en la Fase 3-B1 (véase docs/DECISIONES.md, «Fase 3-B1»). Se sube el límite para no ocultar
    // avisos nuevos de otros chunks por debajo de este tamaño.
    chunkSizeWarningLimit: 3000,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    setupFiles: ['./src/test/setup.ts'],
    // Fase R17a: margen para las pruebas que pintan páginas enteras con la máquina cargada (el
    // límite por defecto, cinco segundos, se agotaba a veces sin fallo real). Un bloqueo de verdad
    // sigue fallando por plazo.
    testTimeout: 15_000,
    css: false,
  },
});
