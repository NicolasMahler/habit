// Up next: chores sorted by how far through their own rhythm they are. Spec §6–7.
import { html } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { upNext, isReady, timeText } from '../core/rhythm.js';
import { Header, Chips, RhythmBar, Tick, Empty, todayEyebrow } from './components.js';
import { useDone } from './all.js';
import { tapGuard } from '../core/nav.js';

// Shared by every list of chore rows: one tick per 400ms (see tapGuard).
const tickOk = tapGuard(400);

// One chore row: name, time text, bar (when it has a rhythm), round tick. Shared with the habit page.
export function ChoreRow({ entry, nav, now }) {
  const done = useDone();
  const ready = isReady(entry.progress);
  return html`<div class="row ${ready ? 'ready' : ''}">
    <button class="m" onClick=${() => nav.open('chore', entry.item.id)}>
      <div class="top-line"><b>${entry.item.name}</b><small>${timeText(entry, now)}</small></div>
      <${RhythmBar} progress=${entry.progress} />
    </button>
    <${Tick} ready=${ready} label=${`Done: ${entry.item.name}`} onTick=${() => tickOk() && done(entry.item.id)} />
  </div>`;
}

export function UpNextScreen({ nav }) {
  const { items, logs, tags, settings, actions } = useData();
  const now = new Date();
  const all = upNext(items, logs, now, null);
  // Chips: tags that have at least one Up next chore. A remembered filter that no longer
  // qualifies falls back to All.
  const usable = tags.filter(t => all.some(e => e.item.tagIds.includes(t.id))).sort((a, b) => a.name.localeCompare(b.name));
  const filter = usable.some(t => t.id === settings.upNextFilter) ? settings.upNextFilter : null;
  const list = filter ? all.filter(e => e.item.tagIds.includes(filter)) : all;
  const ready = list.filter(e => isReady(e.progress));
  const coming = list.filter(e => !isReady(e.progress));
  const setFilter = (v) => actions.saveSettings({ ...settings, upNextFilter: v });

  return html`<div class="screen">
    <${Header} eyebrow=${todayEyebrow()} title="Up next" />
    ${usable.length > 0 && html`<${Chips} value=${filter} onChange=${setFilter}
      options=${[{ value: null, label: 'All' }, ...usable.map(t => ({ value: t.id, label: t.name }))]} />`}
    ${!all.length && html`<${Empty}>Nothing here yet.<br />Add a chore with a rhythm in <b>All</b> and it'll show up here when it's ready.<//>`}
    ${ready.length > 0 && html`<div class="lbl warm">Ready when you are</div>
      ${ready.map(e => html`<${ChoreRow} key=${e.item.id} entry=${e} nav=${nav} now=${now} />`)}`}
    ${coming.length > 0 && html`<div class="lbl">Coming up</div>
      ${coming.map(e => html`<${ChoreRow} key=${e.item.id} entry=${e} nav=${nav} now=${now} />`)}`}
  </div>`;
}
