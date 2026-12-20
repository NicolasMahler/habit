# Habits & Chores: design

Date: 2026-12-01 · Status: draft for approval

Working name: **Rhythm** (my call, easy to change).

## 1. What it is and why

This is a personal iPhone app that combines a **habit tracker** with **household chores and plant care**. It replaces store apps that rely on streaks and overdue warnings.

The owner wants the app to feel **positive**. Streaks, overdue markers and "you missed…" counts create guilt and a sense of failure. The app counts **how many times you've done something** and quietly shows what is ready to do next. It never scolds.

It is the third app in the owner's set, after the Strength Tracker ("Workout") and Fantasy Helper. It follows Workout's pattern: a home-screen web app, offline, with data kept on the phone.

## 2. Goals, non-goals, anti-goals

**Goals**
- One tap logs a chore or a habit.
- For chores, a calm view of what's ready now and what's coming up, fair across chores with very different rhythms (every 2 days vs every 3 months).
- For habits, counts of times done.
- Tags the owner creates and edits in the app, used to filter and to link a habit to a group of chores.
- Works offline, keeps data on the phone, and can be backed up to a file.

**Non-goals**
- Reminders or notifications. A home-screen web app can't schedule local notifications, and push would need a server.
- Sync, accounts, sharing, multiple users.
- Widgets, Apple Health, Siri.
- Targets or goals for habits ("3 a week").

**Anti-goals** (if any of these happen, the app has failed even if it works)
- Streaks shown up front. The only streak-like number is "Longest run" on a habit's own page, in small type at the bottom.
- Red, "overdue", "late", "missed", or a count of missed days or times anywhere.
- An overall "you've done X things this week" total. The owner explicitly removed it.
- Anything that makes a skipped day feel like a failure.

## 3. Constraints

