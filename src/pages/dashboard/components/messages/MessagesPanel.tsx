import './messages.css';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMessages, type Conversation, type Message } from '@/hooks/useMessages';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Face, Item } from '@/components/app/ui';
import { calendarDaysUntil } from '@/lib/opportunityDate';
import { isoOf } from '@/lib/week';

/**
 * Mensajes: la lista y, al tocar una, la conversación a pantalla completa. La
 * que está abierta va en la dirección (?con=), así el botón de atrás del móvil
 * vuelve a la lista. En el ordenador se ven las dos a la vez.
 */
export default function MessagesPanel({ currentUserId }: { currentUserId: string }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const con = params.get('con');
  const m = useMessages(currentUserId);
  const { selectConversation, conversations, activeConvoId } = m;
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const active = conversations.find((c) => c.id === con) || null;
  const found = !!active;

  useEffect(() => { if (con && found && activeConvoId !== con) selectConversation(con); }, [con, found, activeConvoId, selectConversation]);

  const show = (id: string | null) => {
    const p = new URLSearchParams(params);
    if (id) p.set('con', id); else p.delete('con');
    setParams(p);
  };
  const dayOf = (iso: string) => {
    const n = calendarDaysUntil(isoOf(new Date(iso))) ?? -99;
    return n === 0 ? t('msg_today') : n === -1 ? t('msg_yesterday') : new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  };
  const hourOf = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

  if (m.conversationsError) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={() => void m.loadConversations()} />;
  if (m.loadingConvos && !conversations.length) return <ShellLoading />;
  if (!conversations.length) return <Empty icon="ri-chat-3-line" title={t('msg_empty_title')} text={t('msg_empty_desc')} />;

  return (
    <div className="ms">
      <div className="ap-list">
        {conversations.map((c) => {
          const day = dayOf(c.last_message_at);
          return (
            <Item key={c.id} lead={<Face name={c.other_user.full_name} src={c.other_user.avatar_url} />} label={c.other_user.full_name || t('msg_user_fallback')}
              hint={<span className="ms-last">{c.last_message || t(`msg_type_${c.other_user.user_type}`, { defaultValue: '' })}</span>}
              value={day === t('msg_today') ? hourOf(c.last_message_at) : day} badge={c.unread_count} onClick={() => show(c.id)} />
          );
        })}
      </div>
      {active ? (
        <Chat key={active.id} convo={active} me={currentUserId} messages={activeConvoId === active.id ? m.messages : []} loading={m.loadingMessages} failed={m.messagesError} sending={m.sending}
          onRetry={() => void m.loadMessages(active.id)} onSend={m.sendMessage} onBack={() => show(null)} dayOf={dayOf} hourOf={hourOf} />
      ) : <div className="ms-none"><Empty icon="ri-chat-3-line" title={t('msg_select_title')} text={t('msg_select_desc')} /></div>}
    </div>
  );
}

function Chat({ convo, me, messages, loading, failed, sending, onRetry, onSend, onBack, dayOf, hourOf }: {
  convo: Conversation; me: string; messages: Message[]; loading: boolean; failed: boolean; sending: boolean;
  onRetry: () => void; onSend: (text: string) => Promise<boolean>; onBack: () => void; dayOf: (iso: string) => string; hourOf: (iso: string) => string;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const name = convo.other_user.full_name || t('msg_user_fallback');

  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [messages.length]);
  // El campo crece con el texto, hasta unas cinco líneas.
  useEffect(() => { const el = input.current; if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 132)}px`; } }, [text]);

  const send = async () => {
    const now = text;
    if (!now.trim() || sending) return;
    setBad(false);
    if (await onSend(now)) setText((v) => (v === now ? '' : v)); else setBad(true);
  };

  return (
    <section className="ms-chat" aria-label={name}>
      <header>
        <button type="button" className="ap-icon ms-back" aria-label={t('ap_back')} onClick={onBack}><i aria-hidden className="ri-arrow-left-line" /></button>
        <Face name={name} src={convo.other_user.avatar_url} />
        <p><b>{name}</b><small>{t(`msg_type_${convo.other_user.user_type}`, { defaultValue: '' })}</small></p>
      </header>
      <div className="ms-box" ref={box} aria-live="polite">
        {failed && <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={onRetry} />}
        {!failed && !loading && messages.length === 0 && <p className="ap-sub text-center m-auto">{t('ap_ms_first', { name: name.split(' ')[0] })}</p>}
        {!failed && messages.map((x, i) => {
          const day = dayOf(x.created_at);
          return (
            <div key={x.id} className="contents">
              {(i === 0 || dayOf(messages[i - 1].created_at) !== day) && <p className="ms-day">{day}</p>}
              <p className="ms-msg" data-mine={x.sender_id === me || undefined}>{x.content}<small>{hourOf(x.created_at)}</small></p>
            </div>
          );
        })}
      </div>
      {bad && <p role="alert" className="ms-bad">{t('msg_send_failed')}</p>}
      <form onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <textarea ref={input} className="ap-input" rows={1} value={text} aria-label={t('msg_text_label')} placeholder={t('ap_ms_ph')} maxLength={2000} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); void send(); } }} />
        <button type="submit" className="rk-cta" aria-label={t('ap_of_send')} disabled={sending || !text.trim()}><i aria-hidden className="ri-send-plane-fill" /></button>
      </form>
    </section>
  );
}
