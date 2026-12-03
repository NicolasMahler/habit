import { html, render, useState, useEffect } from '../vendor/preact-htm.js';
import { DataProvider, useData } from './data/store.js';
import { requestPersist } from './data/db.js';
import { applyAppearance, resolveAppearance, launchMode } from './core/theme.js';
import { msToMidnight, dayIndex } from './core/dates.js';
import { navOpen, navBack } from './core/nav.js';
import { TabBar, ScreenSwap, Toast, Header, todayEyebrow } from './ui/components.js';
import { UpdateBanner, watchForUpdates } from './ui/update.js';

// Paint before data loads: the remembered setting, resolved against the phone right now.
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
let cached = null;
try { cached = localStorage.getItem('rhythm-appearance'); } catch {}
applyAppearance(launchMode(cached, darkQuery.matches), cached ?? 'auto');

const Placeholder = ({ name }) => html`<div class="screen"><${Header} eyebrow=${todayEyebrow()} title=${name} /><p class="muted">Coming soon.</p></div>`;

// Screens are registered by later tasks; anything missing shows a placeholder.
export const screens = {};

function Shell() {
  const { settings, itemsById } = useData();
  const [tab, setTab] = useState('Up next');
  const [page, setPage] = useState(null); // see src/core/nav.js

  // An installed app resumes rather than relaunching, so screens (which read the time while
  // rendering) re-render when the day turns: at local midnight and on coming back to the app.
  const [, setDay] = useState(() => dayIndex(new Date()));
  useEffect(() => {
    let timer;
    const check = () => setDay(dayIndex(new Date()));
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => { check(); arm(); }, msToMidnight(new Date()) + 1000); };
    const onShow = () => { if (document.visibilityState === 'visible') { check(); arm(); } };
    arm();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onShow); };
  }, []);

  useEffect(() => {
    const apply = () => applyAppearance(resolveAppearance(settings.appearance, darkQuery.matches), settings.appearance);
    apply();
    darkQuery.addEventListener('change', apply);
    return () => darkQuery.removeEventListener('change', apply);
  }, [settings.appearance]);

  const goTab = (t) => { setPage(null); setTab(t); window.scrollTo(0, 0); };
  const open = (type, id) => { setPage(p => navOpen(p, type, id, tab)); window.scrollTo(0, 0); };
  const nav = { open, back: () => { setPage(navBack); window.scrollTo(0, 0); }, goTab };
  // Back reads as the page underneath: the habit a chore was opened from, else the tab.
  const backLabel = page?.parent ? (itemsById[page.parent.id]?.name ?? page.from) : page?.from;

  let screen;
  if (page?.type === 'chore' && screens.ChorePage) screen = html`<${screens.ChorePage} id=${page.id} backLabel=${backLabel} nav=${nav} />`;
  else if (page?.type === 'habit' && screens.HabitPage) screen = html`<${screens.HabitPage} id=${page.id} backLabel=${backLabel} nav=${nav} />`;
  else {
    const S = { 'Up next': screens.UpNext, Habits: screens.Habits, Chores: screens.Chores, Tags: screens.Tags, Settings: screens.Settings }[tab];
    screen = S ? html`<${S} nav=${nav} />` : html`<${Placeholder} name=${tab} />`;
  }
  const navKey = page ? `${page.type}:${page.id}` : `t:${tab}`;

  return html`<main class="app">
    <${UpdateBanner} />
    <div class="content"><${ScreenSwap} k=${navKey} depth=${page ? (page.parent ? 2 : 1) : 0}>${screen}<//></div>
    <${Toast} />
    <${TabBar} tab=${page ? page.from : tab} onTab=${goTab} />
  </main>`;
}

const App = () => html`<${DataProvider}><${Shell} /><//>`;

export function start() {
  // No launch-height fix (Workout's viewport.js): it assumes a see-through status bar, and this
  // app uses the standard one, where the page already starts below the status bar.
  // iOS Safari only shows :active (pressed) styles when the page listens for touches.
  document.addEventListener('touchstart', () => {}, { passive: true });
  render(html`<${App} />`, document.getElementById('root'));
  requestPersist();
  if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
    navigator.serviceWorker.register('sw.js').then(watchForUpdates).catch(() => {});
  }
}
