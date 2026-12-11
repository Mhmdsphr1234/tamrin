import { useEffect, useRef, useState } from 'react';
import { BarChart3, Dumbbell, Home as HomeIcon, ListChecks, Settings as SettingsIcon } from 'lucide-react';
import { go, useApp, useRoute } from './state';
import { ConfirmHost, Toasts } from './components/ui';
import Home from './pages/Home';
import Library from './pages/Library';
import ExercisePage from './pages/ExercisePage';
import Programs from './pages/Programs';
import ProgramView from './pages/ProgramView';
import ProgramEdit from './pages/ProgramEdit';
import Player from './pages/Player';
import History from './pages/History';
import Settings from './pages/Settings';
import Onboarding from './pages/Onboarding';
import { initPwa } from './services/pwa';
import { initNativeBack } from './services/native';
import { checkForUpdate, dailyCheckDue } from './services/updates';

const TABS = [
  { id: 'home', icon: HomeIcon, key: 'nav_home' },
  { id: 'library', icon: Dumbbell, key: 'nav_library' },
  { id: 'programs', icon: ListChecks, key: 'nav_programs' },
  { id: 'history', icon: BarChart3, key: 'nav_history' },
  { id: 'settings', icon: SettingsIcon, key: 'nav_settings' }
] as const;

const TAB_OF: Record<string, string> = { exercise: 'library', program: 'programs', hark: 'programs', edit: 'programs' };

export default function App() {
  const { ready, settings, t, toast, update, lang } = useApp();
  const route = useRoute();
  const mainRef = useRef<HTMLDivElement>(null);
  const [reload, setReload] = useState<(() => void) | null>(null);

  useEffect(() => {
    initPwa((r) => setReload(() => r));
    void initNativeBack();
  }, []);

  // optional daily update check (off by default)
  useEffect(() => {
    if (!ready || !dailyCheckDue(settings.autoUpdateCheck, settings.lastUpdateCheck)) return;
    void update({ lastUpdateCheck: Date.now() });
    checkForUpdate(__APP_VERSION__, lang)
      .then((u) => u.newer && toast(t('update_available', { v: u.latest })))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [route.page, route.parts.join('/')]);

  if (!ready) return null;
  if (!settings.onboarded) return <><Onboarding /><Toasts /></>;

  if (route.page === 'play') return <><Player route={route} /><ConfirmHost /><Toasts /></>;

  let page;
  switch (route.page) {
    case 'library': page = <Library route={route} />; break;
    case 'exercise': page = <ExercisePage id={route.parts[0] ?? ''} />; break;
    case 'programs': page = <Programs tab={route.parts[0] === 'ready' ? 'ready' : 'mine'} />; break;
    case 'program': page = <ProgramView kind="mine" id={route.parts[0] ?? ''} />; break;
    case 'hark': page = <ProgramView kind="hark" id={route.parts[0] ?? ''} />; break;
    case 'edit': page = <ProgramEdit id={route.parts[0] ?? 'new'} route={route} />; break;
    case 'history': page = <History />; break;
    case 'settings': page = <Settings />; break;
    default: page = <Home />;
  }
  const tab = TAB_OF[route.page] ?? route.page;

  return (
    <div className="shell">
      <main className="main" ref={mainRef}>
        <div className="inner">
          {reload && (
            <div className="card card-pad between" style={{ marginBottom: 12 }}>
              <span>{t('new_version_ready')}</span>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => reload()}>{t('reload')}</button>
            </div>
          )}
          {page}
        </div>
      </main>
      <nav className="tabbar" aria-label="main">
        {TABS.map(({ id, icon: Icon, key }) => (
          <button type="button" key={id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => go(id)} data-testid={`tab-${id}`} aria-current={tab === id ? 'page' : undefined}>
            <span className="pill"><Icon size={21} strokeWidth={tab === id ? 2.4 : 2} /></span>
            {t(key)}
          </button>
        ))}
      </nav>
      <ConfirmHost />
      <Toasts />
    </div>
  );
}
