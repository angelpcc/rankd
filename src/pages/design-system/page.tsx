import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Input, Badge, Modal, EmptyState } from '@/design-system';
import GreetingLine from '@/pages/mi-esquina/components/GreetingLine';
import HubTabs from '@/pages/mi-esquina/components/HubTabs';
export default function DesignSystemPage() {
  const { t, i18n } = useTranslation();
  const [open,setOpen] = useState(false), [nested,setNested] = useState(false);
  const [active,setActive] = useState('agenda'), [valid,setValid] = useState(false);
  return <main className="max-w-5xl mx-auto px-5 py-10 space-y-8">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-semibold">RANKD · {t('ui_catalog')}</h1><p className="mt-3 text-zinc-400">{t('ui_catalog_note')}</p></div><Button variant="ghost" onClick={()=>i18n.changeLanguage(i18n.language.startsWith('es')?'en':'es')}>ES / EN</Button></header>
    <GreetingLine name="Alex" streak={5} totalSessions={20} isHobby={false} />
    <HubTabs active={active} onChange={setActive} tabs={[{id:'agenda',labelKey:'nav_home',icon:'ri-calendar-line'},{id:'ring',labelKey:'nav_directory',icon:'ri-boxing-line'},{id:'nutrition',labelKey:'nav_brands',icon:'ri-store-line'}]} />
    <div className="grid sm:grid-cols-3 gap-4">{(['default','feature','quiet'] as const).map(variant=><Card key={variant} variant={variant}><h2 className="text-lg font-semibold">{variant}</h2><p className="mt-3 text-sm text-zinc-400">{t('ui_catalog_note')}</p></Card>)}</div>
    <Card><div className="flex flex-wrap gap-3">{(['primary','secondary','ghost','danger'] as const).map(variant=><Button key={variant} variant={variant}>{variant}</Button>)}<Button disabled>{t('ui_loading')}</Button><Button loading>{t('ui_loading')}</Button></div></Card>
    <Card><form onSubmit={event=>{event.preventDefault();setValid(true);}} className="space-y-4"><Input label={t('ui_catalog_name')} required hint={t('ui_catalog_hint')} autoComplete="off" /><Button type="submit">{t('ui_catalog_save')}</Button>{valid&&<p role="status">{t('ui_catalog_success')}</p>}</form></Card>
    <EmptyState icon="ri-calendar-line" title={t('ui_catalog')} description={t('ui_catalog_note')} action={<Button onClick={()=>setOpen(true)}>{t('ui_catalog_open')}</Button>} />
    <Modal open={open} onClose={()=>setOpen(false)} title={t('ui_catalog')} footer={<Button onClick={()=>setOpen(false)}>{t('mc_close')}</Button>}><Input label={t('ui_catalog_name')} /><Button className="mt-4" onClick={()=>setNested(true)}>{t('ui_catalog_nested')}</Button><Modal open={nested} onClose={()=>setNested(false)} title={t('ui_catalog_nested')}><p>{t('ui_catalog_note')}</p></Modal></Modal>
  </main>;
}
