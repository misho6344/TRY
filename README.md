# TRY

A short reaction-timing game with a cowboy comedy story. Stop the timer at the hidden target time.

## Folders

- `დონე1/` — Level 1. Node.js server (`server.js`), SQLite database (`try.db`), accounts, leaderboard, and the static game in `public/`.
- `დონე2/` — Level 2 (football with frogs). Static front end only, no server.
- `admin/` — Admin panel (runs on port 3001).
- `გეგმა/` — Game and ad plans (Georgian text).
- `video/` — Cutscene videos.

## Run Level 1

```bash
cd დონე1
npm install
npm start
```

Open http://localhost:3000.

## Run the admin panel

```bash
cd admin
node admin-server.js
```

Open http://localhost:3001.

## Run Level 2

Open `დონე2/index.html` in a browser, or serve the folder with any static server.

## Ads

Ads are demo only. `public/ads.js` (also copied to `დონე2/ads.js`) shows local placeholder ads. No real ad network is connected yet. See `გეგმა/რეკლამის_გეგმა.txt` for the plan.
