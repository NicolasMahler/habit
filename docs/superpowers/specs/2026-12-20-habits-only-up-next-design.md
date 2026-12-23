# Up next: habits only, with a chore picker — short design

Approved by the owner, 2026-12-20. Replaces `2026-12-01-habits-chores-design.md` §7 "Up next" and
`2026-12-02-habits-on-up-next-design.md` (the habits strip). Mock: `mockups/front-b.html` (kept out of the published site; see commit 4e47b68)
(five directions were mocked; the owner picked B, big circles, then trimmed it).

## Why
Chores fell below the fold on Up next. The owner wants the opening screen to be habits only; a chore
is logged by picking it from the habit that counts it.

## The screen
- Date eyebrow, title "Up next". No tag chips (owner's mock had none).
- Every habit, alphabetical, three across: an 84px circle with the habit's icon (emoji or first
  letter), the name under it (wraps, never cut off), and "**N** all-time" under the name.
- No "this week" counts and no "N ready" hint or warm ring (owner).
- **Tap the circle:**
  - The habit counts chores (a linked tag with at least one chore): a bottom sheet opens with the
    habit's icon and name, "Tick what you just did, or log a plain +1.", then each linked chore as
    a card: name, "**N** times" all-time (or "Not done yet"), the rhythm bar and a round tick.
    Ready chores come first and are warm; the rest are cool. Tapping a card logs that chore (which
    also counts +1 for the habit), closes the sheet and shows the undo toast. **Just +1** logs the
    habit alone. **Cancel** or the backdrop closes it.
  - Otherwise: logs +1 at once, with the undo toast.
- **Tap the name:** opens the habit's page.
- **Done today:** a habit logged on today's local calendar day (its own +1, or a chore it counts)
  moves to a **"Done today"** section under the rest until midnight: same tiles, quieter (outlined
  circle, a small check). It can still be tapped, and a second time today counts too. Undo moves it
  back. When every habit is done, a quiet note "That's everything for today." sits above the
  section. *(Owner, 2026-12-22; "Done today" section 2026-12-23.)*
- Empty state: "No habits yet. Add one in Habits and it'll show up here."

## What moved
- Chores no longer list on Up next. They are logged from the picker, a habit page, the Chores tab
  (a tick on chores not in Up next) or the chore's own page.
- The "Show in Up next" switch and the remembered tag filter are now unused by this screen.
