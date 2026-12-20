import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { useImageUpload } from '@/hooks/useImageUpload';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import PhotoField from '@/components/app/PhotoField';
import { Empty, Field, Item } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';

type Kind = 'product' | 'service';
interface Entry {
  id?: string; name: string; description: string; category: string; price: string; link: string; image: string | null;
  modality: 'online' | 'presencial' | 'ambos'; location: string;
}

// Productos y servicios son la misma ficha en dos tablas con nombres distintos.
const OF = {
  product: { table: 'brand_products', name: 'name', link: 'external_link', icon: 'ri-shopping-bag-line', folder: '',
    categories: ['Guantes', 'Vendas', 'Bucales', 'Protecciones', 'Ropa deportiva', 'Calzado', 'Sacos y equipamiento', 'Suplementos', 'Accesorios', 'Otros'] },
  service: { table: 'brand_services', name: 'title', link: 'contact_link', icon: 'ri-service-line', folder: '/services',
    categories: ['Patrocinio', 'Management', 'Nutrición', 'Fisioterapia', 'Equipamiento para eventos', 'Otros'] },
} as const;
const EMPTY: Entry = { name: '', description: '', category: '', price: '', link: '', image: null, modality: 'online', location: '' };

/** El catálogo de la marca: la lista y, al tocar algo, su ficha para cambiarla. */
export default function BrandCatalog({ profile, kind, onChanged }: { profile: Profile; kind: Kind; onChanged?: () => void }) {
  const { t } = useTranslation();
  const of = OF[kind];
  const [items, setItems] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [edit, setEdit] = useState<Entry | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.from(of.table).select('*').eq('brand_profile_id', profile.id).order('created_at', { ascending: false });
    if (error) { setFailed(true); return; }
    setItems((data || []).map((r) => ({
      id: r.id, name: r[of.name] || '', description: r.description || '', category: r.category || '', price: r.price || '', link: r[of.link] || '', image: r.image_url || null,
      modality: r.modality || 'online', location: r.location || '',
    })));
  }, [profile.id, of]);
  useEffect(() => { void load(); }, [load]);

  if (failed) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (!items) return <ShellLoading />;
  return (
    <>
      <button type="button" className="rk-cta w-full mb-4" onClick={() => setEdit(EMPTY)}>{t(`ap_ca_add_${kind}`)}</button>
      {items.length === 0 ? <Empty icon={of.icon} title={t(`ap_ca_none_${kind}`)} text={t('ap_ca_none_text')} /> : (
        <div className="ap-list">
          {items.map((x) => <Item key={x.id} lead={x.image ? <img className="ap-thumb" src={x.image} alt="" loading="lazy" /> : undefined} icon={of.icon} label={x.name} hint={x.category} value={x.price || undefined} onClick={() => setEdit(x)} />)}
        </div>
      )}
      {edit && <EntryForm profile={profile} kind={kind} start={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); void load(); onChanged?.(); }} />}
    </>
  );
}

function EntryForm({ profile, kind, start, onClose, onDone }: { profile: Profile; kind: Kind; start: Entry; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const of = OF[kind];
  const [f, setF] = useState(start);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const { uploadImage, deleteImage } = useImageUpload({ bucket: 'brand-assets', folder: profile.id + of.folder });
  const put = (v: Partial<Entry>) => setF((x) => ({ ...x, ...v }));

  const save = async () => {
    setBusy(true);
    const image = file ? await uploadImage(file) : f.image;
    if (file && !image) { setBusy(false); showToast(t('dash_bp_img_error'), 'error'); return; }
    const link = f.link.trim();
    const row = {
      user_id: profile.id, brand_profile_id: profile.id, [of.name]: f.name.trim(), description: f.description.trim() || null, category: f.category || null, price: f.price.trim() || null,
      image_url: image, [of.link]: link ? (/^[a-z]+:/i.test(link) ? link : link.includes('@') ? `mailto:${link}` : `https://${link}`) : null, updated_at: new Date().toISOString(),
      ...(kind === 'service' && { modality: f.modality, location: f.modality === 'online' ? null : f.location.trim() || null }),
    };
    const { error } = f.id ? await supabase.from(of.table).update(row).eq('id', f.id) : await supabase.from(of.table).insert(row);
    setBusy(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    if (f.id && start.image && start.image !== image) void deleteImage(start.image);
    showToast(t('ap_ca_saved'));
    onDone();
  };
  const remove = async () => {
    if (!window.confirm(t('ap_delete_ask', { what: start.name }))) return;
    const { error } = await supabase.from(of.table).delete().eq('id', start.id!);
    if (error) { showToast(t('error_save'), 'error'); return; }
    if (start.image) void deleteImage(start.image);
    onDone();
  };

  return (
    <BottomSheet open onClose={onClose} title={f.id ? start.name : t(`ap_ca_add_${kind}`)}
      footer={<button type="button" className="rk-cta w-full" disabled={busy || !f.name.trim()} onClick={save}>{t(busy ? 'mc_saving' : 'mc_save')}</button>}>
      <div className="space-y-5">
        <PhotoField label={t('ap_ca_photo')} url={f.image} file={file} onFile={setFile} onClear={() => { setFile(null); put({ image: null }); }} />
        <Field label={t('ap_ca_name')}><input className="ap-input" value={f.name} maxLength={120} placeholder={t(`ap_ca_name_ph_${kind}`)} onChange={(e) => put({ name: e.target.value })} /></Field>
        <Field label={t('ap_ca_price')}><input className="ap-input" value={f.price} maxLength={40} placeholder="49,99 €" onChange={(e) => put({ price: e.target.value })} /></Field>
        <Field label={t(`ap_ca_link_${kind}`)}><input className="ap-input" inputMode="url" autoCapitalize="none" value={f.link} placeholder="https://" onChange={(e) => put({ link: e.target.value })} /></Field>
        <details className="ap-fold" open={!!f.id}>
          <summary>{t('ap_more_data')}</summary>
          <div className="space-y-5 pt-2">
            <Field label={t('dash_bp_category')}>
              <select className="ap-input" value={f.category} onChange={(e) => put({ category: e.target.value })}>
                <option value="">{t('ap_ca_no_category')}</option>
                {[...new Set([...of.categories, f.category].filter(Boolean))].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            {kind === 'service' && (
              <div>
                <p className="ap-legend">{t('dash_bs_modality')}</p>
                <div className="ap-chips">{(['online', 'presencial', 'ambos'] as const).map((m) => <button key={m} type="button" aria-pressed={f.modality === m} onClick={() => put({ modality: m })}>{t(`dash_bs_mod_${m}`)}</button>)}</div>
              </div>
            )}
            {kind === 'service' && f.modality !== 'online' && <Field label={t('ap_of_where')}><input className="ap-input" value={f.location} maxLength={80} placeholder="Madrid" onChange={(e) => put({ location: e.target.value })} /></Field>}
            <Field label={t('ap_of_desc')}><textarea className="ap-input" rows={4} maxLength={500} value={f.description} onChange={(e) => put({ description: e.target.value })} /></Field>
          </div>
        </details>
        {f.id && <button type="button" className="rk-nav-btn w-full" onClick={remove}>{t('ap_delete')}</button>}
      </div>
    </BottomSheet>
  );
}
