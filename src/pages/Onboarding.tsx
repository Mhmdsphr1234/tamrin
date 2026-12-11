import { useState } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../state';
import { Seg } from '../components/ui';
import { equipmentName, levelName } from '../lib/i18n';
import { EQUIPMENT, type Equipment, type Level } from '../lib/types';
import { Logo } from './Home';

export default function Onboarding() {
  const { settings, update, t, lang } = useApp();
  const [name, setName] = useState(settings.name);
  const [level, setLevel] = useState<Level>(settings.level);
  const [eq, setEq] = useState<Equipment[]>(settings.equipment);
  const toggle = (q: Equipment) => setEq((x) => (x.includes(q) ? x.filter((y) => y !== q) : [...x, q]));

  return (
    <div className="shell">
      <main className="main" style={{ paddingBottom: 30 }}>
        <div className="inner" style={{ maxWidth: 520 }}>
          <div style={{ textAlign: 'center', margin: '18px 0 22px' }}>
            <Logo size={72} />
            <h1 className="h1" style={{ marginTop: 14, fontSize: 27 }}>{t('welcome_title')}</h1>
            <p className="muted" style={{ margin: '6px 0 0' }}>{t('welcome_text')}</p>
          </div>
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <span className="label">{t('choose_language')}</span>
              <Seg testid="lang-seg" value={lang} onChange={(v) => update({ lang: v })} options={[{ value: 'fa', label: 'فارسی' }, { value: 'en', label: 'English' }]} />
            </div>
            <div>
              <label className="label" htmlFor="ob-name">{t('your_name')}</label>
              <input id="ob-name" className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
            </div>
            <div>
              <span className="label">{t('your_level')}</span>
              <Seg value={level} onChange={setLevel} options={(['beginner', 'intermediate', 'expert'] as Level[]).map((l) => ({ value: l, label: levelName(l, t) }))} />
            </div>
            <div>
              <span className="label">{t('your_equipment')}</span>
              <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {EQUIPMENT.map((q) => (
                  <button type="button" key={q} className={`chip ${eq.includes(q) ? 'on' : ''}`} onClick={() => toggle(q)}>
                    {eq.includes(q) && <Check size={14} />}
                    {equipmentName(q, t)}
                  </button>
                ))}
              </div>
              <p className="muted small" style={{ margin: '8px 2px 0' }}>{t('your_equipment_hint')}</p>
            </div>
            <button type="button" className="btn btn-primary btn-lg" data-testid="onboard-start" onClick={() => update({ name: name.trim(), level, equipment: eq, onboarded: true })}>
              {t('get_started')}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
