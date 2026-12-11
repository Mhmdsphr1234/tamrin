import { useState } from 'react';
import { go, useApp, type Route } from '../state';
import { PageHeader } from '../components/ui';
import { ExerciseBrowser, emptyBrowserState, type BrowserState } from '../components/ExerciseBrowser';
import { LIBRARY } from '../lib/library';
import { MUSCLES, type Muscle } from '../lib/types';

// filters survive going into an exercise and back
let saved: BrowserState | null = null;

export default function Library({ route }: { route: Route }) {
  const { t } = useApp();
  const [state, setState] = useState<BrowserState>(() => {
    const m = route.query.get('muscle') as Muscle | null;
    if (m && MUSCLES.includes(m)) return { ...emptyBrowserState(), muscles: [m] };
    return saved ?? emptyBrowserState();
  });
  const update = (s: BrowserState) => {
    saved = s;
    setState(s);
  };
  return (
    <div>
      <PageHeader title={t('library_title')} sub={t('library_sub', { n: LIBRARY.length })} />
      <ExerciseBrowser state={state} setState={update} onOpen={(e) => go(`exercise/${encodeURIComponent(e.id)}`)} />
    </div>
  );
}
