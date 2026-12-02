// Local calendar-day arithmetic. A "day" is the owner's local calendar day, so 23:50 → 00:10
// is one day, and clock changes never add or drop one.

const DAY_MS = 86400000;
const asDate = (d) => (d instanceof Date ? d : new Date(d));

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
