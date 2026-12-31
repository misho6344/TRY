# Admin Panel

Local operations dashboard for live tuning and QA scene previews (port `3001`).

## Key Files
- `admin-server.js` — Express server providing `/api/admin/overview`, `/api/admin/config`, `/api/admin/level2`, user management actions (`toggle-paid`, `clear-cooldown`, `reset`, `DELETE`), and auto-starting Level 1 if needed.
- `public/index.html` — Single-file dashboard UI with one-click launchers for every Level 1 and Level 2 mission, video, and cutscene.
