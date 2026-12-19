import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Message, Conversation } from '@/hooks/useMessages';
import { initialsOf } from '@/lib/initials';

interface Props {
  conversation: Conversation;
  messages: Message[];
  loading: boolean;
  sending: boolean;
  currentUserId: string;
  onSend: (content: string) => Promise<boolean>;
}

function formatMsgTime(dateStr: string, locale: string): string {
  return new Date(dateStr).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

function formatDateSeparator(dateStr: string, t: TFunction, locale: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return t('msg_today');
  if (diffDays === 1) return t('msg_yesterday');
  return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
}

const USER_TYPE_LABEL_KEYS: Record<string, string> = {
  fighter: 'msg_type_fighter', brand: 'msg_type_brand', promoter: 'msg_type_promoter',
  gym: 'msg_type_gym', manager: 'msg_type_manager',
};

function isSameDay(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

export default function ChatWindow({ conversation, messages, loading, sending, currentUserId, onSend }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [input, setInput] = useState('');
  const [sendError, setSendError] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const other = conversation.other_user;
  const initials = initialsOf(other.full_name, 'U');

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const text = input;
    setSendError(false);
    const sent = await onSend(text);
    if (sent) setInput(current => current === text ? '' : current);
    else setSendError(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="rs-thread flex flex-col flex-1 min-h-0">
      {sendError && <p role="alert" className="text-sm text-amber-200 p-4 border-b border-white/10">{t('msg_send_failed')}</p>}
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800 flex-shrink-0">
        <div className="relative flex-shrink-0">
          {other.avatar_url ? (
            <img src={other.avatar_url} alt={other.full_name || ''} className="w-10 h-10 rounded-full object-cover object-top" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-600 to-zinc-800 flex items-center justify-center text-white text-sm font-bold">
              {initials}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-white truncate">{other.full_name || t('msg_user_fallback')}</p>
          <p className="text-xs text-zinc-500">
            {USER_TYPE_LABEL_KEYS[other.user_type] ? t(USER_TYPE_LABEL_KEYS[other.user_type]) : t('msg_user_fallback')}
          </p>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-14 h-14 flex items-center justify-center rounded-2xl bg-zinc-800 text-zinc-500 mb-3">
              <i className="ri-chat-smile-2-line text-3xl"></i>
            </div>
            <p className="text-sm font-semibold text-zinc-300">{t('msg_chat_empty_title')}</p>
            <p className="text-xs text-zinc-500 mt-1">{t('msg_chat_empty_desc', { name: other.full_name?.split(' ')[0] || t('msg_this_user') })}</p>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => {
              const isMine = msg.sender_id === currentUserId;
              const prevMsg = messages[idx - 1];
              const showDateSep = !prevMsg || !isSameDay(prevMsg.created_at, msg.created_at);
              const prevSameSender = prevMsg && prevMsg.sender_id === msg.sender_id && !showDateSep;

              return (
                <div key={msg.id}>
                  {showDateSep && (
                    <div className="flex items-center gap-3 my-4">
                      <div className="flex-1 h-px bg-zinc-800"></div>
                      <span className="text-xs text-zinc-500 font-medium px-2">{formatDateSeparator(msg.created_at, t, locale)}</span>
                      <div className="flex-1 h-px bg-zinc-800"></div>
                    </div>
                  )}
                  <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${prevSameSender ? 'mt-0.5' : 'mt-3'}`}>
                    <div className={`min-w-0 max-w-[86%] sm:max-w-[76%] ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
                      <div
                        className={`px-4 py-2.5 text-sm leading-relaxed break-words ${
                          isMine
                            ? 'rs-outgoing text-white rounded-2xl rounded-br-md'
                            : 'bg-zinc-800 text-zinc-100 rounded-2xl rounded-bl-md'
                        }`}
                      >
                        {msg.content}
                      </div>
                      <div className={`flex items-center gap-1 mt-1 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                        <span className="text-xs text-zinc-600">{formatMsgTime(msg.created_at, locale)}</span>
                        {isMine && (
                          <i className={`text-xs ${msg.read_at ? 'ri-check-double-line text-red-400' : 'ri-check-line text-zinc-600'}`}></i>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-zinc-800">
        <div className="rs-write flex items-end gap-2 rounded-xl p-2">
          <textarea
            aria-label={t('msg_text_label')}
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('msg_input_ph', { name: other.full_name?.split(' ')[0] || t('msg_input_name_fallback') })}
            rows={1}
            className="flex-1 min-w-0 px-2 py-2 bg-transparent text-base text-white placeholder-zinc-400 resize-none focus:outline-none max-h-32 leading-relaxed"
            style={{ minHeight: '24px' }}
          />
          <button
            onClick={handleSend}
            aria-label={t('mc_ai_send_btn')}
            disabled={!input.trim() || sending}
            className={`flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl transition-all cursor-pointer ${
              input.trim() && !sending
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
            }`}
          >
            {sending ? (
              <div className="w-4 h-4 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <i className="ri-send-plane-fill text-base"></i>
            )}
          </button>
        </div>
        <p className="text-xs text-zinc-600 mt-1.5 text-center">{t('msg_hint')}</p>
      </div>
    </div>
  );
}
