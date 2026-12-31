const fs = require('fs');
const path = require('path');
const vm = require('vm');
const net = require('net');
const { spawn } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const dirs = fs.readdirSync(rootDir, { withFileTypes: true }).filter((d) => d.isDirectory());
const lvl1Dir = dirs.find((d) => d.name.endsWith('1'))
  ? path.join(rootDir, dirs.find((d) => d.name.endsWith('1')).name)
  : null;
const lvl2Dir = dirs.find((d) => d.name.endsWith('2'))
  ? path.join(rootDir, dirs.find((d) => d.name.endsWith('2')).name)
  : null;

if (!lvl1Dir) {
  throw new Error('level1 folder not found');
}

const express = require(path.join(lvl1Dir, 'node_modules', 'express'));
// db.js also runs the schema migrations, so the ad columns exist even if the game server never started.
const { db } = require(path.join(lvl1Dir, 'db.js'));
const adConfig = require(path.join(lvl1Dir, 'ad-config.js'));
const levelsJsPath = path.join(lvl1Dir, 'public', 'levels.js');
const level2JsPath = lvl2Dir ? path.join(lvl2Dir, 'level2.js') : null;

const app = express();
const PORT = 3001;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
if (lvl2Dir) {
  app.use('/level2', express.static(lvl2Dir));
  app.use('/sound', express.static(path.join(rootDir, 'sound')));
  app.use('/shared', express.static(path.join(rootDir, 'shared')));
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port }, () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
    socket.setTimeout(300, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function ensureLevel1ServerRunning() {
  if (await isPortOpen(3000)) return true;
  const child = spawn('node', ['server.js'], {
    cwd: lvl1Dir,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 150));
    if (await isPortOpen(3000)) return true;
  }
  return false;
}

function readLevel1Config() {
  const code = fs.readFileSync(levelsJsPath, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.GAME_LEVELS[0];
}

function writeLevel1Config({ initialTargetSec, toleranceMs, retryTargetsSec }) {
  const content = `/**
 * Level configuration.
 * Currently only Level 1 is active; add Level 2, 3, etc. here later!
 */
window.GAME_LEVELS = [
  {
    level: 1,
    name: 'Level 1 — Blind Timer',
    initialTargetSec: ${Number(initialTargetSec)},
    // Changed numbers when the player misses
    retryTargetsSec: [${retryTargetsSec.map((n) => Number(n)).join(', ')}],
    // Exactness tolerance in milliseconds
    toleranceMs: ${Number(toleranceMs)},
  },
];
`;
  fs.writeFileSync(levelsJsPath, content, 'utf8');
}

function readLevel2Missions() {
  if (!level2JsPath || !fs.existsSync(level2JsPath)) return [];
  const code = fs.readFileSync(level2JsPath, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.LEVEL_2_MISSIONS || [];
}

function writeLevel2Missions(missions) {
  if (!level2JsPath) return;
  const content = `/**
 * Level 2 — Frog Soccer
 * 3 missions + hit & miss comedy animations
 */
window.LEVEL_2_MISSIONS = ${JSON.stringify(missions, null, 2)};
`;
  fs.writeFileSync(level2JsPath, content, 'utf8');
}

app.get('/api/admin/overview', (req, res) => {
  const config = readLevel1Config();
  const level2Missions = readLevel2Missions();
  const users = db
    .prepare(
      `SELECT
        u.id,
        u.email,
        u.has_paid,
        u.paid_platform,
        u.level1_hits,
        u.cooldown_until,
        u.cooldown_ad_count,
        u.created_at,
        (SELECT COUNT(*) FROM attempts a WHERE a.user_id = u.id) AS attempts_count,
        (SELECT MIN(a.diff_ms) FROM attempts a WHERE a.user_id = u.id) AS best_diff_ms
       FROM users u
       ORDER BY u.id DESC`
    )
    .all();

  const totalAttempts = db.prepare('SELECT COUNT(*) AS cnt FROM attempts').get().cnt;

  const adRules = {
    cutMs: adConfig.AD_COOLDOWN_CUT_MS,
    maxPerCooldown: adConfig.AD_MAX_PER_COOLDOWN,
  };

  res.json({ config, level2Missions, users, totalAttempts, adRules });
});

app.post('/api/admin/level2', (req, res) => {
  const updates = req.body?.missions;
  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({ error: 'Invalid mission data' });
  }
  const current = readLevel2Missions();
  const merged = current.map((m, i) => {
    const u = updates[i] || {};
    const min = Math.max(1, Math.round(Number(u.retryMin ?? m.retryRange[0])));
    const max = Math.max(min, Math.round(Number(u.retryMax ?? m.retryRange[1])));
    return {
      ...m,
      initialTargetSec: Math.max(1, Math.round(Number(u.initialTargetSec ?? m.initialTargetSec))),
      toleranceMs: Math.max(50, Math.round(Number(u.toleranceMs ?? m.toleranceMs))),
      retryRange: [min, max],
    };
  });
  writeLevel2Missions(merged);
  res.json({ ok: true, level2Missions: readLevel2Missions() });
});

app.post('/api/admin/config', (req, res) => {
  const { initialTargetSec, toleranceMs, retryTargetsSec } = req.body || {};
  if (
    !Number.isFinite(Number(initialTargetSec)) ||
    Number(initialTargetSec) <= 0 ||
    !Number.isFinite(Number(toleranceMs)) ||
    Number(toleranceMs) <= 0 ||
    !Array.isArray(retryTargetsSec) ||
    retryTargetsSec.length === 0
  ) {
    return res.status(400).json({ error: 'Invalid parameters' });
  }

  writeLevel1Config({
    initialTargetSec: Math.round(Number(initialTargetSec)),
    toleranceMs: Math.round(Number(toleranceMs)),
    retryTargetsSec: retryTargetsSec.map((n) => Math.round(Number(n))).filter((n) => n > 0),
  });

  res.json({ ok: true, config: readLevel1Config() });
});

app.post('/api/admin/users/:id/toggle-paid', (req, res) => {
  const id = Number(req.params.id);
  const user = db.prepare('SELECT id, has_paid FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const nextPaid = user.has_paid ? 0 : 1;
  db.prepare(
    `UPDATE users SET has_paid = ?, paid_platform = COALESCE(paid_platform, 'admin') WHERE id = ?`
  ).run(nextPaid, id);
  res.json({ ok: true, has_paid: nextPaid });
});

app.post('/api/admin/users/:id/clear-cooldown', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE users SET cooldown_until = NULL WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/users/:id/reset', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM attempts WHERE user_id = ?').run(id);
  db.prepare('UPDATE users SET level1_hits = 0, cooldown_until = NULL WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.delete('/api/admin/users/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  db.prepare('DELETE FROM attempts WHERE user_id = ?').run(id);
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/ensure-level1', async (req, res) => {
  const up = await ensureLevel1ServerRunning();
  if (!up) {
    return res.status(500).json({ error: 'Failed to start Level 1 server' });
  }
  res.json({ ok: true, url: 'http://localhost:3000' });
});

app.listen(PORT, () => {
  console.log(`Admin Panel running at http://localhost:${PORT}`);
});
