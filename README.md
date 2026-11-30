# لوحة تقييم أداء الفرع — melsayeh82.github.io

Built Vite/React bundle served by GitHub Pages. The source project is not in this repo.

## Deploy invariant (important)

`version.json` `id` must always equal the build id baked into the JS bundle
(`const Ha = "..."` in `assets/index-*.js`). The app polls `version.json` every
60s and on focus; if its `id` differs from the baked one, every open tab
reloads. Bumping `version.json` WITHOUT rebuilding the bundle therefore makes
open tabs reload forever. Only change `version.json` together with a fresh
bundle from a real build.

## PWA files (added Nov 30, 2026)

- `manifest.webmanifest` — Arabic name, standalone display, theme `#7c3aed`.
- `sw.js` — service worker. version.json: network-only, never cached.
  Navigations: network-first, cached `index.html` only as offline fallback.
  Only `assets/*` (hashed) is cache-first. Icons/manifest: network-first with
  offline fallback.
- `icons/` — generated app icons (192/512, maskable, apple-touch-icon).
- `index.html` — PWA meta tags + inline script: SW registration and the
  "ثبّت التطبيق" install button (beforeinstallprompt on Android/desktop;
  share → add-to-home-screen tip on iOS Safari).

The old path `/nbe-branch-appraisal/` is a separate repo and must keep working.
