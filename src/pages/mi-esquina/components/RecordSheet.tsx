import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import type { RowsState } from '../lib/useOwnRows';

/** Cargando, sin conexión o aún sin activar: lo mismo en los tres cuadernos del Ring. */
export function RowsGate({ state, icon, onRetry }: { state: Exclude<RowsState, 'ready'>; icon: string; onRetry: () => void }) {
  const { t } = useTranslation();
  if (state === 'loading') return <ShellLoading />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={onRetry} />;
  return <Empty icon={icon} title={t('mc_coming_soon_title')} text={t('mc_coming_soon_desc')} />;
}

/** Ficha de algo ya apuntado: lo que escribiste, y debajo cambiarlo o borrarlo. */
export default function RecordSheet({ title, sub, lines, footer, onClose, onEdit, onDelete }: {
  title: string; sub?: ReactNode; lines: { label?: string; text: string | null | undefined }[]; footer?: ReactNode;
  onClose: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const { t } = useTranslation();
  const shown = lines.filter((l) => l.text);
  return (
    <BottomSheet open onClose={onClose} title={title} footer={footer}>
      {sub && <p className="ap-sub mb-4 first-letter:uppercase">{sub}</p>}
      {shown.length > 0 && (
        <div className="ap-list ap-list--raised">
          {shown.map((l) => <div key={l.label ?? 'txt'} className="rg-line">{l.label && <small>{l.label}</small>}<p>{l.text}</p></div>)}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 mt-4">
        <button type="button" className="rk-nav-btn" onClick={onEdit}>{t('ap_pl_edit')}</button>
        <button type="button" className="rk-nav-btn" onClick={onDelete}>{t('ap_delete')}</button>
      </div>
    </BottomSheet>
  );
}
