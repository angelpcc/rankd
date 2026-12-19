/**
 * Iniciales para el hueco de la foto (avatar sin imagen).
 *
 * Antes cada pantalla las sacaba a su manera con `split(' ')` y la primera
 * letra de cada trozo, así que el apodo entre comillas se colaba: Marco
 * "El Toro" Ruiz salía como `M"`. Aquí se quita lo que va entre comillas y se
 * cuentan solo palabras que empiezan por letra.
 */
export function initialsOf(name: string | null | undefined, fallback = 'U'): string {
  const clean = (name || '').replace(/["“”«»][^"“”«»]*["“”«»]/g, ' ');
  const words = clean.match(/\p{L}[\p{L}\p{M}'’.-]*/gu) ?? [];
  const letters = words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return letters || fallback;
}
