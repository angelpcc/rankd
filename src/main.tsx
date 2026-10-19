import { shouldReloadChunk } from './lib/reloadPolicy';
import { StrictMode, Suspense } from 'react'
import './i18n'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<div className="min-h-screen bg-[#09090b] grid place-items-center text-white" role="status" aria-busy="true"><span className="font-bold tracking-widest">RANKD</span></div>}>
      <App />
    </Suspense>
  </StrictMode>,
)

// Recover a stale deployment once. On a second failure the route boundary
// remains available; preventDefault must only run when a reload will happen.
const RELOAD_KEY = 'rankd_chunk_reload_at';
window.addEventListener('vite:preloadError', (event) => {
  try {
    const now = Date.now();
    if (!shouldReloadChunk(navigator.onLine, sessionStorage.getItem(RELOAD_KEY), now)) return;
    sessionStorage.setItem(RELOAD_KEY, String(now));
    event.preventDefault();
    window.location.reload();
  } catch { /* Storage unavailable: let the error boundary offer manual recovery. */ }
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {});
  });
}
