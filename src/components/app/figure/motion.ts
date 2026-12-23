/** La persona ha pedido en su móvil que las cosas no se muevan solas. */
export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
