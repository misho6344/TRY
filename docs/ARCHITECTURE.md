# Architecture & System Design

## 1. Runtime Topology

`start-all.js` orchestrates three local HTTP services using Node.js and Express:

1. **Level 1 (`level1/server.js`, port `3000`)**
   - Serves `level1/public/` plus shared mounts `/sound` and `/shared`.
   - Owns the SQLite database (`level1/try.db`) via Node's built-in `node:sqlite` (`DatabaseSync`) with `PRAGMA busy_timeout = 5000` so `server.js` and `admin-server.js` can safely share the database.
2. **Admin Panel (`admin/admin-server.js`, port `3001`)**
   - Serves `admin/public/` and mounts Level 2 at `/level2` (plus `/sound` and `/shared`) for one-click scene previews.
   - Reads/writes `level1/public/levels.js` and `level2/level2.js` configurations and manages user state in `try.db`.
3. **Level 2 (`start-all.js`, port `3002`)**
   - Lightweight Express static host serving `level2/`, `/sound`, and `/shared`.

---

## 2. Database Schema (`level1/db.js`)

| Table | Key Columns | Notes |
| :--- | :--- | :--- |
| `users` | `id`, `email`, `password_hash`, `has_paid`, `paid_platform`, `level1_hits`, `cooldown_until`, `cooldown_ad_count` | Passwords hashed with `crypto.scryptSync` (16-byte random salt, timing-safe verification) |
| `sessions` | `token`, `user_id`, `expires_at` | 24-hour TTL; expired sessions are pruned on lookup |
| `rounds` | `id`, `user_id`, `level`, `target_ms`, `started_at`, `used` | Single-use round tokens prevent replaying attempts |
| `attempts` | `id`, `user_id`, `level`, `target_ms`, `actual_ms`, `diff_ms`, `is_win`, `round_id` | Indexed by `diff_ms ASC` for Top 10 leaderboard queries |

---

## 3. Security & Anti-Cheat Design

- **Single-use Round Tokens:** Clients must call `POST /api/round/start` before `POST /api/attempts`. Each `roundId` can only be redeemed once (`used = 0` → `1`).
- **Cooldown Enforcement:** Completing Level 1 (2 accurate hits within `toleranceMs`) sets a 2-hour `cooldown_until` timestamp in SQLite; `POST /api/round/start` rejects new rounds with `429` until expired.
- **Rewarded Ad Verification:** `POST /api/ads/reward-start` issues a one-time cryptographic token (`crypto.randomBytes(24)`). `POST /api/ads/reward-claim` enforces ≥14s elapsed time, checks `cooldown_ad_count < 2`, and atomically deducts 30 minutes (`AD_COOLDOWN_CUT_MS`).
- **Timer Guard in `shared/ads.js`:** `Ads.setTimerRunning(true)` blocks any ad overlay from interrupting an active blind-timer round.

---

## 4. Shared Audio Engine (`sound/audio-manager.js`)

- Combines recorded `.mp3` clips (with `[start, length]` trimming and fade-out) with a zero-asset Web Audio API synthesizer (`SYNTH`) for UI clicks, ticks, heartbeat, tension drone, and stingers.
- Automatically ducks `#bgMusic` (`MUSIC_DUCK = 0.3`) during critical gameplay SFX (`gunshot`, `impact`, `ballKick`, `goalNet`, `whistle`, `ricochet`, `cock`) and caps concurrent one-shot SFX at `SFX_MAX = 4`.
