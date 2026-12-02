# Habits on Up next Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A sideways-scrolling strip of habit tiles at the top of Up next, each showing a letter or emoji icon chosen per habit.

**Architecture:** Pure helpers in a new `src/core/habits.js` (which habits show, which tags get chips, the icon, emoji parsing), tested with `node --test`. `upnext.js` renders the strip; `editSheet.js` gains the ICON field. Styles in `styles.css`.

**Tech Stack:** Plain ES modules, Preact + htm (vendored), IndexedDB, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-02-habits-on-up-next-design.md`

## Global Constraints
- No "today" count, no "not done today", no streaks, no totals. Tile count reads "**N** all-time".
- Every habit shows; alphabetical.
- Strip: `overflow-y: hidden`; vertical swipes still scroll the page.
- 400ms double-tap guard on the icon (`tapGuard(400)` from `src/core/nav.js`).
- Bump `CACHE` in `sw.js` and `VERSION` in `src/ui/settings.js` to `rhythm-v6`; add `src/core/habits.js` to `FILES`.
- LF line endings.

## Review Focus
1. A habit with an empty/whitespace name or a name starting with an emoji → the letter falls back sensibly (no blank circle). Test in Task 1.
2. Typing text then an emoji ("hi📖"), or a multi-codepoint emoji (👍🏽, ✍️, 👨‍👩‍👧) → keeps the whole first emoji. Test in Task 1.
3. A remembered tag filter that only has habits (no Up next chores) → still a usable chip. Test in Task 1.
4. Old habits/backups without `icon` → letter. Test in Task 1.
5. Chip filter that matches chores but no habits → strip and label hide (checked in browser, Task 2).

---

### Task 1: Core helpers

**Files:** Create `src/core/habits.js`, `tests/habits.test.js`.

**Interfaces — Produces:**
- `upNextHabits(items, tagId: string|null) -> Item[]` — habits, filtered by tag when given, sorted by `name.localeCompare`.
- `chipTagIds(items) -> Set<string>` — ids of tags on any Up next chore (`kind==='chore' && rhythm && inUpNext`) or any habit.
- `habitIcon(item) -> string` — `item.icon` if set, else first character of trimmed name uppercased (by grapheme), else `'·'`.
- `firstEmoji(text: string) -> string|null` — the first grapheme (Intl.Segmenter) matching `\p{Extended_Pictographic}` or a regional-indicator flag, else null.

- [ ] Step 1: tests — `upNextHabits` filters by tag and sorts; ignores chores. `chipTagIds` includes a tag used only by a habit, excludes a tag only on a chore without rhythm or with `inUpNext:false`. `habitIcon`: `{name:' read'}`→`'R'`, `{name:'read', icon:'📖'}`→`'📖'`, `{name:'  '}`→`'·'`, `{name:'📖 Read'}`→`'📖'`. `firstEmoji`: `'📖'`→`'📖'`, `'hi📖x'`→`'📖'`, `'👍🏽'`→`'👍🏽'`, `'✍️'`→`'✍️'`, `'👨‍👩‍👧'`→`'👨‍👩‍👧'`, `'abc'`→null, `''`→null.
- [ ] Step 2: `node --test tests/habits.test.js` → FAIL (module missing).
- [ ] Step 3: implement.
- [ ] Step 4: `node --test` → all pass.
- [ ] Step 5: commit.

### Task 2: Strip on Up next

**Files:** Modify `src/ui/upnext.js`, `styles.css`, `sw.js`, `src/ui/settings.js`.

**Consumes:** Task 1 helpers; `useDone()` from `all.js`; `counts()`.

- [ ] Chips from `chipTagIds`; filter validity uses the same set.
- [ ] `HabitStrip` above "Ready when you are": label "Habits", `.hstrip` of `.htile` (icon button with `+` badge → `tickOk() && done(id)`; name button → `nav.open('habit', id)`; "<em>N</em> all-time"). Hidden when the filtered list is empty.
- [ ] Empty state: "Nothing here yet…" only with no habits and no Up next chores at all; with habits but no Up next chores, a `.note` line under the strip: "Add a chore with a rhythm in All and it'll show up here when it's ready."
- [ ] CSS from the mock: 68px tile, 56px icon, 14px gap, `overflow-x:auto; overflow-y:hidden; overscroll-behavior-x:contain`, edge-to-edge with 20px inset.
- [ ] Bump to `rhythm-v6`, add `src/core/habits.js` to FILES; `node --test` → pass (sw test checks VERSION and FILES exist).
- [ ] Browser check at 375px; commit.

### Task 3: ICON field

**Files:** Modify `src/ui/editSheet.js`, `styles.css` if needed.

- [ ] Habits only: field "ICON" with `Segmented` Letter | Emoji (Letter shows the letter preview; Emoji shows an input, `inputmode` default, placeholder "Type an emoji", storing `firstEmoji(value)`). Switching to Letter sets `icon: null`. `blank()` gets `icon: null`; chores save with `icon: null`.
- [ ] Emoji mode with nothing valid typed saves as Letter (icon null).
- [ ] `node --test` → pass; browser check; commit.
