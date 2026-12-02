// Add / edit an item. Spec §7 "Add/edit sheet".
import { html, useState, useEffect } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { canChangeKind } from '../core/logs.js';
import { parseRhythmN } from '../core/rhythm.js';
import { uid } from '../core/ids.js';
import { firstEmoji, habitIcon } from '../core/habits.js';
import { Sheet, Segmented, showToast } from './components.js';

const KINDS = [{ value: 'chore', label: 'Chore' }, { value: 'habit', label: 'Habit' }];
const UNITS = ['days', 'weeks', 'months'];
const ICONS = [{ value: 'letter', label: 'Letter' }, { value: 'emoji', label: 'Emoji' }];

const isChore = (d) => d.kind === 'chore';
const blank = (kind) => ({ id: null, kind, name: '', tagIds: [], rhythm: null, inUpNext: false, linkTagId: null, icon: null });

export function EditSheet({ open, item, kind = 'chore', onClose, onDeleted }) {
  const { tags, logs, actions } = useData();
  const [d, setD] = useState(() => item ?? blank(kind));
  const [n, setN] = useState('');
  const [unit, setUnit] = useState('days');
  const [switchTouched, setSwitchTouched] = useState(false);
  const [newTag, setNewTag] = useState(null); // null = closed, string = typing
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [iconMode, setIconMode] = useState('letter'); // habits: 'letter' | 'emoji'
  const [emojiText, setEmojiText] = useState('');

  // Fresh form each time the sheet opens.
  useEffect(() => {
    if (!open) return;
    const start = item ?? blank(kind);
    setD(start);
    setN(start.rhythm ? String(start.rhythm.n) : '');
    setUnit(start.rhythm?.unit ?? 'days');
    setSwitchTouched(false);
    setNewTag(null);
    setConfirmDelete(false);
    setIconMode(start.icon ? 'emoji' : 'letter');
    setEmojiText(start.icon ?? '');
  }, [open, item?.id]);

  const set = (patch) => setD(x => ({ ...x, ...patch }));
  const kindLocked = !!item && !canChangeKind(item.id, logs);
  // Number and unit live apart, so retyping the number never loses the unit or the switch.
  const parsed = parseRhythmN(n);
  const rhythm = parsed.n ? { n: parsed.n, unit } : null;
  // A half-typed or fractional number never quietly saves as "no rhythm".
  const rhythmError = isChore(d) ? parsed.error : null;

  const setRhythmN = (v) => {
    setN(v);
    // A chore that opened without a rhythm goes into Up next once it gets one, unless the switch was touched.
    if (parseRhythmN(v).n && !item?.rhythm && !switchTouched) set({ inUpNext: true });
  };
  // Emoji mode with nothing usable typed saves as the letter.
  const icon = iconMode === 'emoji' ? firstEmoji(emojiText) : null;
  const toggleTag = (id) => set({ tagIds: d.tagIds.includes(id) ? d.tagIds.filter(t => t !== id) : [...d.tagIds, id] });

  const addTag = async () => {
    const name = (newTag ?? '').trim();
    if (!name) { setNewTag(null); return; }
    const existing = tags.find(t => t.name.toLowerCase() === name.toLowerCase());
    const tag = existing ?? await actions.saveTag({ id: uid(), name });
    if (!d.tagIds.includes(tag.id)) set({ tagIds: [...d.tagIds, tag.id] });
    setNewTag(null);
  };

  const save = async () => {
    const name = d.name.trim();
    if (!name || rhythmError) return;
    const out = d.kind === 'chore'
      ? { ...d, name, rhythm, inUpNext: !!rhythm && d.inUpNext, linkTagId: null, icon: null }
      : { ...d, name, rhythm: null, inUpNext: false, icon };
    if (!out.id) { out.id = uid(); out.createdAt = new Date().toISOString(); }
    onClose();
    await actions.saveItem(out);
  };

  const remove = async () => {
    onClose();
    onDeleted?.();
    await actions.deleteItem(item.id);
    showToast(`Deleted ${item.name}`);
  };

  const chore = isChore(d);
  return html`<${Sheet} open=${open} onClose=${onClose}>
    <div class="title">${item ? 'Edit' : 'New item'}</div>
    <label class="field"><span>NAME</span>
      <input class="inp" value=${d.name} placeholder=${chore ? 'Water the monstera' : 'Stretch'}
        onInput=${e => set({ name: e.currentTarget.value })} /></label>
    <div class="field"><span>KIND</span>
      <${Segmented} label="Kind" options=${KINDS} value=${d.kind} disabled=${kindLocked} onChange=${k => set({ kind: k })} />
      ${kindLocked && html`<div class="note" style="margin:6px 0 0">Already logged, so make a new item to switch.</div>`}
    </div>

    ${chore ? html`
      <div class="field"><span>ABOUT EVERY</span>
        <div class="inp-row">
          <input class="inp num" type="number" inputmode="numeric" min="1" placeholder="—" value=${n}
            aria-label="About every" onInput=${e => setRhythmN(e.currentTarget.value)} />
          <${Segmented} label="Unit" options=${UNITS.map(u => ({ value: u, label: u }))} value=${unit}
            onChange=${setUnit} />
        </div>
        ${rhythmError && html`<div class="note" role="alert" style="margin:6px 0 0">${rhythmError}</div>`}
        ${!rhythm && !rhythmError && html`<div class="note" style="margin:6px 0 0">Leave empty for jobs without a rhythm. They still count.</div>`}
      </div>
      <div class="toggle ${rhythm ? '' : 'disabled'}"><span>Show in Up next</span>
        <button class="switch ${rhythm && d.inUpNext ? 'on' : ''}" role="switch" aria-checked=${!!(rhythm && d.inUpNext)}
          aria-label="Show in Up next" disabled=${!rhythm} onClick=${() => { setSwitchTouched(true); set({ inUpNext: !d.inUpNext }); }}></button>
      </div>` : html`
      <div class="field"><span>ICON</span>
        <div class="inp-row icon-row">
          <span class="icon-preview" aria-hidden="true">${habitIcon({ name: d.name, icon })}</span>
          <${Segmented} label="Icon" options=${ICONS} value=${iconMode} onChange=${setIconMode} />
        </div>
        ${iconMode === 'emoji' && html`<input class="inp" style="margin-top:8px" value=${emojiText} placeholder="Type an emoji" aria-label="Emoji"
          onInput=${e => setEmojiText(e.currentTarget.value)} onBlur=${() => setEmojiText(firstEmoji(emojiText) ?? '')} />`}
        ${iconMode === 'emoji' && !icon && html`<div class="note" style="margin:6px 0 0">Until you add an emoji, it shows the first letter.</div>`}
      </div>
      <div class="field"><span>ALSO COUNT CHORES TAGGED</span>
        <div class="tags">
          <button class="chip ${!d.linkTagId ? 'on' : ''}" onClick=${() => set({ linkTagId: null })}>None</button>
          ${tags.map(t => html`<button class="chip ${d.linkTagId === t.id ? 'on' : ''}" onClick=${() => set({ linkTagId: t.id })}>${t.name}</button>`)}
        </div>
      </div>`}

    <div class="field"><span>TAGS</span>
      <div class="tags">
        ${tags.map(t => html`<button class="chip ${d.tagIds.includes(t.id) ? 'on' : ''}" aria-pressed=${d.tagIds.includes(t.id)}
          onClick=${() => toggleTag(t.id)}>${t.name}</button>`)}
        ${newTag === null && html`<button class="chip add" onClick=${() => setNewTag('')}>+ New tag</button>`}
      </div>
      ${newTag !== null && html`<div class="newtag">
        <input class="inp" value=${newTag} placeholder="Tag name" aria-label="New tag name" ref=${el => el && !el.dataset.f && (el.dataset.f = 1, el.focus())}
          onInput=${e => setNewTag(e.currentTarget.value)} onKeyDown=${e => e.key === 'Enter' && addTag()} />
        <button class="btn primary" onClick=${addTag}>Add</button>
      </div>`}
    </div>

    <button class="btn primary" disabled=${!d.name.trim() || !!rhythmError} onClick=${save}>Save</button>
    ${item && (confirmDelete
      ? html`<button class="btn secondary" onClick=${remove}>Delete ${item.name} and its history</button>
        <button class="btn quiet" onClick=${() => setConfirmDelete(false)}>Keep it</button>`
      : html`<button class="btn quiet" onClick=${() => setConfirmDelete(true)}>Delete…</button>`)}
  <//>`;
}
