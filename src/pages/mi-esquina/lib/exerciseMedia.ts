/**
 * El vídeo de cada ejercicio, por su nombre en español.
 *
 * Vacío = todos enseñan la figura de Rankd. Para que un ejercicio pase a vídeo
 * basta con una línea (el archivo, en public/ejercicios/):
 *
 *   'Press banca con barra': { src: '/ejercicios/press-banca.mp4' },
 *
 * Sirve .mp4, .webm, .gif y .webp. `poster` es la imagen de la miniatura; sin
 * ella, la miniatura sigue siendo la figura. Para volver a la figura, se borra
 * la línea. Si un vídeo no carga, también sale la figura: nunca un hueco vacío.
 *
 * Solo material con licencia para usarlo en una app (ver ANIMACIONES_OPCIONES.md).
 */
export interface Media { src: string; poster?: string }

export const EXERCISE_MEDIA: Record<string, Media> = {};
