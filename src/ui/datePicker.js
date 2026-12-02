// Sheet for picking a day: "Done on another day…" and changing or deleting a past log.
import { html, useState, useEffect } from '../../vendor/preact-htm.js';
import { toDateInput, fromDateInput } from '../core/dates.js';
import { Sheet } from './components.js';

// mode: 'add' (pick a day to log) or 'edit' (change a log's day, or delete it).
export function DateSheet({ open, mode, title, initialAt, note, onSave, onDelete, onClose }) {
  const today = toDateInput(new Date());
  const [value, setValue] = useState(today);
  useEffect(() => { if (open) setValue(initialAt ? toDateInput(initialAt) : today); }, [open, initialAt]);
  // The picker's max stops future days; this also guards typed or pasted values.
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && value <= today;
  return html`<${Sheet} open=${open} onClose=${onClose}>
    <div class="title">${title}</div>
    ${note && html`<div class="note">${note}</div>`}
    ${onSave && html`<label class="field"><span>DAY</span>
      <input class="inp" type="date" max=${today} value=${value} onInput=${e => setValue(e.currentTarget.value)} /></label>
      <button class="btn primary" disabled=${!valid} onClick=${() => { onClose(); onSave(fromDateInput(value)); }}>
        ${mode === 'add' ? 'Log it' : 'Save'}</button>`}
    ${mode === 'edit' && onDelete && html`<button class="btn secondary" onClick=${() => { onClose(); onDelete(); }}>Delete this entry</button>`}
    <button class="btn quiet" onClick=${onClose}>Cancel</button>
  <//>`;
}
