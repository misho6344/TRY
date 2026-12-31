# Plan: Fix "_confirm start" button does nothing after $1 unlock

## Problem
User unlocks the game ($1 payment barrier cleared) at `http://localhost:3000`, then clicks the **"თანხმობა — დაწყება"** (`confirmStartBtn`) button in the prompt state, but nothing happens — no state transition to the running timer, no network activity visible.

## Root Causes

1. **Server running stale code** (`დონე1/server.js`): The node process was started before the `POST /api/round/start` route was added to `server.js` (line 156). The route returns **404 "Cannot POST"** until the server is restarted via `node start-all.js`. Without this route, the client's `api('/api/round/start')` call fails and no round is created.

2. **Client-side advance-on-failure bug** (`დონე1/public/app.js:406-436`): The `confirmStartBtn` click handler previously called `showGameStage(stateRunning)` **even when** `/api/round/start` threw an error, so the game could advance to the running state without a valid `roundId`. Fixed by adding `return;` in the catch block (already applied at `app.js:430`).

3. **Browser cache**: The user's browser may have cached the old `app.js` without the fix. A hard refresh (Ctrl+F5) is needed.

## Tasks

### 1. Restart the game server
Run from `C:\Users\user\Desktop\TRY`:
```
node start-all.js
```
This starts `დონე1/server.js` on port 3000 with all current routes registered, including `POST /api/round/start`.

### 2. Verify client-side fix is present
Confirm `დონე1/public/app.js` line 430 has:
```js
return; // Do not advance to running state if the round could not be started
```
Already applied. No further change needed unless verification fails.

### 3. Hard refresh the browser
User must press **Ctrl+F5** (or Ctrl+Shift+R) on `http://localhost:3000` to clear the browser cache and load the updated `app.js`.

### 4. Validate end-to-end flow
Test in browser:
1. Register (or login with existing token) → token stored in localStorage
2. Click **"გადახდა $1.00 და დაწყება"** → unlock succeeds (`has_paid: 1`)
3. Game workspace loads, prompt state shows target (e.g. 10 წამი)
4. Click **"თანხმობა — დაშყება"** → game transitions to running state (timer hidden, tension/heartbeat loop starts)
5. Click **"გაჩერება!"** → result screen shows with diff_ms

Also validate via API directly:
- `POST /api/round/start` returns `201 { roundId, target_ms, started_at }`
- `POST /api/attempts` with valid `roundId` + `actual_ms` returns `201 { diff_ms, is_hit, is_win }`

## Rollback
If restarting causes issues, kill node processes and revert to previous server state. Client-side fix (line 430) is additive and safe to keep.

## Open Questions
- Is the user's browser cache cleared after the fix? (Needs Ctrl+F5 confirmation)
- Is `npm install` run inside `დონე1/` so `start-all.js` can find `node_modules/express`? (Required for server startup)
