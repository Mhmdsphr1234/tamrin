import { useRef, useState } from 'react';
import { Bell, Check, Download, ExternalLink, Code2, Globe, ImageDown, RefreshCw, Smartphone, Trash2, Upload, Volume2 } from 'lucide-react';
import { useApp } from '../state';
import { db } from '../lib/db';
import { clock, digits, equipmentName, levelName, STRINGS } from '../lib/i18n';
import { LIBRARY } from '../lib/library';
import { exportBackup, parseBackup, restoreBackup } from '../lib/backup';
import { weekOrder } from '../lib/dates';
import { EQUIPMENT, type Level, type Reminder } from '../lib/types';
import { cacheAllImages, readFileText, saveTextFile, stamp } from '../services/files';
import { voiceFiles } from '../services/feedback';
import { applyReminders } from '../services/reminders';
import { isNative, NATIVE_BUILD } from '../services/native';
import { APK_URL, checkForUpdate, REPO_URL, WEB_URL, type UpdateInfo } from '../services/updates';
import { speak } from '../services/feedback';
import { confirmDialog, OedCredit, PageHeader, Seg, SettingRow, Stepper, Toggle, VoiceCredit } from '../components/ui';
import { Logo } from './Home';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <div className="section-title"><h2>{title}</h2></div>
      <div className="card">{children}</div>
    </>
  );
}

