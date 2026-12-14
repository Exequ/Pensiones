import { defineConfig } from '@playwright/test';

const PUERTO = 4173;

export default defineConfig({
  testDir: 'e2e',
  // Las pruebas de axe con las tablas abiertas tardan 15-35 s con dos procesos en paralelo: margen amplio
  // (el límite por defecto era de 30 s) para que no dependan de plazos ajustados.
  timeout: 90_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // En el CI, cada fragmento (`--shard`) deja un informe «blob» que el trabajo de síntesis reúne en el
  // informe HTML (fase R17a).
  reporter: process.env.CI ? [['list'], ['blob']] : 'list',
  use: {
    baseURL: `http://localhost:${PUERTO}/Pensiones/`,
    trace: 'off',
    locale: 'es-ES',
  },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 } },
    {
      name: 'movil',
      use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true },
    },
  ],
  webServer: {
    // Se sirve la compilación de producción con la misma ruta base que GitHub Pages.
    // `E2E_SIN_COMPILAR=1` (lo pone `npm run comprobar:pr`, que acaba de compilar) evita recompilar; el CI
    // y `npm run test:e2e` compilan siempre.
    command: `${process.env.E2E_SIN_COMPILAR ? '' : 'npm run build && '}npx vite preview --port ${PUERTO} --strictPort`,
    url: `http://localhost:${PUERTO}/Pensiones/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
