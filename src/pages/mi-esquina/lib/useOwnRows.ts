import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { isMissingTable, writeDroppingMissingColumns } from '@/lib/dbState';

export type RowsState = 'loading' | 'ready' | 'error' | 'missing';

/**
 * Cuaderno propio del deportista: leer, guardar y borrar filas de una tabla
 * suya, de la más reciente a la más antigua.
 */
export function useOwnRows<T extends { id: string }>(table: string, profileId: string, dateCol: keyof T & string) {
  const [items, setItems] = useState<T[]>([]);
  const [state, setState] = useState<RowsState>('loading');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*').eq('fighter_profile_id', profileId)
      .order(dateCol, { ascending: false, nullsFirst: false }).limit(200);
    if (error) { setState(isMissingTable(error) ? 'missing' : 'error'); return; }
    setItems((data || []) as T[]);
    setState('ready');
  }, [table, profileId, dateCol]);
  useEffect(() => { void load(); }, [load]);

  const retry = () => { setState('loading'); void load(); };

  /** Crea o corrige (si hay `id`). Devuelve la fila guardada y las columnas que esta base no tiene. */
  const save = async (row: Record<string, unknown>, required: string[], id?: string): Promise<{ row: T | null; dropped: string[] }> => {
    const { result, dropped } = await writeDroppingMissingColumns([id ? row : { fighter_profile_id: profileId, ...row }],
      (rows) => (id ? supabase.from(table).update(rows[0]).eq('id', id) : supabase.from(table).insert(rows)).select().maybeSingle(),
      id ? required : ['fighter_profile_id', ...required]);
    const saved = result.error ? null : (result.data as T | null);
    if (saved) setItems((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)].sort((a, b) => String(b[dateCol] ?? '').localeCompare(String(a[dateCol] ?? ''))));
    return { row: saved, dropped };
  };

  const remove = async (id: string): Promise<boolean> => {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (!error) setItems((prev) => prev.filter((x) => x.id !== id));
    return !error;
  };

  return { items, state, retry, save, remove };
}
