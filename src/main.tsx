import '@fontsource-variable/bitter/wght.css';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css';
import './styles/tokens.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { iniciarPosicion } from './components/posicion';

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('No se encuentra el elemento #raiz');

iniciarPosicion();

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
