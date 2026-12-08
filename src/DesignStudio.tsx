import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  BarChart3, Bell, Check, ChefHat, ChevronDown, ChevronLeft, Clock3,
  Download, Eye, EyeOff, Grid2X2, House, Menu, Moon, PackagePlus,
  Palette, RotateCcw, Save, Settings2, ShoppingBag, Smartphone, Store,
  Sun, Type, Upload, Utensils
} from 'lucide-react';
import './design-studio.css';

type Part = {
  label: string;
  text: string;
  background: string;
  color: string;
  border: string;
  width: number;
  height: number;
  radius: number;
  fontSize: number;
  padding: number;
  weight: number;
  visible: boolean;
  imageUrl?: string;
};
type Design = { version: 1; theme: 'light' | 'dark'; parts: Record<string, Part>; layout?: { statsColumns: number; gap: number; order: string[] } };

const STORAGE_KEY = 'teamone-design-studio-v1';
const layoutDefaults = { statsColumns: 2, gap: 9, order: ['header', 'identity', 'stats', 'recent'] as string[] };
const defaults: Design = {
  version: 1,
  theme: 'light',
  parts: {
    header: { label: 'الشريط العلوي', text: 'TEAM ONE', background: '#061b2c', color: '#ffffff', border: '#061b2c', width: 100, height: 112, radius: 17, fontSize: 21, padding: 12, weight: 900, visible: true },
    logo: { label: 'شعار التطبيق', text: 'TEAM ONE', background: '#061b2c', color: '#ed2638', border: '#061b2c', width: 42, height: 82, radius: 12, fontSize: 22, padding: 4, weight: 900, visible: true },
    identity: { label: 'بطاقة الترحيب', text: '', background: '#ffffff', color: '#101b2a', border: '#e1e5eb', width: 100, height: 105, radius: 24, fontSize: 20, padding: 16, weight: 800, visible: true },
    welcomeCaption: { label: 'عبارة الترحيب', text: 'مرحباً بك في', background: 'transparent', color: '#7a828d', border: 'transparent', width: 100, height: 0, radius: 0, fontSize: 17, padding: 0, weight: 600, visible: true },
    restaurantName: { label: 'اسم المطعم', text: 'اسم المطعم', background: 'transparent', color: '#111c2b', border: 'transparent', width: 100, height: 0, radius: 0, fontSize: 29, padding: 0, weight: 900, visible: true },
    storeIcon: { label: 'أيقونة المطعم', text: '', background: '#f0f2f5', color: '#0b2a49', border: '#f0f2f5', width: 20, height: 84, radius: 50, fontSize: 30, padding: 12, weight: 800, visible: true },
    statOrders: { label: 'بطاقة طلب اليوم', text: '7|طلب اليوم', background: '#eef7ff', color: '#111c2b', border: '#dcecfb', width: 100, height: 112, radius: 22, fontSize: 20, padding: 10, weight: 900, visible: true },
    statCompleted: { label: 'بطاقة تم التوصيل', text: '3|تم التوصيل', background: '#edf8f2', color: '#111c2b', border: '#d9eee3', width: 100, height: 112, radius: 22, fontSize: 20, padding: 10, weight: 900, visible: true },
    statActive: { label: 'بطاقة قيد التوصيل', text: '1|قيد التوصيل', background: '#fff8eb', color: '#111c2b', border: '#f3e8ce', width: 100, height: 112, radius: 22, fontSize: 20, padding: 10, weight: 900, visible: true },
    statGrowth: { label: 'بطاقة نمو المبيعات', text: '+58%|نمو المبيعات', background: '#f5effb', color: '#111c2b', border: '#e9def6', width: 100, height: 112, radius: 22, fontSize: 20, padding: 10, weight: 900, visible: true },
    recentHeading: { label: 'عنوان أحدث الطلبات', text: 'أحدث الطلبات', background: 'transparent', color: '#111c2b', border: 'transparent', width: 100, height: 0, radius: 0, fontSize: 25, padding: 0, weight: 900, visible: true },
    recentCaption: { label: 'وصف قسم الطلبات', text: 'حركة التوصيل', background: 'transparent', color: '#7d8792', border: 'transparent', width: 100, height: 0, radius: 0, fontSize: 13, padding: 0, weight: 600, visible: true },
    orderRow: { label: 'بطاقة الطلب', text: '#44|قبل 2 ساعة · برغل لحم|السائق وافق', background: '#ffffff', color: '#111c2b', border: '#e3e6eb', width: 100, height: 78, radius: 19, fontSize: 17, padding: 10, weight: 800, visible: true },
    bottomNav: { label: 'شريط التنقل السفلي', text: 'الرئيسية،طلب جديد،الطلبات الجارية،الإشعارات،المزيد', background: '#ffffff', color: '#7d8792', border: '#e4e7ec', width: 100, height: 76, radius: 0, fontSize: 11, padding: 8, weight: 800, visible: true }
  }
};

