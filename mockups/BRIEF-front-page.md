# Brief: habits-only front page + chore picker sheet (static mockup)

Rhythm is a small personal phone app (PWA) for habits and chores. Calm, soft, airy; nothing red, no streaks,
nothing that nags ("overdue", "late", "missed" are banned words). The owner wants the FRONT PAGE ("Up next" tab)
redesigned to show ONLY HABITS. Chores no longer list on the front page.

Tapping a habit:
- If the habit has chores attached (it counts chores carrying a tag, e.g. habit "Plant care" counts chores
  tagged "Plants"), a bottom-sheet POP-UP opens. It lets the owner pick which chore they just did (ticking a chore
  also counts +1 for the habit), or just log a plain +1 for the habit itself. Chores that are ready
  (their rhythm has come round) come first and use the warm colour; the rest are calm/cool.
  The sheet can be dismissed (tap the dim backdrop, or a Cancel/close).
- If the habit has NO chores attached, tapping just logs +1 immediately and a small toast appears at the
  bottom: "Read ✓" with an "Undo" action.
- Tapping somewhere secondary (e.g. the name, or a small chevron/"…") opens the habit's own page — show how,
  but it doesn't need to be drawn.

## Deliverable
ONE self-contained HTML file at the path you are given. No external requests (no web fonts, no CDNs, no images;
emoji are fine). Inline all CSS. Page width ~1200px, showing THREE phone frames side by side (each 390×844,
rounded corners, light shadow, label above each):
  1. "Front page" — habits only.
  2. "Tap a habit with chores" — the front page dimmed with the chore-picker sheet open for "Plant care".
  3. "Tap a habit without chores" — front page with the toast "Read ✓  Undo" shown.
Below the frames, 2–4 short sentences explaining the design choices. Optional: make it interactive
(tapping works in the mock), but the three static frames are required.

Each phone frame shows: status-bar space at top, the screen content, and the bottom tab bar with five
tabs: Up next (selected), Habits, Chores, Tags, Settings (text labels, 11px; selected one in accent colour, bold).

## Visual language (MUST use — copy these tokens)
```
--bg:#f4f2ee; --text:#24303a; --muted:#8a929a; --soft:#5b6872; --chip:#e7e3db; --accent:#2f5a72; --on-accent:#f4f2ee;
--warm:#a86b3c; --warm-from:#d7b88c; --warm-to:#a86b3c; --cool-from:#9db7c4; --cool-to:#2f5a72;
--track:#e2ded6; --ring:#cfc9bd; --nav:#fbfaf8; --sheet:#fbfaf8; --line:#e2ded6;
font: 15px/1.4 "Avenir Next", Avenir, "Segoe UI", system-ui, -apple-system, sans-serif;
```
- Header: small eyebrow "SUNDAY 20 DECEMBER" (11px, muted, letter-spacing .06em), then title "Up next" 30px weight 600.
- Rhythm bar: 6px rounded track (--track) with a fill gradient: cool (--cool-from → --cool-to) when not ready,
  warm (--warm-from → --warm-to) and full when ready.
- Round tick buttons: 36px circle, 2px border (--ring, or --warm when ready) with a checkmark.
- Bottom sheet: --sheet background, 26px top corner radius, backdrop rgba(10,14,20,.45), title 20px weight 600.
- Primary button: --accent background, --on-accent text, 14px radius, 13px padding, weight 600.
- Habit icon: a circle (--chip background) with an emoji, or the name's first letter if no emoji.
- Counts are shown as a bold number then muted words, e.g. "<b>14</b> all-time", "<b>3</b> this week".
  Chores in the sheet show times done all-time, e.g. "<b>14</b> times", or "Not done yet".
- Names must NEVER be truncated with "…": wrap them. "Call a family member" and "Positivity Journal" must show in full.

## Sample data (use exactly this)
Habits (alphabetical):
- 🧘 Stretch — 41 all-time, 4 this week — no chores
- 📓 Positivity Journal — 63 all-time, 5 this week — no chores
- 🪴 Plant care — 52 all-time, 3 this week — counts chores tagged "Plants":
    - Water monstera — every 7 days — READY — 14 times
    - Mist the ferns — every 3 days — READY — 30 times
    - Repot cactus — every 6 months — coming (2 of ~6 months) — 1 time
- R (no emoji) Read — 88 all-time, 6 this week — no chores
- 🧹 Tidy up — 120 all-time, 9 this week — counts chores tagged "Daily tidy":
    - Hoover downstairs — READY — 31 times
    - Wipe kitchen — coming (1 of ~2 days) — 45 times
    - Change bedsheets — coming (5 of ~7 days) — 22 times
- 📞 Call a family member — 12 all-time, 1 this week — no chores
(Sort them alphabetically on the page: Call a family member, Plant care, Positivity Journal, Read, Stretch, Tidy up.)

A habit with ready chores may show a subtle warm hint on the front page (e.g. "2 ready"), never a red badge.

## Your design direction
DIRECTION_PLACEHOLDER

Quality bar: it should look like a real, polished iOS app screen, consistent spacing (20px side padding),
nothing overlapping, nothing cut off, readable text. Write the file, then reply with just the path and
one sentence describing the design.
