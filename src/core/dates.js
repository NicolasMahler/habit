// Local calendar-day arithmetic. A "day" is the owner's local calendar day, so 23:50 → 00:10
// is one day, and clock changes never add or drop one.

const DAY_MS = 86400000;
// A bare "YYYY-MM-DD" (what a date picker gives) means that local day; JS would read it as UTC midnight.
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const asDate = (d) => {
  if (d instanceof Date) return d;
  const m = typeof d === 'string' && DATE_ONLY.exec(d);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : new Date(d);
};

// Whole local days since 1970-01-01. Built from the local Y/M/D through Date.UTC, so DST can't shift it.
export function dayIndex(d) {
  const x = asDate(d);
  return Math.round(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / DAY_MS);
}

export const daysBetween = (a, b) => dayIndex(b) - dayIndex(a);

// Monday 00:00 local of the week containing d.
export function startOfWeek(d) {
  const x = asDate(d);
  const back = (x.getDay() + 6) % 7; // Mon → 0 … Sun → 6
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() - back);
}

export function startOfMonth(d) {
  const x = asDate(d);
  return new Date(x.getFullYear(), x.getMonth(), 1);
}

const pad = (n) => String(n).padStart(2, '0');

// <input type="date"> value ("YYYY-MM-DD") for the local day of d.
export function toDateInput(d) {
  const x = asDate(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

// A picked day becomes a log at local noon (spec §7: backdated logs are placed at noon).
export const fromDateInput = (s) => asDate(s).toISOString();

// Time until the next local midnight (a clock change shortens or lengthens that day).
export function msToMidnight(now) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;
}
