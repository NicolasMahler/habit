// Backup file format. Spec §9.
import { DEFAULT_SETTINGS } from './seed.js';

const APP = 'rhythm';
const VERSION = 1;
const ARRAYS = ['items', 'logs', 'tags'];

export function buildExport(data, now) {
  return { app: APP, version: VERSION, exportedAt: now, items: data.items, logs: data.logs, tags: data.tags, settings: data.settings };
}

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isStr = (x) => typeof x === 'string';
const VALID = {
  items: (i) => isStr(i.id) && (i.kind === 'chore' || i.kind === 'habit') && isStr(i.name) && Array.isArray(i.tagIds),
  logs: (l) => isStr(l.id) && isStr(l.itemId) && isStr(l.at),
  tags: (t) => isStr(t.id) && isStr(t.name),
};

export function parseImport(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw new Error("This file isn't valid JSON"); }
  if (!isObj(file) || file.app !== APP) throw new Error("This isn't a Rhythm backup");
  if (file.version !== VERSION) throw new Error(`Unsupported backup version: ${file.version}`);
  if (!ARRAYS.every(k => Array.isArray(file[k])) || !isObj(file.settings)) throw new Error('This backup is incomplete');
  if (!ARRAYS.every(k => file[k].every(x => isObj(x) && VALID[k](x)))) throw new Error('This backup is damaged');
  return { items: file.items, logs: file.logs, tags: file.tags, settings: { ...DEFAULT_SETTINGS, ...file.settings } };
}

// Spec §9: a calm note in Settings when the last export is over 14 days old (or never, once
// there's something to lose). Nothing pops up.
export function needsBackup(lastBackupAt, hasLogs, now) {
  if (!hasLogs) return false;
  if (!lastBackupAt) return true;
  return now - new Date(lastBackupAt) > 14 * 86400000;
}
