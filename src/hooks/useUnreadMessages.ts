import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Mensajes sin leer, para la barra de arriba. Antes cada panel repetía esta
 * misma consulta por su cuenta.
 */
export function useUnreadMessages(profileId: string | undefined, refresh?: unknown): number {
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    if (!profileId) return;
    const { data: convos, error } = await supabase
      .from('conversations').select('id')
      .or(`participant_1.eq.${profileId},participant_2.eq.${profileId}`);
    if (error) return;
    if (!convos?.length) { setCount(0); return; }
    const { count: n, error: e } = await supabase
      .from('messages').select('id', { count: 'exact', head: true })
      .in('conversation_id', convos.map((c) => c.id))
      .neq('sender_id', profileId).is('read_at', null);
    if (!e) setCount(n || 0);
  }, [profileId]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 45000);
    return () => window.clearInterval(timer);
  }, [load, refresh]);

  return count;
}
