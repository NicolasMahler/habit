// A chore's own page: rhythm, counts, Done, backdate, history. Spec §7 "Chore page".
import { html, useState } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { progress, lastDone, timeText } from '../core/rhythm.js';
import { counts, history } from '../core/counts.js';
import { daysBetween } from '../core/dates.js';
import { Header, RhythmBar, CountBoxes, Empty, showToast } from './components.js';
import { EditSheet } from './editSheet.js';
import { DateSheet } from './datePicker.js';
import { useDone } from './all.js';

const DAY_FMT = { weekday: 'short', day: 'numeric', month: 'short' };
export const dayLabel = (at) => new Date(at).toLocaleDateString('en-GB', DAY_FMT);
export function agoLabel(at, now = new Date()) {
  const d = daysBetween(at, now);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
}

const UNIT_ONE = { days: 'day', weeks: 'week', months: 'month' };
export const aboutEvery = (r) => (r.n === 1 ? `about every ${UNIT_ONE[r.unit]}` : `about every ${r.n} ${r.unit}`);

export function ChorePage({ id, backLabel, nav }) {
  const { itemsById, tagsById, logs, actions } = useData();
  const done = useDone();
  const [editing, setEditing] = useState(false);
  const [sheet, setSheet] = useState(null); // { mode: 'add' } | { mode: 'edit', log }
  const item = itemsById[id];
  const back = { label: backLabel, onBack: nav.back };
  if (!item) return html`<div class="screen"><${Header} back=${back} title="" /><${Empty}>This one's gone.<//></div>`;

  const now = new Date();
  const entry = { item, progress: progress(item, logs, now), last: lastDone(item.id, logs) };
  const c = counts(item.id, logs, now);
  const tagNames = item.tagIds.map(t => tagsById[t]?.name).filter(Boolean);
  const sub = [tagNames.join(', '), item.rhythm ? aboutEvery(item.rhythm) : 'no rhythm'].filter(Boolean).join(' · ');
  const past = history(item.id, logs);

  const logOn = async (at) => {
    const added = await actions.done(item.id, at);
    showToast(`Logged for ${dayLabel(at)}`, { action: 'Undo', onAction: () => actions.undo(added) });
  };

  return html`<div class="screen">
    <${Header} back=${back} title=${item.name} sub=${sub}
      action=${html`<button class="edit" onClick=${() => setEditing(true)}>Edit</button>`} />
    ${item.rhythm && html`<div class="row" style="margin-top:10px"><div class="m">
      <div class="top-line"><b style="font-size:14px">${entry.progress >= 1 ? 'Ready when you are' : 'Coming up'}</b><small>${timeText(entry, now)}</small></div>
      <${RhythmBar} progress=${entry.progress} />
    </div></div>`}
    <${CountBoxes} items=${[{ n: c.all, label: 'times all-time' }, { n: c.month, label: 'this month' }]} />
    <button class="btn primary" onClick=${() => done(item.id)}>Done</button>
    <button class="btn quiet" onClick=${() => setSheet({ mode: 'add' })}>Done on another day…</button>

    <div class="lbl">History</div>
    ${!past.length && html`<div class="muted">Nothing logged yet.</div>`}
    ${past.map(l => html`<button class="hist" key=${l.id} onClick=${() => setSheet({ mode: 'edit', log: l })}>
      <span>${dayLabel(l.at)}</span><em>${agoLabel(l.at, now)}</em></button>`)}

    <${DateSheet} open=${!!sheet} mode=${sheet?.mode} initialAt=${sheet?.log?.at}
      title=${sheet?.mode === 'add' ? 'Done on another day' : 'Change this entry'}
      onSave=${sheet?.mode === 'add' ? logOn : (at) => actions.redateLog(sheet.log.id, at)}
      onDelete=${sheet?.mode === 'edit' ? () => actions.deleteLog(sheet.log.id) : null}
      onClose=${() => setSheet(null)} />
    <${EditSheet} open=${editing} item=${item} onClose=${() => setEditing(false)} onDeleted=${nav.back} />
  </div>`;
}
