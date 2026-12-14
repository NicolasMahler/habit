// Up next: a strip of habits, then chores sorted by how far through their own rhythm they are.
// Spec §6–7; habits strip: specs/2026-12-02-habits-on-up-next-design.md.
import { html } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { upNext, isReady, timeText } from '../core/rhythm.js';
import { Header, Chips, RhythmBar, Tick, Empty, PlusIcon, todayEyebrow } from './components.js';
import { useDone } from './all.js';
import { tapGuard } from '../core/nav.js';
import { upNextHabits, chipTagIds, habitIcon } from '../core/habits.js';
import { counts } from '../core/counts.js';

// Shared by every chore tick and habit tile: one tap per 400ms (see tapGuard).
const tickOk = tapGuard(400);

// "14 times" (all-time), or "Not done yet".
function timesText(n) {
  if (!n) return 'Not done yet';
  return html`<em>${n}</em> time${n === 1 ? '' : 's'}`;
}

// One chore row: name, text, bar (when it has a rhythm), round tick. Shared with the habit page.
// Up next shows how many times it's been done (showCount); the habit page keeps the time text.
export function ChoreRow({ entry, nav, now, showCount = false }) {
  const { logs } = useData();
  const done = useDone();
  const ready = isReady(entry.progress);
  const text = showCount ? timesText(counts(entry.item.id, logs, now).all) : timeText(entry, now);
  return html`<div class="row ${ready ? 'ready' : ''}">
    <button class="m" onClick=${() => nav.open('chore', entry.item.id)}>
      <div class="top-line"><b>${entry.item.name}</b><small>${text}</small></div>
      <${RhythmBar} progress=${entry.progress} />
    </button>
    <${Tick} ready=${ready} label=${`Done: ${entry.item.name}`} onTick=${() => tickOk() && done(entry.item.id)} />
  </div>`;
}

// Habits strip: scrolls sideways only. Icon = +1, name = the habit's page. All-time count only.
function HabitStrip({ habits, nav, now }) {
  const { logs } = useData();
  const done = useDone();
  return html`<div class="lbl">Habits</div>
    <div class="hstrip">
      ${habits.map(h => html`<div class="htile" key=${h.id}>
        <button class="ic" aria-label=${`+1 ${h.name}`} onClick=${() => tickOk() && done(h.id)}>${habitIcon(h)}<span class="badge" aria-hidden="true"><${PlusIcon} size=${11} stroke=${3} /></span></button>
        <button class="nm" onClick=${() => nav.open('habit', h.id)}><b>${h.name}</b><small><em>${counts(h.id, logs, now).all}</em> all-time</small></button>
      </div>`)}
    </div>`;
}

export function UpNextScreen({ nav }) {
  const { items, logs, tags, settings, actions } = useData();
  const now = new Date();
  const all = upNext(items, logs, now, null);
  // Chips: tags on at least one Up next chore or habit. A remembered filter that no longer
  // qualifies falls back to All.
  const chipIds = chipTagIds(items);
  const usable = tags.filter(t => chipIds.has(t.id)).sort((a, b) => a.name.localeCompare(b.name));
  const filter = usable.some(t => t.id === settings.upNextFilter) ? settings.upNextFilter : null;
  const list = filter ? all.filter(e => e.item.tagIds.includes(filter)) : all;
  const habits = upNextHabits(items, filter);
  const anyHabits = items.some(i => i.kind === 'habit');
  const ready = list.filter(e => isReady(e.progress));
  const coming = list.filter(e => !isReady(e.progress));
  const setFilter = (v) => actions.saveSettings({ ...settings, upNextFilter: v });

  return html`<div class="screen">
    <${Header} eyebrow=${todayEyebrow()} title="Up next" />
    ${usable.length > 0 && html`<${Chips} value=${filter} onChange=${setFilter}
      options=${[{ value: null, label: 'All' }, ...usable.map(t => ({ value: t.id, label: t.name }))]} />`}
    ${habits.length > 0 && html`<${HabitStrip} habits=${habits} nav=${nav} now=${now} />`}
    ${!all.length && !anyHabits && html`<${Empty}>Nothing here yet.<br />Add a chore with a rhythm in <b>Chores</b> and it'll show up here when it's ready.<//>`}
    ${!all.length && anyHabits && html`<div class="note" style="margin-top:18px">Add a chore with a rhythm in <b>Chores</b> and it'll show up here when it's ready.</div>`}
    ${ready.length > 0 && html`<div class="lbl warm">Ready when you are</div>
      ${ready.map(e => html`<${ChoreRow} key=${e.item.id} entry=${e} nav=${nav} now=${now} showCount />`)}`}
    ${coming.length > 0 && html`<div class="lbl">Coming up</div>
      ${coming.map(e => html`<${ChoreRow} key=${e.item.id} entry=${e} nav=${nav} now=${now} showCount />`)}`}
  </div>`;
}
