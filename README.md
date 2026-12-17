# Tempo

A personal desk clock and offline time toolkit. React, TypeScript, Vite and Zustand.
No login, tracking or API required.

## Local development

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For a production preview run `npm run build` and `npm run preview`.
Run `npm test` for unit tests. After building, `node smoke.mjs` uses installed Chrome locally or Playwright Chromium with CI=true. The smoke test needs port 4173.

## Cloudflare Workers with Static Assets

Workers Builds watches `main` in `ver1812/tempo`. From the repository root, Cloudflare runs
`npm run build` followed by `npx wrangler deploy --name tempo --assets ./dist`.
Only the built static files are published. GitHub Actions verifies changes separately.

After the DNS migration, attach `tempo.vighneshsadvilkar.com` as a custom domain on the
`tempo` Worker. Install the PWA from the permanent domain for daily use.

## Everyday use

Click the countdown time to edit. Use Settings for routines, custom alarms, wake lock and backups.
1–4 select tools, Space starts or pauses, L records a lap, R resets, F toggles fullscreen,
M mutes a completed alarm and comma opens settings. Dismissal is required even with automatic phase starts.

Load online once before going offline. Install via the browser menu or Add to Home Screen.
A sleeping device or suspended browser may delay alarms. Closing the app prevents ringing until reopened.
Wake locks require a supported visible browser and may be released by the OS.
Browser storage belongs to each origin. Export a backup before switching domains.
The JSON includes preferences, sounds and history, excluding running timers and laps. Export laps separately to CSV.
