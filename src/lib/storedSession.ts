/**
 * ¿Hay una sesión guardada en este dispositivo? Se mira al instante, sin
 * esperar a Supabase: así la portada no parpadea para quien ya tiene cuenta y
 * tampoco se retrasa para quien no la tiene. Quién es y si sigue siendo válida
 * lo dice useAuth después.
 */
export function hasStoredSession(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^sb-.+-auth-token$/.test(k)) return true;
    }
  } catch { /* almacenamiento deshabilitado */ }
  return false;
}
