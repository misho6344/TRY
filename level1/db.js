const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const crypto = require('node:crypto');

const dbPath = path.join(__dirname, 'try.db');
const db = new DatabaseSync(dbPath);

// The game server and the admin panel both load this file, possibly at the same moment:
// wait for the lock, and run the schema setup in one write transaction.
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('BEGIN IMMEDIATE;');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    has_paid INTEGER NOT NULL DEFAULT 0,
    paid_platform TEXT,
    paid_at TEXT,
    level1_hits INTEGER NOT NULL DEFAULT 0,
    cooldown_until TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    target_ms INTEGER NOT NULL,
    actual_ms INTEGER NOT NULL,
    diff_ms INTEGER NOT NULL,
    is_win INTEGER NOT NULL DEFAULT 0,
    round_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS rounds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    target_ms INTEGER NOT NULL,
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_attempts_diff ON attempts(diff_ms ASC);
  CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id);
  CREATE INDEX IF NOT EXISTS idx_rounds_user ON rounds(user_id);
  CREATE INDEX IF NOT EXISTS idx_rounds_used ON rounds(used);
`);

// Safe migration for existing databases
const userCols = db.prepare('PRAGMA table_info(users)').all();
if (!userCols.some((c) => c.name === 'cooldown_until')) {
  db.exec('ALTER TABLE users ADD COLUMN cooldown_until TEXT;');
}
if (!userCols.some((c) => c.name === 'level1_hits')) {
  db.exec('ALTER TABLE users ADD COLUMN level1_hits INTEGER NOT NULL DEFAULT 0;');
}
if (!userCols.some((c) => c.name === 'cooldown_reduced_for')) {
  db.exec('ALTER TABLE users ADD COLUMN cooldown_reduced_for TEXT;');
}
if (!userCols.some((c) => c.name === 'cooldown_started_at')) {
  db.exec('ALTER TABLE users ADD COLUMN cooldown_started_at TEXT;');
}
if (!userCols.some((c) => c.name === 'cooldown_ad_count')) {
  db.exec('ALTER TABLE users ADD COLUMN cooldown_ad_count INTEGER NOT NULL DEFAULT 0;');
}

const sessionCols = db.prepare('PRAGMA table_info(sessions)').all();
if (!sessionCols.some((c) => c.name === 'expires_at')) {
  db.exec('ALTER TABLE sessions ADD COLUMN expires_at TEXT;');
}

const attemptCols = db.prepare('PRAGMA table_info(attempts)').all();
if (!attemptCols.some((c) => c.name === 'round_id')) {
  db.exec('ALTER TABLE attempts ADD COLUMN round_id INTEGER;');
}

db.exec("CREATE TABLE IF NOT EXISTS rounds (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, level INTEGER NOT NULL DEFAULT 1, target_ms INTEGER NOT NULL, started_at TEXT NOT NULL DEFAULT (datetime('now')), used INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE);");
db.exec('CREATE INDEX IF NOT EXISTS idx_rounds_user ON rounds(user_id);');
db.exec('CREATE INDEX IF NOT EXISTS idx_rounds_used ON rounds(used);');

db.exec('COMMIT;');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // sessions expire after 24 hours

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString().replace('T', ' ').slice(0, 19);
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);
  return token;
}

function cleanupExpiredSessions() {
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  db.prepare('DELETE FROM sessions WHERE expires_at IS NOT NULL AND expires_at <= ?').run(now);
}

function getUserByToken(token) {
  if (!token) return null;
  cleanupExpiredSessions();
  return db
    .prepare(
      `SELECT u.id, u.email, u.has_paid, u.paid_platform, u.paid_at, u.level1_hits, u.cooldown_until, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND (s.expires_at IS NULL OR s.expires_at > datetime('now'))`
    )
    .get(token);
}

module.exports = {
  db,
  hashPassword,
  verifyPassword,
  createSession,
  getUserByToken,
};
