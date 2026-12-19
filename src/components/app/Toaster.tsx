import { useEffect, useState } from 'react';
import { TOAST_EVENT, type ToastType } from './toast';

export default function Toaster() {
  const [item, setItem] = useState<{ msg: string; type: ToastType; n: number } | null>(null);

  useEffect(() => {
    let timer = 0;
    const on = (e: Event) => {
      const { msg, type } = (e as CustomEvent<{ msg: string; type: ToastType }>).detail;
      setItem((p) => ({ msg, type, n: (p?.n ?? 0) + 1 }));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setItem(null), type === 'error' ? 5000 : 3200);
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => { window.removeEventListener(TOAST_EVENT, on); window.clearTimeout(timer); };
  }, []);

  if (!item) return null;
  return (
    <div key={item.n} role={item.type === 'error' ? 'alert' : 'status'} className="ap-toast" data-type={item.type}>
      <i aria-hidden className={item.type === 'error' ? 'ri-error-warning-line' : 'ri-checkbox-circle-fill'} />
      <span>{item.msg}</span>
    </div>
  );
}
