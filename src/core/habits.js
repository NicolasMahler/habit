// Habits on Up next: which show, which tags get chips, and each habit's icon.
// Spec: docs/superpowers/specs/2026-12-02-habits-on-up-next-design.md

import { dayIndex } from './dates.js';

const isUpNextChore = (i) => i.kind === 'chore' && !!i.rhythm && !!i.inUpNext;

// A habit belongs to its own tags and to the tag it counts (linked habits).
const habitTagIds = (h) => (h.linkTagId ? [...h.tagIds, h.linkTagId] : h.tagIds);

// Every habit (owner: no per-habit switch), alphabetical, narrowed by the tag filter.
export const upNextHabits = (items, tagId) => items
  .filter(i => i.kind === 'habit' && (!tagId || habitTagIds(i).includes(tagId)))
  .sort((a, b) => a.name.localeCompare(b.name));

// Logged on now's local calendar day, its own +1 or counted from a chore. Up next hides these
// until midnight (owner, 2026-12-22).
export function doneToday(itemId, logs, now) {
  const today = dayIndex(now);
  return logs.some(l => l.itemId === itemId && dayIndex(l.at) === today);
}

// Tags worth a chip on Up next: on an Up next chore, or on any habit.
export function chipTagIds(items) {
  const ids = new Set();
  for (const i of items) {
    if (i.kind === 'habit') habitTagIds(i).forEach(id => ids.add(id));
    else if (isUpNextChore(i)) i.tagIds.forEach(id => ids.add(id));
  }
  return ids;
}

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const graphemes = (text) => [...segmenter.segment(text ?? '')].map(s => s.segment);
// Shown as a picture: emoji-style by default, or asked for with U+FE0F, joined with ZWJ, a keycap (1️⃣) or a flag.
// Plain text symbols such as © or ↔ don't count.
const isEmoji = (g) => /\p{Emoji_Presentation}|\uFE0F|\u200D|\u20E3|\p{Regional_Indicator}/u.test(g);

// The first whole emoji in what was typed (skin tones, ZWJ families and flags stay whole), else null.
export const firstEmoji = (text) => graphemes(text).find(isEmoji) ?? null;

// The chosen emoji, else the name's first character (uppercased), else a dot.
export function habitIcon(item) {
  if (item.icon) return item.icon;
  const first = graphemes(item.name.trim())[0];
  if (!first) return '·';
  const up = first.toUpperCase();
  return graphemes(up).length === 1 ? up : first; // ß → SS would overflow the circle
}
