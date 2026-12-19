// Confirmaciones de toda la app. Cualquier pantalla llama a showToast() y la
// pinta <Toaster/>, montado una sola vez en App. Antes cada panel tenía la suya,
// con colores y posiciones distintas.
export type ToastType = 'success' | 'error';
export const TOAST_EVENT = 'rk:toast';

export function showToast(msg: string, type: ToastType = 'success') {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { msg, type } }));
}
