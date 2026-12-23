// Up next: the habits, each a big circle; a habit that counts chores opens a picker of them.
// Spec: specs/2026-12-20-habits-only-up-next-design.md (mock: mockups/front-b.html in git history, commit 4e47b68).
import { html, useState } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { isReady, linkedChores } from '../core/rhythm.js';
import { Header, RhythmBar, Tick, Empty, Sheet, todayEyebrow } from './components.js';
import { useDone } from './all.js';
import { tapGuard } from '../core/nav.js';
import { habitIcon, doneToday } from '../core/habits.js';
import { counts } from '../core/counts.js';

// Shared by every chore tick and habit tile: one tap per 400ms (see tapGuard).
const tickOk = tapGuard(400);

// "14 times" (all-time), or "Not done yet".
function timesText(n) {
  if (!n) return 'Not done yet';
  return html`<em>${n}</em> time${n === 1 ? '' : 's'}`;
}

// One chore row: name, times done all-time, bar (when it has a rhythm), round tick. Shared with the habit page.
export function ChoreRow({ entry, nav, now }) {
  const { logs } = useData();
  const done = useDone();
  const ready = isReady(entry.progress);
  return html`<div class="row ${ready ? 'ready' : ''}">
    <button class="m" onClick=${() => nav.open('chore', entry.item.id)}>
      <div class="top-line"><b>${entry.item.name}</b><small>${timesText(counts(entry.item.id, logs, now).all)}</small></div>
      <${RhythmBar} progress=${entry.progress} />
    </button>
    <${Tick} ready=${ready} label=${`Done: ${entry.item.name}`} onTick=${() => tickOk() && done(entry.item.id)} />
  </div>`;
}

// The chore picker that opens from a habit with chores: tick the chore you just did (which counts
// for the habit too), or log a plain +1. Ready chores come first (linkedChores' order).
function ChorePicker({ habit, onClose }) {
  const { items, logs } = useData();
  const done = useDone();
  const now = new Date();
  const chores = habit ? linkedChores(habit, items, logs, now) : [];
  const pick = (id) => { onClose(); tickOk() && done(id); };
  return html`<${Sheet} open=${!!habit} onClose=${onClose} class="picker">
    ${habit && html`<div class="picker-head">
        <div class="picker-ic" aria-hidden="true">${habitIcon(habit)}</div>
        <div class="title">${habit.name}</div>
        <div class="note">Tick what you just did, or log a plain +1.</div>
      </div>
      ${chores.map(e => {
        const ready = isReady(e.progress);
        return html`<button class="pick ${ready ? 'ready' : ''}" key=${e.item.id} onClick=${() => pick(e.item.id)}
          aria-label=${`Done: ${e.item.name}`}>
          <span class="m"><span class="top-line"><b>${e.item.name}</b><small>${timesText(counts(e.item.id, logs, now).all)}</small></span>
            <${RhythmBar} progress=${e.progress} /></span>
          <span class="tick ${ready ? 'ready' : ''}" aria-hidden="true"><svg viewBox="0 0 16 16" width="15" height="15"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </button>`;
      })}
      <button class="btn primary" onClick=${() => pick(habit.id)}>Just +1</button>
      <button class="btn quiet" onClick=${onClose}>Cancel</button>`}
  <//>`;
}

// Up next: habits only, three across. The circle logs +1 (or opens the chore picker when the
// habit counts chores); the name opens the habit's page. Owner's redesign, 2026-12-20.
export function UpNextScreen({ nav }) {
  const { items, logs } = useData();
  const done = useDone();
  const [picking, setPicking] = useState(null); // habit id
  const now = new Date();
  const all = items.filter(i => i.kind === 'habit').sort((a, b) => a.name.localeCompare(b.name));
  // A habit done today (its own +1 or a chore it counts) moves to "Done today" until midnight.
  const todo = all.filter(h => !doneToday(h.id, logs, now));
  const doneList = all.filter(h => doneToday(h.id, logs, now));
  const tap = (h) => {
    if (linkedChores(h, items, logs, now).length) setPicking(h.id);
    else if (tickOk()) done(h.id);
  };
  const picked = picking ? items.find(i => i.id === picking) : null;
  // Done habits can still be tapped: a second time today counts too.
  const grid = (list, isDone) => html`<div class="hgrid ${isDone ? 'done' : ''}">
    ${list.map(h => html`<div class="hcell" key=${h.id}>
      <button class="hc" aria-label=${`+1 ${h.name}`} onClick=${() => tap(h)}>${habitIcon(h)}
        ${isDone && html`<span class="hdone" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`}</button>
      <button class="hn" onClick=${() => nav.open('habit', h.id)}><b>${h.name}</b>
        <small><em>${counts(h.id, logs, now).all}</em> all-time</small></button>
    </div>`)}
  </div>`;

  return html`<div class="screen">
    <${Header} eyebrow=${todayEyebrow()} title="Up next" />
    ${!all.length && html`<${Empty}>No habits yet.<br />Add one in <b>Habits</b> and it'll show up here.<//>`}
    ${all.length > 0 && !todo.length && html`<div class="note" style="margin-top:18px">That's everything for today.</div>`}
    ${todo.length > 0 && grid(todo, false)}
    ${doneList.length > 0 && html`<div class="lbl">Done today</div>${grid(doneList, true)}`}
    <${ChorePicker} habit=${picked} onClose=${() => setPicking(null)} />
  </div>`;
}
