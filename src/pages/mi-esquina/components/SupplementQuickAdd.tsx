import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ACEPTA_DOCUMENTO, MAX_ADJUNTO_BYTES, mbDe, prepararImagen } from '@/lib/imageInput';
import { ADVISOR_ON } from '@/lib/advisor';
import BottomSheet from '@/components/base/BottomSheet';
import { Field, Stepper } from '@/components/app/ui';
import {
  cargarProductos, guardarProducto, leerEtiqueta, olvidarProducto, type MacrosDosis, type ProductoGuardado,
} from '@/services/labelReader';

// Un batido, con los números de la etiqueta. La primera vez se copian del bote;
// desde la segunda, el bote ya está guardado y solo se dice cuántos cacitos.

interface Props {
  profileId: string;
  /** Texto de partida (lo que ya había escrito), para no perderlo. */
  inicial?: string;
  onAdd: (description: string, macros: { calories: number; protein_g: number; carbs_g: number; fat_g: number }) => void;
  onClose: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const VACIO: MacrosDosis = { calorias: 0, proteina: 0, carbohidratos: 0, grasas: 0 };
const r1 = (x: number) => Math.round(x * 10) / 10;

export default function SupplementQuickAdd({ profileId, inicial, onAdd, onClose, showToast }: Props) {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [guardados, setGuardados] = useState<ProductoGuardado[]>(() => cargarProductos(profileId));
  const [producto, setProducto] = useState(inicial?.trim() || '');
  const [dosisG, setDosisG] = useState(30);
  const [macros, setMacros] = useState<MacrosDosis>(VACIO);
  const [dosis, setDosis] = useState(1);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const usar = (p: ProductoGuardado) => { setProducto(p.producto); setDosisG(p.dosisG); setMacros(p.porDosis); setAviso(null); };

  const elegirFoto = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_ADJUNTO_BYTES) {
      showToast(t('mc_chat_file_too_big', { max: mbDe(MAX_ADJUNTO_BYTES), tam: mbDe(file.size) }), 'error');
      return;
    }
    setLeyendo(true);
    setAviso(null);
    const img = await prepararImagen(file);
    if (!img) { setLeyendo(false); showToast(t('mc_chat_file_failed'), 'error'); return; }
    const { etiqueta, error } = await leerEtiqueta(img.base64, img.mediaType);
    setLeyendo(false);
    if (fileRef.current) fileRef.current.value = '';
    if (!etiqueta) { showToast(error === 'sin_etiqueta' ? t('mc_bat_no_label') : (error || t('mc_bat_read_fail')), 'error'); return; }
    setProducto(etiqueta.producto);
    setDosisG(etiqueta.dosisG);
    setMacros(etiqueta.porDosis);
    setAviso(!etiqueta.leido ? t('mc_bat_estimated') : etiqueta.aviso);
  };

  const total = {
    calories: Math.round(macros.calorias * dosis), protein_g: r1(macros.proteina * dosis),
    carbs_g: r1(macros.carbohidratos * dosis), fat_g: r1(macros.grasas * dosis),
  };
  const hayNumeros = macros.calorias > 0 || macros.proteina > 0;

  const anadir = () => {
    const nombre = producto.trim() || t('mc_bat_default_name');
    guardarProducto(profileId, { producto: nombre, dosisG, porDosis: macros });
    // Cacitos Y gramos: dentro de un mes, con otro bote, "2 cacitos" no dice nada.
    onAdd(`${nombre} (${dosis} ${t(dosis === 1 ? 'mc_bat_scoop' : 'mc_bat_scoops')}, ${r1(dosisG * dosis)} g)`, total);
  };

  const campo = (k: keyof MacrosDosis, label: string) => (
    <Field label={label}>
      <input className="ap-input text-center" style={{ paddingInline: 4 }} inputMode="decimal" value={macros[k] || ''}
        onChange={(e) => setMacros((m) => ({ ...m, [k]: Number(e.target.value.replace(',', '.').replace(/[^\d.]/g, '')) || 0 }))} />
    </Field>
  );

  return (
    <BottomSheet open onClose={onClose} title={t('mc_bat_title')}
      footer={(
        <button type="button" className="rk-cta w-full" disabled={!hayNumeros} onClick={anadir}>
          {hayNumeros ? `${t('mc_bat_add')} · ${total.calories} kcal` : t('mc_bat_add')}
        </button>
      )}>
      <div className="space-y-6">
        {guardados.length > 0 && (
          <div>
            <p className="ap-legend">{t('mc_bat_yours')}</p>
            <div className="ap-list ap-list--raised">
              {guardados.map((p) => (
                <div key={p.producto} className="ap-item" style={{ cursor: 'default' }}>
                  <button type="button" className="ap-item-text text-left cursor-pointer" aria-pressed={producto === p.producto} onClick={() => usar(p)}>
                    <span>{p.producto}</span><small>{Math.round(p.porDosis.calorias)} kcal · {Math.round(p.porDosis.proteina)} g {t('ap_protein').toLowerCase()}</small>
                  </button>
                  {producto === p.producto && hayNumeros && <i aria-hidden className="ri-check-line" />}
                  <button type="button" className="ap-icon" aria-label={t('mc_delete')} onClick={() => { olvidarProducto(profileId, p.producto); setGuardados(cargarProductos(profileId)); }}>
                    <i aria-hidden className="ri-close-line" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <Stepper label={t('mc_bat_how_many')} value={dosis} step={0.5} min={0.5} max={10} onChange={setDosis} />

        <details className="ap-fold" open={guardados.length === 0}>
          <summary>{t('ap_new_tub')}</summary>
          <div className="space-y-5 pt-3">
            <Field label={t('mc_bat_product')}><input className="ap-input" value={producto} onChange={(e) => setProducto(e.target.value)} placeholder={t('mc_bat_product_ph')} /></Field>
            <Stepper label={t('mc_bat_scoop_size')} unit="g" value={dosisG} step={5} min={1} max={500} onChange={setDosisG} />
            <div>
              <p className="ap-sub mb-3">{t('mc_bat_per_scoop', { g: r1(dosisG) })}</p>
              <div className="grid grid-cols-4 gap-2">
                {campo('calorias', 'Kcal')}{campo('proteina', t('ap_protein'))}{campo('carbohidratos', t('ap_carbs'))}{campo('grasas', t('ap_fat'))}
              </div>
            </div>
            <input ref={fileRef} type="file" accept={ACEPTA_DOCUMENTO} hidden onChange={(e) => void elegirFoto(e.target.files?.[0])} />
            <button type="button" className="rk-nav-btn w-full" disabled={leyendo || !ADVISOR_ON} onClick={() => fileRef.current?.click()}>
              <i aria-hidden className="ri-camera-line" />{t(leyendo ? 'mc_bat_reading' : 'mc_bat_read_label')}{!ADVISOR_ON && ` · ${t('ap_soon')}`}
            </button>
            {aviso && <p className="ap-sub">{aviso}</p>}
          </div>
        </details>
      </div>
    </BottomSheet>
  );
}