const componentKeys = Object.keys(defaults.parts);
const cloneDefaults = (): Design => JSON.parse(JSON.stringify(defaults)) as Design;
function loadDesign(): Design {
  try {
    const shared = new URLSearchParams(window.location.hash.slice(1)).get('design');
    if (shared) { const decoded = JSON.parse(decodeURIComponent(shared)) as Design; if (decoded?.version === 1 && decoded.parts) return { ...cloneDefaults(), ...decoded, layout: { ...layoutDefaults, ...(decoded.layout || {}) } }; }
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return cloneDefaults();
    const parsed = JSON.parse(stored) as Design;
    if (parsed?.version !== 1 || !parsed.parts) return cloneDefaults();
    const base = cloneDefaults();
    for (const key of componentKeys) {
      if (parsed.parts[key]) base.parts[key] = { ...base.parts[key], ...parsed.parts[key] };
    }
    base.theme = parsed.theme === 'dark' ? 'dark' : 'light';
    base.layout = { ...layoutDefaults, ...(parsed.layout || {}) };
    return base;
  } catch {
    return cloneDefaults();
  }
}

export default function DesignStudio() {
  const [design, setDesign] = useState<Design>(loadDesign);
  const [selected, setSelected] = useState('header');
  const [saved, setSaved] = useState(true);
  const [notice, setNotice] = useState('كل تغييراتك تُحفظ تلقائياً على هذا الهاتف.');
  const importRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const dragPartRef = useRef<string | null>(null);
  const active = design.parts[selected] || design.parts.header;
  const parts = useMemo(() => componentKeys.map(key => [key, design.parts[key]] as const), [design]);

  useEffect(() => {
    setSaved(false);
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
        setSaved(true);
      } catch {
        setNotice('مساحة الحفظ ممتلئة. صدّر ملف التصميم للاحتفاظ بنسخة.');
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [design]);

  const patchPart = (patch: Partial<Part>) => {
    setDesign(current => ({ ...current, parts: { ...current.parts, [selected]: { ...current.parts[selected], ...patch } } }));
  };
  const selectPart = (key: string) => {
    setSelected(key);
    setNotice('تم تحديد: ' + design.parts[key].label);
  };
  const styleFor = (key: string): CSSProperties => {
    const p = design.parts[key];
    return {
      background: p.background,
      backgroundImage: p.imageUrl ? 'url("' + p.imageUrl + '")' : undefined,
      backgroundSize: p.imageUrl ? 'cover' : undefined,
      backgroundPosition: p.imageUrl ? 'center' : undefined,
      color: p.color,
      borderColor: p.border,
      width: p.width + '%',
      minHeight: p.height > 0 ? p.height : undefined,
      height: p.height > 0 ? p.height : undefined,
      borderRadius: p.radius,
      padding: p.padding,
      fontSize: p.fontSize,
      fontWeight: p.weight
    };
  };
  const visibility = (key: string) => design.parts[key].visible;
  const moveSection = (target: string) => {
    const from = dragPartRef.current;
    if (!from || from === target) return;
    setDesign(current => {
      const order = [...(current.layout?.order || layoutDefaults.order)];
      const a = order.indexOf(from), b = order.indexOf(target);
      if (a < 0 || b < 0) return current;
      order.splice(a, 1); order.splice(b, 0, from);
      return { ...current, layout: { ...(current.layout || layoutDefaults), order } };
    });
    dragPartRef.current = null;
    setNotice('تم تغيير ترتيب الأقسام.');
  };
  const uploadImage = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) { setNotice('اختر صورة صالحة لا يتجاوز حجمها 8 ميغابايت.'); return; }
    const url = (import.meta as any).env.VITE_SUPABASE_URL as string | undefined;
    const key = ((import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY || (import.meta as any).env.VITE_SUPABASE_ANON_KEY) as string | undefined;
    if (!url || !key) { setNotice('إعدادات Supabase غير متاحة في نسخة الاستوديو.'); return; }
    try {
      const client = createClient(url, key);
      const ext = file.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '') || 'jpg';
      const path = 'design-studio/' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext;
      const { error } = await client.storage.from('restaurant-uploads').upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = client.storage.from('restaurant-uploads').getPublicUrl(path);
      patchPart({ imageUrl: data.publicUrl });
      setNotice('تم رفع الصورة إلى تخزين صور المطعم.');
    } catch (error) { setNotice('تعذر رفع الصورة: ' + (error instanceof Error ? error.message : 'تحقق من صلاحيات التخزين.')); }
    if (imageRef.current) imageRef.current.value = '';
  };
  const createShareLink = async () => {
    const link = window.location.origin + window.location.pathname + '#design=' + encodeURIComponent(JSON.stringify(design));
    try { await navigator.clipboard.writeText(link); setNotice('تم إنشاء رابط التصميم ونسخه.'); }
    catch { window.prompt('انسخ رابط التصميم:', link); setNotice('تم إنشاء رابط مشاركة التصميم.'); }
  };

  const downloadDesign = async () => {
    const payload = { ...design, exportedAt: new Date().toISOString(), app: 'Team One Design Studio' };
    const json = JSON.stringify(payload, null, 2);
    const fileName = 'team-one-home-design.json';

    // Native Android: write a real JSON file, then open the Android share sheet.
    try {
      const saved = await Filesystem.writeFile({
        path: fileName,
        data: json,
        directory: Directory.Cache,
        recursive: true
      });
      try {
        await Share.share({
          title: 'تصميم واجهة المطعم',
          text: 'ملف التصميم الذي عدّلته في Team One Design Studio',
          files: [saved.uri],
          dialogTitle: 'إرسال ملف التصميم'
        });
        setNotice('تم فتح نافذة المشاركة. اختر ChatGPT وأرسل ملف team-one-home-design.json.');
      } catch {
        setNotice('تم إنشاء ملف التصميم داخل التطبيق، لكن أُغلقت نافذة المشاركة. اضغط تصدير مرة أخرى واختر ChatGPT.');
      }
      return;
    } catch {
      // Browser fallback below.
    }

    // Browser fallback: use native file sharing when available.
    try {
      const file = new File([json], fileName, { type: 'application/json' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: 'تصميم واجهة المطعم', text: 'ملف التصميم الذي عدّلته في Team One Design Studio', files: [file] });
        setNotice('تم فتح مشاركة ملف التصميم. أرسله إلى المحادثة عند الانتهاء.');
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        setNotice('تم إلغاء المشاركة. ملف التصميم ما زال محفوظاً مؤقتاً داخل التطبيق.');
        return;
      }
    }

    // Last-resort fallback: copy the complete JSON so the user can paste it into chat.
    try {
      await navigator.clipboard.writeText(json);
      setNotice('تعذر فتح تنزيل الملف على هذا الجهاز، لذلك نُسخ التصميم كاملاً. الصقه هنا في المحادثة.');
      return;
    } catch {
      // Continue to standard browser download.
    }

    const url = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    setNotice('تم تجهيز ملف التصميم. إذا لم يبدأ التنزيل، افتح التطبيق من المتصفح ثم اضغط تصدير.');
  };
  const importDesign = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Design;
        if (parsed?.version !== 1 || !parsed.parts) throw new Error('ملف غير صالح');
        const base = cloneDefaults();
        for (const key of componentKeys) if (parsed.parts[key]) base.parts[key] = { ...base.parts[key], ...parsed.parts[key] };
        base.theme = parsed.theme === 'dark' ? 'dark' : 'light';
        base.layout = { ...layoutDefaults, ...(parsed.layout || {}) };
        setDesign(base);
        setNotice('تم استيراد التصميم بنجاح.');
      } catch {
        setNotice('تعذر قراءة الملف. اختر ملف team-one-home-design.json صالحاً.');
      }
    };
    reader.readAsText(file);
    if (importRef.current) importRef.current.value = '';
  };
  const reset = () => {
    setDesign(cloneDefaults());
    setSelected('header');
    setNotice('تمت إعادة التصميم إلى الإعدادات الابتدائية.');
  };
  const orderParts = (design.parts.orderRow.text || '').split('|');
  const statKeys = ['statOrders', 'statCompleted', 'statActive', 'statGrowth'];

  return (
    <main className={'studio-root ' + (design.theme === 'dark' ? 'studio-dark' : 'studio-light')} dir="rtl">
      <header className="studio-toolbar">
        <div className="studio-brand"><span className="studio-brand-mark">T1</span><div><b>TEAM ONE</b><small>DESIGN STUDIO</small></div></div>
        <div className="studio-toolbar-actions">
          <span className="studio-save-state">{saved ? <Check size={14}/> : <Save size={14}/>} {saved ? 'محفوظ' : 'يحفظ…'}</span>
          <button type="button" className="studio-icon-button" onClick={() => setDesign(d => ({ ...d, theme: d.theme === 'light' ? 'dark' : 'light' }))} title="تبديل المظهر">{design.theme === 'light' ? <Moon/> : <Sun/>}</button>
          <button type="button" className="studio-icon-button" onClick={reset} title="إعادة ضبط"><RotateCcw/></button>
        </div>
      </header>
      <div className="studio-intro"><div><span>محرر مستقل يعمل على هاتفك</span><h1>صمّم واجهتك بنفسك</h1><p>اضغط على أي جزء في المعاينة، ثم غيّر النص والحجم والألوان من لوحة الخصائص.</p></div></div>
      <section className="studio-workspace">
        <div className="studio-preview-column">
          <div className="studio-preview-heading"><b><Smartphone size={17}/> معاينة الهاتف</b><span>{design.theme === 'light' ? 'الوضع النهاري' : 'الوضع الليلي'}</span></div>
          <div className="studio-device">
            <div className="studio-device-status"><span>9:41</span><span>▮▮▮　◉　▰</span></div>
            <div className="studio-screen" style={{ background: design.theme === 'dark' ? '#081421' : '#f4f5f7' }}>
              {visibility('header') && <section draggable onDragStart={() => { dragPartRef.current = 'header'; }} onDragOver={e => e.preventDefault()} onDrop={() => moveSection('header')} className={'studio-header studio-selectable ' + (selected === 'header' ? 'is-selected' : '')} style={styleFor('header')} onClick={() => selectPart('header')}>
                <button type="button" aria-label="القائمة"><Menu size={25}/></button>
                {visibility('logo') && <div className={'studio-logo studio-selectable ' + (selected === 'logo' ? 'is-selected' : '')} style={styleFor('logo')} onClick={e => { e.stopPropagation(); selectPart('logo'); }}><ChefHat size={52}/><b>{design.parts.logo.text}</b></div>}
                <button type="button" aria-label="الإشعارات"><Bell size={25}/><i>1</i></button>
              </section>}
              {visibility('identity') && <section draggable onDragStart={() => { dragPartRef.current = 'identity'; }} onDragOver={e => e.preventDefault()} onDrop={() => moveSection('identity')} className={'studio-identity studio-selectable ' + (selected === 'identity' ? 'is-selected' : '')} style={styleFor('identity')} onClick={() => selectPart('identity')}>
                {visibility('storeIcon') && <span className={'studio-store-icon studio-selectable ' + (selected === 'storeIcon' ? 'is-selected' : '')} style={styleFor('storeIcon')} onClick={e => { e.stopPropagation(); selectPart('storeIcon'); }}><Store size={32}/></span>}
                <div className="studio-welcome-copy">
                  {visibility('welcomeCaption') && <small className={'studio-selectable ' + (selected === 'welcomeCaption' ? 'is-selected' : '')} style={styleFor('welcomeCaption')} onClick={e => { e.stopPropagation(); selectPart('welcomeCaption'); }}>{design.parts.welcomeCaption.text}</small>}
                  {visibility('restaurantName') && <b className={'studio-selectable ' + (selected === 'restaurantName' ? 'is-selected' : '')} style={styleFor('restaurantName')} onClick={e => { e.stopPropagation(); selectPart('restaurantName'); }}>{design.parts.restaurantName.text}</b>}
                </div>
              </section>}
              <section draggable onDragStart={() => { dragPartRef.current = 'stats'; }} onDragOver={e => e.preventDefault()} onDrop={() => moveSection('stats')} className="studio-stats-grid" style={{ gridTemplateColumns: 'repeat(' + (design.layout?.statsColumns || 2) + ',minmax(0,1fr))', gap: design.layout?.gap ?? 9, order: design.layout?.order.indexOf('stats') ?? 2 }}>
                {statKeys.map(key => {
                  if (!visibility(key)) return null;
                  const [value, label] = design.parts[key].text.split('|');
                  return <button key={key} type="button" className={'studio-stat studio-selectable ' + (selected === key ? 'is-selected' : '')} style={styleFor(key)} onClick={() => selectPart(key)}>
                    <span className="studio-stat-icon" style={{ color: design.parts[key].color, background: design.theme === 'light' ? '#ffffff9c' : '#ffffff17' }}>{key === 'statOrders' ? <PackagePlus/> : key === 'statCompleted' ? <Check/> : key === 'statActive' ? <Clock3/> : <BarChart3/>}</span>
                    <b>{value}</b><small>{label}</small>
                  </button>;
                })}
              </section>
              <section draggable onDragStart={() => { dragPartRef.current = 'recent'; }} onDragOver={e => e.preventDefault()} onDrop={() => moveSection('recent')} className="studio-recent" style={{ order: design.layout?.order.indexOf('recent') ?? 3 }}>
                <div className="studio-recent-heading">
                  <div>
                    {visibility('recentCaption') && <small className={'studio-selectable ' + (selected === 'recentCaption' ? 'is-selected' : '')} style={styleFor('recentCaption')} onClick={() => selectPart('recentCaption')}>{design.parts.recentCaption.text}</small>}
                    {visibility('recentHeading') && <b className={'studio-selectable ' + (selected === 'recentHeading' ? 'is-selected' : '')} style={styleFor('recentHeading')} onClick={() => selectPart('recentHeading')}>{design.parts.recentHeading.text}</b>}
                  </div>
                  <button type="button">عرض الكل <ChevronLeft size={15}/></button>
                </div>
                {visibility('orderRow') && [0, 1, 2].map((_, i) => <div key={i} className={'studio-order-row studio-selectable ' + (selected === 'orderRow' ? 'is-selected' : '')} style={styleFor('orderRow')} onClick={() => selectPart('orderRow')}>
                  <span className="studio-order-image"><ShoppingBag size={26}/></span>
                  <div><b>{orderParts[0] || '#44'}</b><small>{orderParts[1] || 'طلب توصيل'}</small></div>
                  <i>{orderParts[2] || 'قيد المتابعة'}</i>
                </div>)}
              </section>
              {visibility('bottomNav') && <nav className={'studio-bottom-nav studio-selectable ' + (selected === 'bottomNav' ? 'is-selected' : '')} style={styleFor('bottomNav')} onClick={() => selectPart('bottomNav')}>
                {design.parts.bottomNav.text.split(',').map((label, i) => {
                  const icons = [<House/>, <Utensils/>, <PackagePlus/>, <Bell/>, <Menu/>];
                  return <span key={i} className={i === 0 ? 'active' : ''}>{icons[i] || <Grid2X2/>}<b>{label.trim()}</b></span>;
                })}
              </nav>}
            </div>
          </div>
          <p className="studio-hint"><Eye size={14}/> اضغط على العنصر داخل المعاينة لتحديده.</p>
        </div>
        <div className="studio-controls">
          <div className="studio-panel-title"><Settings2 size={19}/><div><b>خصائص العنصر</b><small>{active.label}</small></div></div>
          <label className="studio-field-label">العنصر المحدد</label>
          <div className="studio-select-wrap"><select value={selected} onChange={e => selectPart(e.target.value)}>{parts.map(([key, part]) => <option value={key} key={key}>{part.label}</option>)}</select><ChevronDown size={17}/></div>
          <div className="studio-control-group">
            <div className="studio-group-heading"><Type size={16}/> النص والظهور</div>
            {selected.startsWith('stat') ? <div className="studio-split-text">
              <label>الرقم أو النسبة<input value={active.text.split('|')[0] || ''} onChange={e => patchPart({ text: e.target.value + '|' + (active.text.split('|')[1] || '') })}/></label>
              <label>عنوان البطاقة<input value={active.text.split('|').slice(1).join('|')} onChange={e => patchPart({ text: (active.text.split('|')[0] || '') + '|' + e.target.value })}/></label>
            </div> : selected === 'orderRow' ? <div className="studio-split-text">
              <label>رقم الطلب<input value={active.text.split('|')[0] || ''} onChange={e => patchPart({ text: [e.target.value, active.text.split('|')[1] || '', active.text.split('|')[2] || ''].join('|') })}/></label>
              <label>تفاصيل الطلب<input value={active.text.split('|')[1] || ''} onChange={e => patchPart({ text: [active.text.split('|')[0] || '', e.target.value, active.text.split('|')[2] || ''].join('|') })}/></label>
              <label>حالة الطلب<input value={active.text.split('|')[2] || ''} onChange={e => patchPart({ text: [active.text.split('|')[0] || '', active.text.split('|')[1] || '', e.target.value].join('|') })}/></label>
            </div> : active.text !== '' && <textarea value={active.text} rows={2} onChange={e => patchPart({ text: e.target.value })} placeholder="اكتب النص الذي تريده"/>}
            {selected === 'bottomNav' && <small className="studio-field-help">اكتب أسماء الأزرار بالترتيب، وافصل بينها بفاصلة.</small>}
            <label className="studio-toggle"><span>{active.visible ? <Eye size={16}/> : <EyeOff size={16}/>} إظهار العنصر</span><input type="checkbox" checked={active.visible} onChange={e => patchPart({ visible: e.target.checked })}/></label>
          </div>
          <div className="studio-control-group">
            <div className="studio-group-heading"><Upload size={16}/> الصور</div>
            <button type="button" className="studio-upload-image" onClick={() => imageRef.current?.click()}><Upload size={15}/> إضافة صورة من الهاتف</button>
            <input ref={imageRef} type="file" accept="image/*" hidden onChange={e => void uploadImage(e.target.files?.[0])}/>
            {active.imageUrl && <><img className="studio-image-preview" src={active.imageUrl} alt="معاينة الصورة"/><button type="button" className="studio-remove-image" onClick={() => patchPart({ imageUrl: undefined })}>إزالة الصورة</button></>}
          </div>
          <div className="studio-control-group">
            <div className="studio-group-heading"><Grid2X2 size={16}/> تقسيم الشاشة بالسحب</div>
            <label className="studio-field-label">أعمدة بطاقات الإحصائيات</label>
            <div className="studio-layout-buttons"><button type="button" className={(design.layout?.statsColumns || 2) === 1 ? 'active' : ''} onClick={() => setDesign(d => ({ ...d, layout: { ...(d.layout || layoutDefaults), statsColumns: 1 } }))}>عمود واحد</button><button type="button" className={(design.layout?.statsColumns || 2) === 2 ? 'active' : ''} onClick={() => setDesign(d => ({ ...d, layout: { ...(d.layout || layoutDefaults), statsColumns: 2 } }))}>عمودان</button></div>
            <RangeControl label="المسافة بين الأقسام" value={design.layout?.gap ?? 9} min={0} max={28} suffix=" px" onChange={v => setDesign(d => ({ ...d, layout: { ...(d.layout || layoutDefaults), gap: v } }))}/>
            <small className="studio-field-help">اسحب قسم الإحصائيات أو أحدث الطلبات لتغيير ترتيبهما.</small>
          </div>
          <div className="studio-control-group">
            <div className="studio-group-heading"><Palette size={16}/> الألوان</div>
            <div className="studio-color-row"><label>الخلفية<input type="color" value={/^#[0-9a-f]{6}$/i.test(active.background) ? active.background : '#ffffff'} onChange={e => patchPart({ background: e.target.value })}/></label><label>لون النص والأيقونة<input type="color" value={/^#[0-9a-f]{6}$/i.test(active.color) ? active.color : '#111111'} onChange={e => patchPart({ color: e.target.value })}/></label><label>الإطار<input type="color" value={/^#[0-9a-f]{6}$/i.test(active.border) ? active.border : '#dddddd'} onChange={e => patchPart({ border: e.target.value })}/></label></div>
          </div>
          <div className="studio-control-group">
            <div className="studio-group-heading"><Settings2 size={16}/> المقاسات والتنسيق</div>
            <RangeControl label="العرض" value={active.width} min={10} max={100} suffix="%" onChange={v => patchPart({ width: v })}/>
            <RangeControl label="الارتفاع" value={active.height} min={0} max={240} suffix=" px" onChange={v => patchPart({ height: v })}/>
            <RangeControl label="حجم الخط" value={active.fontSize} min={8} max={48} suffix=" px" onChange={v => patchPart({ fontSize: v })}/>
            <RangeControl label="استدارة الزوايا" value={active.radius} min={0} max={48} suffix=" px" onChange={v => patchPart({ radius: v })}/>
            <RangeControl label="الحشو الداخلي" value={active.padding} min={0} max={36} suffix=" px" onChange={v => patchPart({ padding: v })}/>
            <RangeControl label="سماكة الخط" value={active.weight} min={400} max={900} step={100} suffix="" onChange={v => patchPart({ weight: v })}/>
          </div>
          <div className="studio-control-actions"><button type="button" onClick={() => patchPart({ ...defaults.parts[selected] })}><RotateCcw size={15}/> إعادة خصائص العنصر</button><button type="button" className="studio-export" onClick={downloadDesign}><Download size={16}/> تصدير التصميم</button></div>
          <div className="studio-file-actions"><button type="button" onClick={() => void createShareLink()}><Smartphone size={15}/> توليد رابط مشاركة التصميم</button><button type="button" onClick={() => importRef.current?.click()}><Upload size={15}/> استيراد تصميم محفوظ</button><input ref={importRef} type="file" accept="application/json,.json" hidden onChange={e => importDesign(e.target.files?.[0])}/></div>
        </div>
      </section>
      <footer className="studio-footer"><span>{saved ? <Check size={14}/> : <Save size={14}/>} {saved ? 'تم الحفظ على هذا الهاتف' : 'جارٍ حفظ التغييرات...'}</span><p>{notice}</p></footer>
    </main>
  );
}

function RangeControl({ label, value, min, max, suffix, step = 1, onChange }: { label: string; value: number; min: number; max: number; suffix: string; step?: number; onChange: (value: number) => void }) {
  return <label className="studio-range"><span>{label}<b>{value}{suffix}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))}/></label>;
}