- iPhone, installed from Safari with "Add to Home Screen". It must work fully offline after the first load.
- iOS can clear web app storage, so export/import backup is essential (see §9).
- Data logged in a Safari tab is kept separately from data in the home-screen app (same caveat as Workout's README).
- Hosted on GitHub Pages under `/<repo-name>/`, like Workout. It is a new repo on the same account, so it **shares the `<user>.github.io` origin** with Workout (and Fantasy Helper). Consequences, decided with the owner:
  - **Workout's `sw.js` gets a one-line fix (approved by the owner).** Its activate handler currently deletes *every* cache that isn't its own, which would wipe this app's offline cache on each Workout update. It will only delete caches with Workout's own prefix (`st-`). This is part of the build, and the owner pushes a Workout update once.
  - This app's service worker uses its own cache prefix (`rhythm-`) and only deletes its own old caches.
  - IndexedDB database name and localStorage keys are prefixed (`rhythm-…`), so they never collide with Workout's (which already uses `localStorage 'theme'`).
- The project will live alongside the others, e.g. `Documents\Code\Rhythm`, before building starts.

## 4. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | **Workout's setup:** plain ES modules, Preact + htm vendored, no build step; IndexedDB through a small wrapper; `node --test` tests; a cache-first service worker. | The same kind of app at the same scale. Its storage layer, backup, bottom sheet, update banner, viewport fix and dev server can be reused nearly as-is. Queries are hand-written JS, which is fine for hundreds of items and thousands of logs. |
| B | Fantasy Helper's setup: Svelte + Vite + SQLite (wasm, OPFS). | Better for complex relational queries, but overkill here. It adds a build step and a one-tab-owns-the-database limitation. |
| C | Fresh setup | Rejected: it means solving iOS issues again that Workout already handles (connection drops in the background, launch-height bug). |

The owner chose **A**.

## 5. The model

### Items
Every item is either a **Chore** or a **Habit**, chosen when it's created. *(My call)* The kind can only be changed while the item has no logs. After that the switch is disabled, with a note saying to make a new item instead. This keeps counts from changing silently.

| Field | Chore | Habit |
|---|---|---|
| name | ✓ | ✓ |
| tags (0..n) | ✓ | ✓ |
| rhythm: "about every N days" | optional | — |
| show in Up next (switch) | ✓, only when it has a rhythm | — |
| also count chores tagged … (one tag, optional) | — | ✓ |

- Plants are ordinary chores, e.g. "Water monstera, every 7 days, tagged Plants". No special type.
- *(My call)* The rhythm is entered as a number plus a unit: days, weeks or months. It is stored as days (week = 7, month = 30).
- A chore with no rhythm, or with "Show in Up next" off, never appears in Up next. "Clean the oven" and "Clear the gutters" are examples of what the owner wants kept off it. These still live in **Chores**, can be ticked there, and are counted.

### Logs ("times done")
- A log is one "done" event: item, date-time.
- Habits always count **times**, never distinct days. Three rooms tidied today means 3.
- **Linked habits:** when a chore carrying the habit's linked tag is logged, a log is also written for the habit, pointing back to the chore log. Undoing or deleting the chore log also removes the habit log, and *(my call)* changing the chore log's date moves the habit log with it. A habit log fed by a chore is only ever changed through its chore log. *(My call: logs are written when the chore is done, not worked out later from current tags. That way counts never change silently when tags are edited. Linking a habit to a tag only counts from then on.)*
- A habit can also be logged directly with **+1**, for example tidying something that isn't a listed room.

### Tags
- The owner creates, renames and deletes tags in the app, in the add/edit sheet ("+ New tag") and in the **Tags** tab.
- Deleting a tag removes it from items and unlinks any habit using it. Past logs stay.

## 6. Rhythm and the Up next order

- **Progress** = whole days since last done ÷ rhythm in days. Calendar days, local time, so "done yesterday at 23:00" counts as 1 day.
- **Ready** means progress ≥ 1.
- A chore that has never been done counts as Ready and shows "Not done yet".
- Up next is sorted by progress, highest first. This is what makes a 3-day chore and a 3-month chore comparable: the list order reflects how far each is through its own rhythm.
- The UI never shows the percentage. It shows a **bar filling towards ready**, plus text like "5 of ~7 days" or "6 of ~13 weeks". When ready, the bar turns the warm colour and the text reads e.g. "7 days". Past 100% the bar stays full. Nothing grows, flashes or changes colour further, and the text never says "overdue" or "late".

## 7. Screens

There are five tabs at the bottom: **Up next · Habits · Chores · Tags · Settings**. *(Owner, 2026-12-03: the All tab was split into Chores and Tags, because a Habits tab with no Chores tab was confusing.)*

### Up next (opening screen)
> **Replaced 2026-12-20** by `2026-12-20-habits-only-up-next-design.md` (habits only, with a chore picker). The notes below describe the earlier chore list.

- Date eyebrow, title "Up next". No summary line.
- **Tag filter chips:** "All" plus each tag that has at least one Up next chore. *(My call: the last filter is remembered.)*
- Group **"Ready when you are"**: ready chores with a full warm bar and a warm round tick.
- Group **"Coming up"**: the rest, in the same order, with a cool blue bar and a neutral round tick.
- Each row shows the name, how many times it has been done all-time (e.g. "**14** times", or "Not done yet"), the bar, and a round tick on the right. A habit page's chore rows show the same. The time text ("5 of ~7 days") stays on the chore's own page. *(Owner's change, 2026-12-14.)*
- **Tap the tick:** logs it now, the bar empties, the row moves to its new place, and an **undo toast** shows for about 5 seconds.
- **Tap the name:** opens the chore page.
- Empty state: a friendly prompt to add a first chore.

### Habits
- A list of habits, each showing its all-time count ("**42** all-time") and a round **+** on the right. This week and this month are on the habit's own page (owner, 2026-12-02).
- **+** logs one, with an undo toast. Tapping the name opens the habit page.
- Weeks start on Monday *(my call)*. Months are calendar months.

### Habit page
- Back link, name, and for linked habits the subtitle "Also counts chores tagged *Daily tidy*".
- Three count boxes: **this week / this month / all-time**.
- Add button:
  - ordinary habit: a full-width **"+1"** button.
  - linked habit: a small **"+1" pill** under the counts, so the chore list is the main thing.
- Linked habits only: **"Up next · *tag*"**, showing *(my call)* **every** chore with that tag, whether or not it's switched on for the main Up next. Chores with a rhythm come first with bars and ticks, sorted as in §6. Chores without a rhythm follow with a tick and "last done …" but no bar, least recently done first. Ticking one counts for both.
- **History** list, showing which chore fed each linked log ("Today · Tidy bedroom"). *(My call)* Direct +1 logs can be tapped to change their date or delete them, as on the chore page. Tapping a chore-fed log opens that chore log's edit instead, so the pair stays consistent.
- **"Longest run: N days"** in small muted text at the bottom (most consecutive calendar days with at least one log). No current-streak number anywhere.
- Edit is in the top corner.

### Chore page
- Back link, name, subtitle "*Tag* · about every 7 days".
- Its rhythm bar with the time text.
- Count boxes: **times all-time / this month**.
- **Done** button, and a **"Done on another day…"** link that opens a date picker; a backdated log is placed at noon of that day *(my call)*.
- **History:** a list of past logs (date and "N days ago"). Tapping one lets you change its date or delete it.
- Edit is in the top corner.

### Chores
- Every chore grouped by tag (a chore with several tags appears under each; untagged chores go under "No tag"). Each row shows its rhythm or "Not in Up next", last done, and count. Chores not in Up next get a tick here so they can be logged without opening them.
- A **New chore** button at the top opens the add sheet.
- Tap a tag group's name to fold or unfold it; each name shows how many chores it holds. Settings → Chores chooses whether groups start Closed (default) or Open. Groups you tap stay that way until the app is closed.

### Tags
- Create, rename and delete tags.

### Add/edit sheet (bottom sheet)
- Name; Kind (Chore | Habit segmented control).
- Chore: About every [N] [days/weeks/months] (optional); "Show in Up next" switch (only active when a rhythm is set; on by default once one is).
- Habit: "Also count chores tagged…" (none or one tag).
- Tags: chips to toggle, plus "+ New tag".
- Save. In edit mode, **Delete** asks for confirmation and deletes the item and its logs. Habit logs that came from a deleted chore stay, so habit counts don't drop.

### Settings
- **Appearance: Auto (follows the phone) / Day / Night.** Auto is the default.
- **Backup:** Export and Import (see §9), plus the date of the last export.
- About/version and the update banner behaviour, as in Workout.

## 8. Look: "Rhythm bars"

Chosen from mockups (kept in `.superpowers/brainstorm/`, file `rhythm-screens.html` / `add-button.html`).

- Soft and airy, not Swiss Night's hard rules. Rounded shapes, no heavy borders, humanist sans type (Avenir Next on iPhone, with a system fallback).
- Rhythm bars are 7px rounded tracks with a gradient fill. Cool blue while filling, warm copper/amber when ready.
- Round tick buttons (32px circles with a ✓). Neutral ring while coming up, warm ring when ready. The ✓ animates on tap.
- Pills for tag chips. Rounded count boxes. A rounded primary button. The bottom sheet has rounded top corners.

| Token | Day | Night |
|---|---|---|
| background | `#f4f2ee` | `#1b2027` |
| text | `#24303a` | `#e4e8ec` |
| muted text | `#8a929a` | `#7f8994` |
| chip / field / count box | `#e7e3db` | `#262d36` |
| accent (selected chip, primary button, active tab) | `#2f5a72` slate blue | `#d3a66f` amber |
| warm "ready" | `#a86b3c` → `#d7b88c` | `#e0b47c` ← `#a87a45` |
| cool bar | `#9db7c4` → `#2f5a72` | `#3f6378` → `#7fa6bd` |
| bar track | `#e2ded6` | `#2a323c` |
| tab bar / sheet | `#fbfaf8` | `#20262e` / `#232a33` |

## 9. Data and backup

- IndexedDB stores: `items`, `logs`, `tags`, `settings`, with the same retry-on-dropped-connection wrapper as Workout.
- Export is one JSON file (`app`, `version`, `exportedAt`, arrays, settings). Import validates it and **replaces everything** in one transaction, after a confirmation.
- Gentle backup reminder: if the last export was more than 14 days ago, Settings shows a calm one-line note. Nothing pops up and nothing is red.
- `navigator.storage.persist()` is requested on launch.

## 10. Left to the builder

- Exact copy for empty states and toasts. Keep it warm, never scolding.
- Animation details: tick, bar emptying, row re-sorting, sheet slide. Keep them light and respect reduced-motion settings.
- App icon, final name, and manifest details.
- Seed data for development, like Workout's demo backup.
- Test coverage of the pure logic: progress and order, counts by week/month, longest run, linked-habit logging and undo, backup validation.
