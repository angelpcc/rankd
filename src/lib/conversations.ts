import { supabase } from './supabase';

/** La conversación entre dos personas: la que ya tengan o una nueva. Con `first`, además manda ese mensaje. */
export async function openChat(me: string, other: string, opts: { first?: string; preview?: string } = {}): Promise<string | null> {
  const { data: old, error } = await supabase.from('conversations').select('id')
    .or(`and(participant_1.eq.${me},participant_2.eq.${other}),and(participant_1.eq.${other},participant_2.eq.${me})`)
    .limit(1).maybeSingle();
  if (error) return null;
  const now = new Date().toISOString();
  const id = old?.id ?? (await supabase.from('conversations')
    .insert({ participant_1: me, participant_2: other, last_message: opts.preview ?? null, last_message_at: now })
    .select('id').maybeSingle()).data?.id;
  if (!id) return null;
  if (opts.first) {
    const { error: failed } = await supabase.from('messages').insert({ conversation_id: id, sender_id: me, content: opts.first });
    if (failed) return null;
    await supabase.from('conversations').update({ last_message: opts.first, last_message_at: now }).eq('id', id);
  }
  return id;
}
