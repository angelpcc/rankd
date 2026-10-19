import { useTranslation } from 'react-i18next';
import Button from './Button';
/** A failed read must never masquerade as an empty directory. */
export default function ReadFailure({ onRetry, descriptionKey = 'rf_read_error_description' }: { onRetry: () => void; descriptionKey?: string }) {
  const { t } = useTranslation();
  return <section role="alert" className="rk-card p-6 sm:p-10 text-center">
    <i className="ri-wifi-off-line text-3xl text-amber-200" aria-hidden />
    <h2 className="text-xl text-white font-semibold mt-4">{t('rf_read_error')}</h2>
    <p className="text-sm text-zinc-400 leading-relaxed mt-3 mb-6 max-w-md mx-auto">{t(descriptionKey)}</p>
    <Button onClick={onRetry} iconLeft="ri-refresh-line">{t('daily_retry')}</Button>
  </section>;
}
