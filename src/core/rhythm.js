// Rhythm: how far each chore is through its own "about every N" interval, and the Up next order.
// Spec §6. Progress is never shown as a number; the UI draws it as a bar filling towards ready.
import { daysBetween } from './dates.js';

const UNIT_DAYS = { days: 1, weeks: 7, months: 30 };

export const rhythmDays = (rhythm) => (rhythm ? rhythm.n * UNIT_DAYS[rhythm.unit] : null);

export function lastDone(itemId, logs) {
  let last = null;
  for (const l of logs) if (l.itemId === itemId && (last === null || l.at > last)) last = l.at;
  return last;
}

// null: no rhythm. Infinity: never done. Otherwise ≥ 0 (a future-dated log counts as just done).
export function progress(item, logs, now) {
  const days = rhythmDays(item.rhythm);
  if (!days) return null;
  const last = lastDone(item.id, logs);
  if (last === null) return Infinity;
  return Math.max(0, daysBetween(last, now)) / days;
}

export const isReady = (p) => p !== null && p >= 1;

const entry = (item, logs, now) => ({ item, progress: progress(item, logs, now), last: lastDone(item.id, logs) });
// Equal Infinity values subtract to NaN; treat as a tie.
const byProgressSafe = (a, b) => {
  const d = b.progress === a.progress ? 0 : b.progress - a.progress;
  return d || a.item.name.localeCompare(b.item.name);
};

export function upNext(items, logs, now, tagId) {
  return items
    .filter(i => i.kind === 'chore' && i.rhythm && i.inUpNext && (!tagId || i.tagIds.includes(tagId)))
    .map(i => entry(i, logs, now))
    .sort(byProgressSafe);
}

// Every chore carrying the habit's linked tag (Up next switch ignored): rhythm chores by progress,
// then the rest by last done, never-done first.
export function linkedChores(habit, items, logs, now) {
  if (!habit.linkTagId) return [];
  const tagged = items.filter(i => i.kind === 'chore' && i.tagIds.includes(habit.linkTagId)).map(i => entry(i, logs, now));
  const withRhythm = tagged.filter(e => e.progress !== null).sort(byProgressSafe);
  const without = tagged.filter(e => e.progress === null)
    .sort((a, b) => (a.last ?? '').localeCompare(b.last ?? '') || a.item.name.localeCompare(b.item.name));
  return [...withRhythm, ...without];
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function ago(days) {
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

// "5 of ~7 days" while filling, "7 days" once ready, "Not done yet" when never done.
export function timeText({ item, progress: p, last }, now) {
  if (last === null) return 'Not done yet';
  const days = Math.max(0, daysBetween(last, now));
  if (p === null) return `last done ${ago(days)}`;
  const r = rhythmDays(item.rhythm);
  if (isReady(p)) return plural(days, 'day');
  if (days === 0) return 'done today';
  if (r >= 180) return `${Math.floor(days / 30)} of ~${Math.round(r / 30)} months`;
  if (r >= 14) return `${Math.floor(days / 7)} of ~${Math.round(r / 7)} weeks`;
  return `${days} of ~${r} days`;
}

// The rhythm box: empty → no rhythm; a whole number ≥ 1 → that; anything else → a gentle note.
export function parseRhythmN(text) {
  const s = text.trim();
  if (s === '') return { n: null };
  if (/^\d+$/.test(s) && Number(s) >= 1) return { n: Number(s) };
  return { error: 'Use whole numbers, e.g. 3 days or 1 week' };
}
