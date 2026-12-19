// Marca de "acceso interno" mientras RANKD no está lanzada.
// Ver src/components/feature/PublicGate.tsx y ACCESO_DEMO.md.

const PREVIEW_KEY = 'rk_preview_ok';

/** Marca este navegador como "acceso interno". Idempotente. */
export function unlockPreview(): void {
  try { localStorage.setItem(PREVIEW_KEY, '1'); } catch { /* almacenamiento deshabilitado */ }
}

export function isPreviewUnlocked(): boolean {
  try { return localStorage.getItem(PREVIEW_KEY) === '1'; } catch { return false; }
}

/**
 * ¿Se está usando RANKD como app instalada (icono en la pantalla de inicio)?
 * Ahí no hay barra de direcciones: si una pantalla no lleva a ningún sitio,
 * no hay forma de salir de ella.
 */
export function isInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch { return false; }
}
