// Settings: appearance, backup export/import, version. Spec §9.
import { html, useState } from '../../vendor/preact-htm.js';
import { useData } from '../data/store.js';
import { buildExport, parseImport, needsBackup } from '../core/backup.js';
import { toDateInput } from '../core/dates.js';
import { Header, Segmented, todayEyebrow } from './components.js';
import { dayLabel } from './chorePage.js';

const VERSION = 'rhythm-v13'; // kept equal to CACHE in sw.js (tests/sw.test.js checks)

async function shareOrDownload(text, filename) {
  const file = new File([text], filename, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false; // closed the share sheet
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

export function SettingsScreen() {
  const { items, logs, tags, settings, actions } = useData();
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const [pending, setPending] = useState(null); // parsed backup awaiting the second tap

  const doExport = async () => {
    setErr(null); setMsg(null);
    const now = new Date();
    const at = now.toISOString();
    const text = JSON.stringify(buildExport({ items, logs, tags, settings: { ...settings, lastBackupAt: at } }, at), null, 1);
    if (await shareOrDownload(text, `rhythm-backup-${toDateInput(now)}.json`)) {
      await actions.saveSettings({ ...settings, lastBackupAt: at });
      setMsg('Backup saved.');
    }
  };

  const pick = async (e) => {
    setErr(null); setMsg(null); setPending(null);
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try { setPending(parseImport(await file.text())); } catch (x) { setErr(x.message); }
  };

  const doImport = async () => {
    const data = pending;
    setPending(null);
    try { await actions.replaceAll(data); setMsg('Backup restored.'); } catch (x) { setErr(x.message); }
  };

  const last = settings.lastBackupAt;
  return html`<div class="screen">
    <${Header} eyebrow=${todayEyebrow()} title="Settings" />

    <div class="lbl">Appearance</div>
    <${Segmented} label="Appearance" value=${settings.appearance}
      options=${[{ value: 'auto', label: 'Auto' }, { value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }]}
      onChange=${(v) => actions.saveSettings({ ...settings, appearance: v })} />
    <div class="small">Auto follows your phone's light and dark setting.</div>

    <div class="lbl">Chores</div>
    <${Segmented} label="Tag groups start" value=${settings.choreGroups}
      options=${[{ value: 'closed', label: 'Closed' }, { value: 'open', label: 'Open' }]}
      onChange=${(v) => actions.saveSettings({ ...settings, choreGroups: v })} />
    <div class="small">How the tag groups on the Chores tab start. Tap a group's name to open or close it.</div>

    <div class="lbl">Backup</div>
    <div class="muted">Last backup: ${last ? dayLabel(last) : 'never'}</div>
    ${needsBackup(last, logs.length > 0, new Date()) && html`<div class="calm">It's been a while since your last backup.</div>`}
    <button class="btn primary" onClick=${doExport}>Export backup</button>
    ${pending
      ? html`<div class="calm">Replace everything on this phone with this backup?</div>
          <button class="btn primary" onClick=${doImport}>Yes, replace everything</button>
          <button class="btn quiet" onClick=${() => setPending(null)}>Cancel</button>`
      : html`<label class="btn secondary">Import backup
          <input type="file" accept="application/json,.json" hidden onChange=${pick} /></label>`}
    ${msg && html`<div class="muted" role="status">${msg}</div>`}
    ${err && html`<div class="calm" role="alert">${err}</div>`}

    <div class="small">Rhythm · ${VERSION}</div>
  </div>`;
}
