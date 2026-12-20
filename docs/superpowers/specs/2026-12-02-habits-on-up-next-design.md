# Habits on Up next — short design

> **Replaced 2026-12-20** by `2026-12-20-habits-only-up-next-design.md`: Up next is now habits only, as a grid.

Approved by the owner, 2026-12-02. Extends `2026-12-01-habits-chores-design.md` §7 "Up next" and "Add/edit sheet".

## Why
Ticking off a daily habit meant switching to the Habits tab. The owner wants habits on Up next, the screen they open, without crowding the chores.

## Goals
- Every habit is one tap away on Up next.
- Little vertical space: a single horizontally scrolling strip.
- Each habit can show its first letter or an emoji, the owner's choice per habit.

## Non-goals / anti-goals
- No "today" count, no "not done today", no streaks, no totals. The tile shows the all-time count only (owner).
- No per-habit "show in Up next" switch: every habit shows (owner).
- Habits are not mixed into the chore list (owner: a separate section).

## Approaches
1. **Strip of round tiles above the chores (picked).** Saves space, keeps chores sorted by rhythm.
2. Habit rows above the chores, like the Habits tab. Mocked first; the owner asked for the strip instead, to save space.
3. Habits mixed into the chore list. Rejected: habits have no rhythm to sort by, and the owner wanted a separate section.

## Design
**Up next**
- A "Habits" label and strip at the top, above "Ready when you are". Every habit, alphabetical.
- Tile: round icon (letter or emoji) with a small "+" badge, the name under it, "**42** all-time" under that.
- Tap the icon: +1 with the usual undo toast. A second tap within 400ms is ignored (same guard as the chore ticks). Tap the name: opens the habit page. *(My call, so the habit page is reachable from Up next.)*
- The strip scrolls only sideways: `overflow-y: hidden`, and its own scroll doesn't chain into the page sideways. A vertical swipe that starts on the strip still scrolls the page. (owner: it must not scroll vertically)
- Tag chips: a tag gets a chip if it has an Up next chore or a habit. A chip filters both. When no habit matches, the strip and its label hide. *(My call:)* a linked habit also counts as carrying the tag it counts, so "Tidy a room" shows under the Daily tidy chip.
- Empty state "Nothing here yet…" only when there are no habits and no Up next chores. *(My call:)* with habits but no Up next chores, a quiet line under the strip: "Add a chore with a rhythm in Chores and it'll show up here when it's ready."
- Linked habits behave the same; the icon is a direct +1, and chore ticks still count once.

**Habit edit sheet:** a new ICON field: Letter (default) | Emoji. Emoji shows an input; the first emoji typed is kept. Back to Letter clears it. Chores get no icon.

**Data:** habits get an optional `icon` (string or null). Missing = letter. Old backups import unchanged.

**Unchanged:** Habits tab, habit page, chores, linked counting.

## Left to the builder
Tile sizes follow the mock (56px icon, 68px tile, 14px gap). Letter = first character of the trimmed name, uppercased.
