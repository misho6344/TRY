# TRY — Precision Timing Arcade Game

A multi-level reaction-timing web game featuring a Wild West comedy storyline, responsive mobile/desktop HUD, synthesized + recorded audio, SQLite persistence, and a live Admin Panel.

---

## Project Structure

```text
TRY/
├── level1/                 # Level 1: Wild West Blind Timer (Express + SQLite + Frontend)
│   ├── public/             # Static client (HTML, CSS, JS, PWA manifest, artwork, video)
│   ├── ad-config.js        # Cooldown & rewarded-ad constants
│   ├── db.js               # node:sqlite schema, migrations, scrypt auth, sessions
│   ├── server.js           # REST API & static file server (port 3000)
│   └── package.json        # Express dependency
├── level2/                 # Level 2: Frog Soccer (3-mission blind timer & cutscenes)
│   ├── index.html          # Game UI + LinkedIn continuation CTA on completion
│   ├── app.js              # Mission loop, canvas particles, cutscenes, audio triggers
│   ├── level2.js           # Mission parameters (targets, tolerances, retry ranges)
│   └── styles.css          # Stadium HUD, mobile layout, & arcade effects
├── admin/                  # Live Admin Panel (port 3001)
│   ├── public/index.html   # Dashboard UI (user management, level configs, scene previews)
│   └── admin-server.js     # Admin REST API & Level 2 static mount
├── shared/                 # Shared frontend modules
│   └── ads.js              # Demo rewarded & interstitial ad layer (timer-guarded)
├── sound/                  # Shared audio assets & Web Audio synthesizer
│   ├── audio-manager.js    # One-shot SFX, ambient loops, music ducking, Web Audio synth
│   └── *.mp3               # Shared soundtrack, dialogue music, & SFX
├── video/                  # Source cutscene MP4s
├── docs/                   # Architecture & engineering documentation
│   └── ARCHITECTURE.md     # System design, API contracts, & security notes
├── plans/                  # Early design & monetization planning notes
├── package.json            # Root scripts (`npm start`, `npm run check`)
└── start-all.js            # Single-command launcher for Level 1, Admin, & Level 2
```

---

## Quick Start

### Prerequisites
- **Node.js ≥ 22.5.0** (uses built-in `node:sqlite`)

### 1. Install Dependencies
```bash
npm run install:level1
```

### 2. Run All Services
```bash
npm start
```

| Service | URL | Description |
| :--- | :--- | :--- |
| **Level 1** | http://localhost:3000 | Auth, $1 demo unlock, blind timer duel, leaderboard |
| **Admin Panel** | http://localhost:3001 | Live config editor, user management, scene previewer |
| **Level 2** | http://localhost:3002 | Frog Soccer (3 missions, cutscenes, LinkedIn ending CTA) |

### 3. Syntax Check
```bash
npm run check
```

---

## API Overview (Level 1 — `:3000`)

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register account (`scrypt` hash) & issue 24h Bearer token |
| `POST` | `/api/auth/login` | Public | Verify credentials & issue 24h Bearer token |
| `POST` | `/api/auth/logout` | Bearer | Revoke active session token |
| `GET` | `/api/me` | Bearer | Current user state, stats, and last 10 attempts |
| `POST` | `/api/payment/unlock` | Bearer | Demo $1.00 cross-platform unlock (`web` / `ios` / `android`) |
| `POST` | `/api/round/start` | Bearer | Issue single-use `roundId` (enforces 2h cooldown) |
| `POST` | `/api/attempts` | Bearer | Submit `actual_ms` against `roundId`, update hits & cooldown |
| `POST` | `/api/ads/reward-start` | Bearer | Issue 15s demo ad verification token |
| `POST` | `/api/ads/reward-claim` | Bearer | Verify elapsed time & reduce 2h cooldown by 30m (max 2x) |
| `GET` | `/api/leaderboard` | Public | Top 10 players ranked by lowest `diff_ms` |

---

## Documentation
- [Architecture & System Design](docs/ARCHITECTURE.md)
- [Level 1 Server Notes](level1/README.md)
- [Level 2 Frog Soccer Notes](level2/README.md)
- [Admin Panel Notes](admin/README.md)
- [Shared Audio System](sound/README.md)

---

## Roadmap
Level 1 and Level 2 are playable end-to-end. Level 3 (*Sheriff's Soup & The Fat Fly*) gameplay logic is planned — players who complete Level 2 are invited to reach out via **LinkedIn** if they'd like the story to continue.
