// Times-done counts (habits always count times, never distinct days), longest run, history.
import { dayIndex, startOfWeek, startOfMonth } from './dates.js';

const own = (itemId, logs) => logs.filter(l => l.itemId === itemId);

export function counts(itemId, logs, now) {
  const mine = own(itemId, logs);
  const week = startOfWeek(now).getTime(), month = startOfMonth(now).getTime();
  let w = 0, m = 0;
  for (const l of mine) {
    const t = new Date(l.at).getTime();
    if (t >= week) w++;
    if (t >= month) m++;
  }
  return { week: w, month: m, all: mine.length };
}

// Most consecutive local calendar days with at least one log.
export function longestRun(itemId, logs) {
  const days = [...new Set(own(itemId, logs).map(l => dayIndex(l.at)))].sort((a, b) => a - b);
  let best = 0, run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

export const history = (itemId, logs) => own(itemId, logs).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
