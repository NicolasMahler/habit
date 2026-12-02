// Habits tab and a habit's own page. Spec §7. Counts are times, never days; no streak up front.
import { html, useState } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { linkedChores } from '../core/rhythm.js';
import { counts, longestRun, history } from '../core/counts.js';
import { isFed } from '../core/logs.js';
import { Header, CountBoxes, Empty, todayEyebrow } from './components.js';
import { EditSheet } from './editSheet.js';
import { DateSheet } from './datePicker.js';
import { useDone } from './all.js';
import { ChoreRow } from './upnext.js';
import { dayLabel, agoLabel } from './chorePage.js';

export function HabitsScreen({ nav }) {
  const { items, logs } = useData();
  const done = useDone();
  const [adding, setAdding] = useState(false);
  const now = new Date();
  const habits = items.filter(i => i.kind === 'habit').sort((a, b) => a.name.localeCompare(b.name));
  return html`<div class="screen">
    <${Header} eyebrow=${todayEyebrow()} title="Habits" />
    ${!habits.length && html`<${Empty}>No habits yet.<br />Habits are things you'd like to do more often. Every time counts.<//>`}
    ${habits.map(h => {
      const c = counts(h.id, logs, now);
      return html`<div class="li" key=${h.id}>
        <button class="m" onClick=${() => nav.open('habit', h.id)}><b>${h.name}</b>
          <small><em>${c.week}</em> this week · <em>${c.month}</em> this month</small></button>
        <button class="plus" aria-label=${`+1 ${h.name}`} onClick=${() => done(h.id)}>+</button>
      </div>`;
    })}
    <button class="btn primary" onClick=${() => setAdding(true)}>New habit</button>
    <${EditSheet} open=${adding} kind="habit" onClose=${() => setAdding(false)} />
  </div>`;
}

export function HabitPage({ id, backLabel, nav }) {
  const { items, itemsById, tagsById, logs, actions } = useData();
  const done = useDone();
  const [editing, setEditing] = useState(false);
  const [sheet, setSheet] = useState(null); // { log, fedFrom? }
  const habit = itemsById[id];
  const back = { label: backLabel, onBack: nav.back };
  if (!habit) return html`<div class="screen"><${Header} back=${back} title="" /><${Empty}>This one's gone.<//></div>`;

  const now = new Date();
  const c = counts(habit.id, logs, now);
  const tag = habit.linkTagId ? tagsById[habit.linkTagId] : null;
  const chores = tag ? linkedChores(habit, items, logs, now) : [];
  const run = longestRun(habit.id, logs);
  const logsById = new Map(logs.map(l => [l.id, l]));
  const past = history(habit.id, logs);

  // A fed log is changed through its chore log, so both stay in step.
  const openLog = (l) => {
    const source = isFed(l, logs) ? logsById.get(l.fromLogId) : null;
    setSheet({ log: source ?? l, fedFrom: source ? itemsById[source.itemId]?.name : null });
  };

  return html`<div class="screen">
    <${Header} back=${back} title=${habit.name} sub=${tag ? html`Also counts chores tagged <b>${tag.name}</b>` : null}
      action=${html`<button class="edit" onClick=${() => setEditing(true)}>Edit</button>`} />
    <${CountBoxes} items=${[{ n: c.week, label: 'this week' }, { n: c.month, label: 'this month' }, { n: c.all, label: 'all-time' }]} />
    ${tag
      ? html`<button class="pill" onClick=${() => done(habit.id)}><i>+</i>1</button>`
      : html`<button class="btn primary" onClick=${() => done(habit.id)}>+1</button>`}

    ${tag && html`<div class="lbl warm">Up next · ${tag.name}</div>
      ${!chores.length && html`<div class="muted">No chores tagged ${tag.name} yet.</div>`}
      ${chores.map(e => html`<${ChoreRow} key=${e.item.id} entry=${e} nav=${nav} now=${now} />`)}`}

    <div class="lbl">History</div>
    ${!past.length && html`<div class="muted">Nothing logged yet.</div>`}
    ${past.slice(0, 60).map(l => {
      const src = isFed(l, logs) ? itemsById[logsById.get(l.fromLogId).itemId] : null;
      return html`<button class="hist" key=${l.id} onClick=${() => openLog(l)}>
        <span>${dayLabel(l.at)}${src ? html` · <span style="color:var(--soft)">${src.name}</span>` : ''}</span><em>${agoLabel(l.at, now)}</em></button>`;
    })}
    ${run > 0 && html`<div class="small">Longest run: ${run} day${run === 1 ? '' : 's'}</div>`}

    <${DateSheet} open=${!!sheet} mode="edit" initialAt=${sheet?.log.at}
      title=${sheet?.fedFrom ? `Change this ${sheet.fedFrom} entry` : 'Change this entry'}
      note=${sheet?.fedFrom ? `This came from ticking ${sheet.fedFrom}, so it changes there too.` : null}
      onSave=${(at) => actions.redateLog(sheet.log.id, at)}
      onDelete=${() => actions.deleteLog(sheet.log.id)}
      onClose=${() => setSheet(null)} />
    <${EditSheet} open=${editing} item=${habit} onClose=${() => setEditing(false)} onDeleted=${nav.back} />
  </div>`;
}
