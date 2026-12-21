// ── La app se pone al día sola cuando se publica una versión nueva ──
//
// La app instalada en el móvil casi nunca se cierra: vuelve del fondo con la
// versión que tenía en memoria. Cada publicación deja en /version.json su
// número (vite.config.ts). Al volver a la app, al recuperar la conexión y cada
// 10 minutos se mira ese número; si es otro, se avisa al service worker para
// que se renueve y se recarga la página, sin que nadie tenga que borrar nada.
//
// Nunca a mitad de algo: con una hoja abierta o escribiendo en un campo se
// espera. Y como mucho una recarga por versión, para no entrar en bucle si el
// servidor aún sirve la página vieja.

const BUILD = __APP_BUILD__;
const MARK = 'rankd_update_reload';
const EVERY = 10 * 60_000;
const RETRY = 30_000;

/** Hay algo a medio hacer en pantalla: una hoja abierta o el cursor en un campo. */
function busy(): boolean {
  if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return true;
  const el = document.activeElement;
  return el instanceof HTMLElement && (el.isContentEditable || el.matches('input, textarea, select'));
}

/** El número de la última versión publicada, o null si no se puede saber. */
async function latestBuild(): Promise<string | null> {
  try {
    const res = await fetch('/version.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { build?: unknown };
    return typeof data.build === 'string' ? data.build : null;
  } catch {
    return null;
  }
}

export function watchForUpdates(reg: ServiceWorkerRegistration) {
  let checking = false;
  const check = async () => {
    if (checking || !navigator.onLine || document.visibilityState !== 'visible') return;
    checking = true;
    try {
      reg.update().catch(() => {});
      const latest = await latestBuild();
      if (!latest || latest === BUILD) return;
      if (sessionStorage.getItem(MARK) === latest) return;
      if (busy()) {
        window.setTimeout(() => void check(), RETRY);
        return;
      }
      sessionStorage.setItem(MARK, latest);
      window.location.reload();
    } catch {
      /* sin almacenamiento no se puede evitar un bucle: mejor no recargar */
    } finally {
      checking = false;
    }
  };
  document.addEventListener('visibilitychange', () => void check());
  window.addEventListener('online', () => void check());
  window.setInterval(() => void check(), EVERY);
  void check();
}
