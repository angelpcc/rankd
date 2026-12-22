import { useSyncExternalStore } from 'react';

// Guardia diestra o zurda: es de la persona, así que vale para todos los
// muñecos y se queda guardada en el móvil.
export type Guard = 'diestra' | 'zurda';
const KEY = 'rankd_guard';
const subs = new Set<() => void>();

const read = (): Guard => { try { return localStorage.getItem(KEY) === 'zurda' ? 'zurda' : 'diestra'; } catch { return 'diestra'; } };
export function setGuard(g: Guard) {
  try { localStorage.setItem(KEY, g); } catch { /* sin almacenamiento */ }
  subs.forEach((f) => f());
}
export const useGuard = (): Guard => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, read, () => 'diestra');