export default function Settings() {
  const { t, lang, settings: s, update, toast } = useApp();
  const file = useRef<HTMLInputElement>(null);
  const [upd, setUpd] = useState<UpdateInfo | 'checking' | 'failed' | null>(null);
  const [imgProgress, setImgProgress] = useState<string | null>(null);
  const native = isNative() || NATIVE_BUILD;

  const saveReminders = async (rs: Reminder[]) => {
    await update({ reminders: rs });
    const r = await applyReminders(rs, t('reminder_title'), t('reminder_body'));
    if (r === 'denied') toast(t('notif_denied'), 'err');
  };
  const setRem = (id: number, p: Partial<Reminder>) => saveReminders(s.reminders.map((r) => (r.id === id ? { ...r, ...p } : r)));

  const doExport = async () => {
    try {
      const b = await exportBackup(db, __APP_VERSION__, s);
      await saveTextFile(JSON.stringify(b), `tamrin-backup_${stamp()}.json`);
      toast(t('saved'));
    } catch {
      toast(t('error'), 'err');
    }
  };
  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const b = parseBackup(await readFileText(f));
      if (!(await confirmDialog(t('import_confirm')))) return;
      await restoreBackup(db, b);
      await update(b.data.settings);
      await applyReminders(b.data.settings.reminders, t('reminder_title'), t('reminder_body')).catch(() => undefined);
      toast(t('imported'));
    } catch {
      toast(t('bad_backup'), 'err');
    }
  };
  const doReset = async () => {
    if (!(await confirmDialog(t('reset_confirm'), true))) return;
    await db.transaction('rw', [db.programs, db.sessions, db.customExercises, db.kv], async () => {
      await Promise.all([db.programs.clear(), db.sessions.clear(), db.customExercises.clear(), db.kv.clear()]);
    });
    await applyReminders([], '', '').catch(() => undefined);
    window.location.hash = '#/home';
    window.location.reload();
  };
  const doCheck = async () => {
    setUpd('checking');
    try {
      setUpd(await checkForUpdate(__APP_VERSION__, lang));
    } catch {
      setUpd('failed');
    }
  };
  const doImages = async () => {
    const urls = LIBRARY.flatMap((e) => (e.anim ? [...e.frames, e.anim] : e.frames));
    if (lang === 'fa') urls.push(...(await voiceFiles())); // the Persian voice guide, too
    setImgProgress('0%');
    await cacheAllImages(urls, (d, n) => setImgProgress(`${digits(Math.round((d / n) * 100), lang)}٪`.replace('٪', lang === 'fa' ? '٪' : '%')));
    setImgProgress(null);
    toast(t('offline_done'));
  };

  return (
    <div>
      <PageHeader title={t('settings_title')} />
      <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div><span className="label">{t('language')}</span><Seg testid="set-lang" value={lang} onChange={(v) => update({ lang: v })} options={[{ value: 'fa', label: 'فارسی' }, { value: 'en', label: 'English' }]} /></div>
        <div><span className="label">{t('theme')}</span><Seg testid="set-theme" value={s.theme} onChange={(v) => update({ theme: v })} options={[{ value: 'system', label: t('theme_system') }, { value: 'light', label: t('theme_light') }, { value: 'dark', label: t('theme_dark') }]} /></div>
      </div>

      <Section title={t('profile')}>
        <div className="card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><label className="label" htmlFor="s-name">{t('your_name')}</label><input id="s-name" className="input" value={s.name} maxLength={40} onChange={(e) => update({ name: e.target.value })} /></div>
          <div><span className="label">{t('your_level')}</span><Seg value={s.level} onChange={(v) => update({ level: v })} options={(['beginner', 'intermediate', 'expert'] as Level[]).map((l) => ({ value: l, label: levelName(l, t) }))} /></div>
          <div>
            <span className="label">{t('your_equipment')}</span>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              {EQUIPMENT.map((q) => (
                <button type="button" key={q} className={`chip ${s.equipment.includes(q) ? 'on' : ''}`} onClick={() => update({ equipment: s.equipment.includes(q) ? s.equipment.filter((x) => x !== q) : [...s.equipment, q] })}>
                  {s.equipment.includes(q) && <Check size={14} />}{equipmentName(q, t)}
                </button>
              ))}
            </div>
            <p className="muted small" style={{ margin: '8px 2px 0' }}>{t('your_equipment_hint')}</p>
          </div>
        </div>
      </Section>

      <Section title={t('workout_settings')}>
        <SettingRow title={t('sound')}><Toggle on={s.sound} onChange={(v) => update({ sound: v })} label={t('sound')} /></SettingRow>
        <SettingRow title={t('vibration')}><Toggle on={s.vibrate} onChange={(v) => update({ vibrate: v })} label={t('vibration')} /></SettingRow>
        <SettingRow title={t('voice')} hint={t('voice_hint')}>
          {s.voice && <button type="button" className="icon-btn ghost" aria-label="test" onClick={() => void speak(t('voice_go'), lang)}><Volume2 size={18} /></button>}
          <Toggle on={s.voice} onChange={(v) => update({ voice: v })} label={t('voice')} />
        </SettingRow>
        <SettingRow title={t('keep_awake')}><Toggle on={s.keepAwake} onChange={(v) => update({ keepAwake: v })} label={t('keep_awake')} /></SettingRow>
        <SettingRow title={t('auto_warmup')}><Toggle on={s.warmupDefault} onChange={(v) => update({ warmupDefault: v })} label={t('auto_warmup')} /></SettingRow>
        <SettingRow title={t('auto_cooldown')}><Toggle on={s.cooldownDefault} onChange={(v) => update({ cooldownDefault: v })} label={t('auto_cooldown')} /></SettingRow>
        <SettingRow title={t('default_rest')}><Stepper value={s.defaultRest} min={0} max={300} step={5} format={(v) => clock(v, lang)} onChange={(v) => update({ defaultRest: v })} /></SettingRow>
        <SettingRow title={t('get_ready_time')}><Stepper value={s.getReadySec} min={0} max={30} step={5} format={(v) => `${digits(v, lang)}${t('seconds_short')}`} onChange={(v) => update({ getReadySec: v })} /></SettingRow>
        <SettingRow title={t('weekly_goal_label')}><Stepper value={s.weeklyGoal} min={1} max={14} onChange={(v) => update({ weeklyGoal: v })} /></SettingRow>
      </Section>

      <Section title={t('reminders')}>
        {!native ? (
          <div className="card-pad muted small row"><Bell size={18} />{t('reminders_web')}</div>
        ) : (
          <div className="card-pad">
            <p className="muted small" style={{ marginTop: 0 }}>{t('reminders_hint')}</p>
            {s.reminders.map((r) => (
              <div key={r.id} className="card" style={{ padding: 12, marginBottom: 10, background: 'var(--card2)' }}>
                <div className="between">
                  <input type="time" className="input" style={{ maxWidth: 140 }} value={`${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}`}
                    onChange={(e) => { const [h, m] = e.target.value.split(':').map(Number); if (!Number.isNaN(h)) void setRem(r.id, { hour: h, minute: m || 0 }); }} />
                  <div className="row" style={{ gap: 6 }}>
                    <Toggle on={r.enabled} onChange={(v) => void setRem(r.id, { enabled: v })} label={t('reminders')} />
                    <button type="button" className="icon-btn ghost" aria-label={t('delete')} onClick={() => void saveReminders(s.reminders.filter((x) => x.id !== r.id))}><Trash2 size={17} /></button>
                  </div>
                </div>
                <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                  {weekOrder(lang).map((d) => (
                    <button type="button" key={d} className={`chip ${r.days.includes(d) ? 'on' : ''}`} style={{ minWidth: 42, justifyContent: 'center' }} onClick={() => void setRem(r.id, { days: r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d].sort() })}>
                      {STRINGS[lang].wd_short[d]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button type="button" className="btn" onClick={() => void saveReminders([...s.reminders, { id: Math.max(0, ...s.reminders.map((r) => r.id)) + 1, days: [0, 2, 4], hour: 18, minute: 0, enabled: true }])}>
              <Bell size={17} />{t('add_reminder')}
            </button>
          </div>
        )}
      </Section>

      <Section title={t('data')}>
        <div className="card-pad">
          <p className="muted small" style={{ marginTop: 0 }}>{t('backup_hint')}</p>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn" onClick={doExport} data-testid="export"><Download size={17} />{t('export_backup')}</button>
            <button type="button" className="btn" onClick={() => file.current?.click()} data-testid="import"><Upload size={17} />{t('import_backup')}</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void doImport(e.target.files?.[0]); e.target.value = ''; }} data-testid="import-file" />
          </div>
          {!native && (
            <div style={{ marginTop: 14 }}>
              <button type="button" className="btn" onClick={doImages} disabled={!!imgProgress}><ImageDown size={17} />{imgProgress ? `${t('downloading')} ${imgProgress}` : t('offline_images')}</button>
              <p className="muted small" style={{ margin: '6px 2px 0' }}>{t('offline_images_hint')}</p>
            </div>
          )}
          <button type="button" className="btn btn-danger btn-ghost" style={{ marginTop: 10, paddingInline: 0 }} onClick={doReset}><Trash2 size={17} />{t('reset_all')}</button>
        </div>
      </Section>

      <Section title={t('about')}>
        <div className="card-pad">
          <div className="row" style={{ gap: 12 }}>
            <Logo size={52} />
            <div>
              <div className="h2">{t('app_name')}</div>
              <div className="muted small">{t('version')} {digits(__APP_VERSION__, lang)}</div>
            </div>
          </div>
          <p className="muted small" style={{ margin: '12px 0' }}>{t('about_text')}</p>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn" onClick={doCheck} disabled={upd === 'checking'} data-testid="check-update"><RefreshCw size={17} />{upd === 'checking' ? t('checking') : t('check_updates')}</button>
            <a className="btn" href={REPO_URL} target="_blank" rel="noopener noreferrer"><Code2 size={17} />{t('source_code')}</a>
            {native ? (
              <a className="btn" href={WEB_URL} target="_blank" rel="noopener noreferrer"><Globe size={17} />{t('web_version')}</a>
            ) : (
              <a className="btn" href={APK_URL} target="_blank" rel="noopener noreferrer"><Smartphone size={17} />{t('install_app')} (APK)</a>
            )}
          </div>
          {upd && upd !== 'checking' && (
            <div className="card" style={{ padding: 12, marginTop: 12, background: 'var(--card2)' }} data-testid="update-result">
              {upd === 'failed' ? <span className="muted">{t('update_failed')}</span> : upd.newer ? (
                <>
                  <b>{t('update_available', { v: upd.latest })}</b>
                  {upd.notes && <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, margin: '8px 0' }} className="muted">{upd.notes}</pre>}
                  {native ? (
                    <>
                      <a className="btn btn-primary" href={APK_URL} target="_blank" rel="noopener noreferrer"><Download size={17} />{t('update_download')}</a>
                      <p className="muted small">{t('update_hint_android')}</p>
                    </>
                  ) : <p className="muted small">{t('update_hint_web')}</p>}
                  <a className="btn btn-sm btn-ghost" href={upd.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} />GitHub</a>
                </>
              ) : <span>{t('up_to_date')} ({digits(upd.latest, lang)})</span>}
            </div>
          )}
          <SettingRow title={t('auto_check')}><Toggle on={s.autoUpdateCheck} onChange={(v) => update({ autoUpdateCheck: v })} label={t('auto_check')} /></SettingRow>
          <p className="muted tiny credit" style={{ margin: '10px 2px 0' }}><OedCredit /></p>
          <p className="muted tiny credit" style={{ margin: '6px 2px 0' }}><VoiceCredit /></p>
          <p className="muted tiny" style={{ margin: '6px 2px 0' }}>{t('credits')}</p>
        </div>
      </Section>
    </div>
  );
}
