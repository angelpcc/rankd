/**
 * La opción elegida de una fila se ve siempre, aunque la fila sea más ancha que
 * la pantalla. Se pone como `ref` solo en la elegida. Mueve `scrollLeft` a
 * mano: el desplazamiento suave hay navegadores en los que no hace nada.
 */
export const keepInView = (el: HTMLElement | null) => {
  const row = el?.parentElement;
  if (!el || !row) return;
  const a = el.getBoundingClientRect(), b = row.getBoundingClientRect();
  if (a.left < b.left) row.scrollLeft += a.left - b.left - 16;
  else if (a.right > b.right) row.scrollLeft += a.right - b.right + 16;
};
