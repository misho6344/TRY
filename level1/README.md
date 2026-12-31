# Level 1 — Wild West Blind Timer

Backend API, SQLite persistence, and responsive Wild West duel client.

## Key Files
- `server.js` — Express API (`/api/auth/*`, `/api/payment/unlock`, `/api/round/start`, `/api/attempts`, `/api/ads/*`, `/api/leaderboard`).
- `db.js` — `node:sqlite` schema initialization, safe migrations, `scrypt` password hashing, and session management.
- `ad-config.js` — Rewarded ad cooldown reduction constants (`30 min`, max `2` per cooldown).
- `public/app.js` — Game state machine, round timing, bullet/impact animations, and campfire cutscene.
- `public/levels.js` — Configurable target duration, tolerance (`1000ms`), and retry target pool.
