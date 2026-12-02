// All tab: every item grouped by tag, plus tag management. Spec §7 "All".
import { html, useState } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { lastDone } from '../core/rhythm.js';
import { counts } from '../core/counts.js';
import { daysBetween } from '../core/dates.js';
import { uid } from '../core/ids.js';
import { tagNameTaken } from '../core/tags.js';
import { Header, Segmented, Tick, Empty, showToast } from './components.js';
import { EditSheet } from './editSheet.js';

const VIEWS = [{ value: 'chore', label: 'Chores' }, { value: 'habit', label: 'Habits' }, { value: 'tags', label: 'Tags' }];

export function lastDoneText(at, now = new Date()) {
  if (!at) return 'not done yet';
  const d = Math.max(0, daysBetween(at, now));
  return d === 0 ? 'done today' : d === 1 ? 'done yesterday' : `done ${d} days ago`;
}

export function rhythmText(r) {
  if (!r) return null;
  return r.n === 1 ? `Every ${r.unit.replace(/s$/, '')}` : `Every ${r.n} ${r.unit}`;
}

// Undo-able tick used anywhere a chore or habit is logged from a list.
export function useDone() {
  const { actions, itemsById } = useData();
  return async (id) => {
    const added = await actions.done(id);
    if (added.length) showToast(`${itemsById[id]?.name ?? 'Done'} ✓`, { action: 'Undo', onAction: () => actions.undo(added) });
  };
}

function ItemRow({ item, nav }) {
  const { logs } = useData();
  const done = useDone();
  const c = counts(item.id, logs, new Date());
  const last = lastDone(item.id, logs);
  const bits = item.kind === 'chore'
    ? [item.inUpNext && item.rhythm ? rhythmText(item.rhythm) : 'Not in Up next', lastDoneText(last), `${c.all}×`]
    : [`${c.week} this week`, `${c.all} all-time`];
  const offList = item.kind === 'chore' && !(item.inUpNext && item.rhythm);
  return html`<div class="li">
    <button class="m" onClick=${() => nav.open(item.kind, item.id)}><b>${item.name}</b><small>${bits.join(' · ')}</small></button>
    ${offList && html`<${Tick} label=${`Done: ${item.name}`} onTick=${() => done(item.id)} />`}
  </div>`;
}

function ItemsView({ kind, nav }) {
  const { items, tags } = useData();
  const mine = items.filter(i => i.kind === kind).sort((a, b) => a.name.localeCompare(b.name));
  if (!mine.length) return html`<${Empty}>No ${kind === 'chore' ? 'chores' : 'habits'} yet.<//>`;
  const groups = [...tags].sort((a, b) => a.name.localeCompare(b.name))
    .map(t => ({ name: t.name, list: mine.filter(i => i.tagIds.includes(t.id)) }))
    .filter(g => g.list.length);
  const known = new Set(tags.map(t => t.id));
  const untagged = mine.filter(i => !i.tagIds.some(id => known.has(id)));
  if (untagged.length) groups.push({ name: 'No tag', list: untagged });
  return groups.map(g => html`<div class="lbl">${g.name}</div>${g.list.map(i => html`<${ItemRow} key=${i.id} item=${i} nav=${nav} />`)}`);
}

// The existing tag's own spelling, for the "already have" note.
const sameName = (tags, name) => tags.find(t => t.name.trim().toLowerCase() === name.trim().toLowerCase())?.name ?? name.trim();

function TagRow({ tag }) {
  const { items, tags, actions } = useData();
  const [name, setName] = useState(null); // null = not editing
  const [confirm, setConfirm] = useState(false);
  const used = items.filter(i => i.tagIds.includes(tag.id)).length;
  const linked = items.filter(i => i.linkTagId === tag.id).length;
  const taken = name !== null && tagNameTaken(tags, name, tag.id);
  const save = () => {
    const v = (name ?? '').trim();
    if (taken) return; // the note says why; the name stays in the box to change
    if (v) actions.saveTag({ ...tag, name: v });
    setName(null);
  };
  if (name !== null) return html`<div>
    <div class="li newtag" style="margin:0">
      <input class="inp" value=${name} aria-label="Tag name" onInput=${e => setName(e.currentTarget.value)} onKeyDown=${e => e.key === 'Enter' && save()} />
      <button class="btn primary" disabled=${taken} onClick=${save}>Save</button>
    </div>
    ${taken && html`<div class="note" role="alert">You already have a tag called ${sameName(tags, name)}.</div>`}
  </div>`;
  return html`<div class="li">
    <button class="m" onClick=${() => setName(tag.name)}><b>${tag.name}</b>
      <small>${used} item${used === 1 ? '' : 's'}${linked ? ` · counted by ${linked} habit${linked === 1 ? '' : 's'}` : ''} · tap to rename</small></button>
    ${confirm
      ? html`<button class="btn link" onClick=${() => actions.deleteTag(tag.id)}>Delete</button><button class="btn link" style="color:var(--muted)" onClick=${() => setConfirm(false)}>Keep</button>`
      : html`<button class="btn link" style="color:var(--muted)" onClick=${() => setConfirm(true)}>Remove</button>`}
  </div>`;
}

function TagsView() {
  const { tags, actions } = useData();
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v || tagNameTaken(tags, v, null)) return;
    actions.saveTag({ id: uid(), name: v });
    setDraft('');
  };
  return html`
    ${!tags.length && html`<${Empty}>No tags yet. Tags group things, like "Plants" or "Daily tidy".<//>`}
    ${[...tags].sort((a, b) => a.name.localeCompare(b.name)).map(t => html`<${TagRow} key=${t.id} tag=${t} />`)}
    <div class="newtag" style="margin-top:14px">
      <input class="inp" value=${draft} placeholder="New tag" aria-label="New tag" onInput=${e => setDraft(e.currentTarget.value)}
        onKeyDown=${e => e.key === 'Enter' && add()} />
      <button class="btn primary" disabled=${tagNameTaken(tags, draft, null)} onClick=${add}>Add</button>
    </div>
    ${tagNameTaken(tags, draft, null) && html`<div class="note" role="alert">You already have a tag called ${sameName(tags, draft)}.</div>`}`;
}

export function AllScreen({ nav }) {
  const [view, setView] = useState('chore');
  const [adding, setAdding] = useState(false);
  return html`<div class="screen">
    <${Header} eyebrow="EVERYTHING" title="All" />
    <div style="margin-top:12px"><${Segmented} label="Show" options=${VIEWS} value=${view} onChange=${setView} /></div>
    ${view === 'tags' ? html`<${TagsView} />` : html`<${ItemsView} kind=${view} nav=${nav} />`}
    ${view !== 'tags' && html`<button class="btn primary" onClick=${() => setAdding(true)}>New ${view === 'chore' ? 'chore' : 'habit'}</button>`}
    <${EditSheet} open=${adding} kind=${view === 'habit' ? 'habit' : 'chore'} onClose=${() => setAdding(false)} />
  </div>`;
}
