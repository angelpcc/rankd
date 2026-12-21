import { StrictMode } from 'react'
import { i18nReady } from './i18n'
import { createRoot } from 'react-dom/client'
import './index.css'
import './design-system/app.css'
import App from './App.tsx'
import { shouldReloadChunk } from './lib/reloadPolicy'
import { watchForUpdates } from './lib/appUpdate'

// Con el español no espera nada (va incluido). Con el inglés espera a su
// archivo de textos, para no pintar la primera pantalla en el idioma equivocado.
i18nReady.then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})

// ── Después de publicar una versión nueva ──
//
// Todas las páginas se cargan bajo demanda (lazy). Quien tenía la app abierta
// —sobre todo instalada en el móvil, que no se cierra nunca— sigue con la
// versión vieja en memoria, y al tocar un botón que lleva a otra pantalla
// pide un archivo que ya no existe en el servidor: el botón "no hace nada".
// Vite avisa con `vite:preloadError`; se recarga para coger la versión nueva,
// como mucho una vez por minuto y nunca sin conexión (src/lib/reloadPolicy.ts).
const RECARGA = 'rankd_chunk_reload_at';
window.addEventListener('vite:preloadError', (event) => {
  try {
    const ahora = Date.now();
    if (!shouldReloadChunk(navigator.onLine, sessionStorage.getItem(RECARGA), ahora)) return;
    sessionStorage.setItem(RECARGA, String(ahora));
    event.preventDefault();
    window.location.reload();
  } catch { /* sin almacenamiento: no se puede evitar un bucle, así que no se recarga */ }
});

// Service worker: permite instalar RANKD y enseña la pantalla "sin conexión".
// Solo publicada: en desarrollo estorba más que ayuda. Con él registrado, la
// app vigila si hay una versión nueva y se pone al día sola (lib/appUpdate.ts).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(watchForUpdates).catch(() => {});
  });
}
