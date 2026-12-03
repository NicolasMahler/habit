# Rhythm

A small home-screen app for iPhone that keeps household chores, plant care and habits in one place.
It counts the **times** you do things. It never counts the days you didn't.

- **Up next**: every habit in a strip you can tap, then the chores you've chosen to keep in view, sorted by how far through their own rhythm each one is.
- **Habits**: things you'd like to do more often, shown as counts for this week, this month and all time.
  A habit can also count every chore with a given tag. For example, "Tidy a room" counts any chore tagged *Daily tidy*.
- **Chores**: every chore, grouped by tag.
- **Tags**: create, rename and remove tags.
- **Settings**: Day, Night or Auto appearance, and backup export and import.

Everything stays on the phone in IndexedDB. There is no account and no server.

Design doc: `docs/superpowers/specs/2026-12-01-habits-chores-design.md`.

## Use it on an iPhone

1. Open https://nicolasmahler.github.io/habit/ in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open Rhythm from the home screen icon, not from a Safari tab.
   Safari keeps a tab's data apart from the home-screen app's data, and may clear it after a few weeks of not being used.
4. Export a backup now and then (Settings → Export backup). Settings shows a gentle note when it's been over two weeks.

When a new version is published, the app shows a banner offering to reload.

## Run it locally

```
node tools/serve.mjs     # http://localhost:8081
npm test                 # node --test, no dependencies
```

No build step: plain ES modules, with Preact + htm vendored in `vendor/`.
The service worker only registers away from localhost.

## Publish

GitHub Pages: Settings → Pages → *Deploy from a branch* → `main`, `/ (root)`.
When you change any app file, bump `CACHE` in `sw.js` (and `VERSION` in `src/ui/settings.js`, which a test keeps in step).
Then phones pick up the change on their next launch.
