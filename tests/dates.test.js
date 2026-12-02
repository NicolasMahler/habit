import { test } from 'node:test';
import assert from 'node:assert/strict';

// A timezone with daylight saving, so the clock-change cases are real.
process.env.TZ = 'Europe/London';
const { dayIndex, daysBetween, startOfWeek, startOfMonth } = await import('../src/core/dates.js');

test('the timezone switch took effect (guards the DST tests below)', () => {
  assert.equal(new Date(2026, 6, 1).getTimezoneOffset(), -60);
  assert.equal(new Date(2026, 0, 1).getTimezoneOffset(), 0);
});

test('just before and just after midnight are one calendar day apart', () => {
  assert.equal(daysBetween(new Date(2026, 11, 1, 23, 50), new Date(2026, 11, 2, 0, 10)), 1);
});

test('two times on the same day are zero days apart', () => {
  assert.equal(daysBetween(new Date(2026, 11, 2, 0, 1), new Date(2026, 11, 2, 23, 59)), 0);
  assert.equal(dayIndex(new Date(2026, 11, 2, 0, 1)), dayIndex(new Date(2026, 11, 2, 23, 59)));
});

test('the spring clock change neither gains nor loses a day', () => {
  assert.equal(daysBetween(new Date(2026, 2, 28, 12), new Date(2026, 2, 30, 12)), 2);
  assert.equal(daysBetween(new Date(2026, 2, 28, 23, 30), new Date(2026, 2, 29, 0, 30)), 1);
});

test('the autumn clock change neither gains nor loses a day', () => {
  assert.equal(daysBetween(new Date(2026, 9, 24, 12), new Date(2026, 9, 26, 12)), 2);
  assert.equal(daysBetween(new Date(2026, 9, 25, 0, 30), new Date(2026, 9, 25, 23, 30)), 0);
});

test('ISO strings are read as the local day they fall on', () => {
  const at = new Date(2026, 11, 1, 23, 50).toISOString();
  assert.equal(dayIndex(at), dayIndex(new Date(2026, 11, 1)));
});

test('weeks start on Monday', () => {
  assert.deepEqual(startOfWeek(new Date(2026, 11, 6, 15)), new Date(2026, 10, 30)); // Sunday → Mon 30 Nov
  assert.deepEqual(startOfWeek(new Date(2026, 10, 30, 9)), new Date(2026, 10, 30)); // Monday → itself
  assert.deepEqual(startOfWeek(new Date(2026, 11, 2)), new Date(2026, 10, 30));
});

test('months start on the 1st at midnight', () => {
  assert.deepEqual(startOfMonth(new Date(2026, 11, 17, 8)), new Date(2026, 11, 1));
});

test('a date-only string (from a date picker) is that local calendar day, not UTC midnight', () => {
  process.env.TZ = 'America/Los_Angeles';
  assert.equal(new Date(2026, 11, 2).getTimezoneOffset(), 480); // guard: timezone really switched
  assert.equal(dayIndex('2026-12-02'), dayIndex(new Date(2026, 11, 2, 12)));
  process.env.TZ = 'Europe/London';
});

test('date picker values convert to and from a log time at local noon', async () => {
  const { toDateInput, fromDateInput } = await import('../src/core/dates.js');
  assert.equal(toDateInput(new Date(2026, 11, 2, 23, 50)), '2026-12-02');
  assert.equal(toDateInput(new Date(2026, 0, 5, 0, 10).toISOString()), '2026-01-05');
  assert.equal(fromDateInput('2026-11-24'), new Date(2026, 10, 24, 12).toISOString());
});

test('msToMidnight counts down to the next local midnight, across a clock change too', async () => {
  const { msToMidnight } = await import('../src/core/dates.js');
  assert.equal(msToMidnight(new Date(2026, 11, 2, 23, 50)), 10 * 60000);
  // 28 Mar 2027 in London loses an hour at 01:00; midnight after is still the next local midnight
  const before = new Date(2027, 2, 28, 0, 30);
  assert.equal(new Date(before.getTime() + msToMidnight(before)).getDate(), 29);
  assert.equal(new Date(before.getTime() + msToMidnight(before)).getHours(), 0);
});
