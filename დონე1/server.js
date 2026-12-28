const express = require('express');
const path = require('path');
const crypto = require('crypto');
const {
  db,
  hashPassword,
  verifyPassword,
  createSession,
  getUserByToken,
} = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const PRICE_USD = 1.00;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Auth middleware
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const user = getUserByToken(token);
  if (!user) {
    return res.status(401).json({ error: 'ავტორიზაცია აუცილებელია' });
  }
  req.user = user;
  req.token = token;
  next();
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function maskEmail(email) {
  const [name, domain] = email.split('@');
  if (!name || !domain) return email;
  const visible = name.slice(0, Math.min(3, name.length));
  return `${visible}***@${domain}`;
}

// Register with email
app.post('/api/auth/register', (req, res) => {
  const { email, password } = req.body || {};
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'გთხოვთ შეიყვანოთ ვალიდური მეილი' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'ეს მეილი უკვე დარეგისტრირებულია' });
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
    .run(normalizedEmail, passwordHash);

  const token = createSession(result.lastInsertRowid);
  const user = getUserByToken(token);
  res.status(201).json({ token, user });
});

// Login with email
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!isValidEmail(email) || typeof password !== 'string') {
    return res.status(400).json({ error: 'მეილი და პაროლი აუცილებელია' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({ error: 'მეილი ან პაროლი არასწორია' });
  }

  const token = createSession(userRow.id);
  const user = getUserByToken(token);
  res.json({ token, user });
});

// Logout
app.post('/api/auth/logout', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(req.token);
  res.json({ ok: true });
});

// Current user profile & stats
app.get('/api/me', requireAuth, (req, res) => {
  const stats = db
    .prepare(
      `SELECT
        COUNT(*) AS total_attempts,
        MIN(diff_ms) AS best_diff_ms,
        SUM(is_win) AS wins
       FROM attempts
       WHERE user_id = ?`
    )
    .get(req.user.id);

  const recentAttempts = db
    .prepare(
      `SELECT level, target_ms, actual_ms, diff_ms, is_win, created_at
       FROM attempts
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 10`
    )
    .all(req.user.id);

  res.json({
    user: req.user,
    priceUsd: PRICE_USD,
    stats: {
      total_attempts: stats.total_attempts || 0,
      best_diff_ms: stats.best_diff_ms ?? null,
      wins: stats.wins || 0,
    },
    recentAttempts,
  });
});

// $1.00 Cross-platform unlock endpoint
// In production, connect Stripe / Apple IAP / Google Play Billing verification here.
app.post('/api/payment/unlock', requireAuth, (req, res) => {
  const { platform = 'web' } = req.body || {};
  const allowedPlatforms = ['web', 'ios', 'android'];
  const cleanPlatform = allowedPlatforms.includes(platform) ? platform : 'web';

  db.prepare(
    `UPDATE users
     SET has_paid = 1, paid_platform = ?, paid_at = datetime('now')
     WHERE id = ?`
  ).run(cleanPlatform, req.user.id);

  const updatedUser = getUserByToken(req.token);
  res.json({
    ok: true,
    amountUsd: PRICE_USD,
    platform: cleanPlatform,
    user: updatedUser,
  });
});

// Submit a reaction attempt
app.post('/api/attempts', requireAuth, (req, res) => {
  if (!req.user.has_paid) {
    return res.status(402).json({ error: 'თამაშის დასაწყებად საჭიროა 1$ შეძენა' });
  }

  if (req.user.cooldown_until) {
    const cooldownMs = new Date(req.user.cooldown_until.replace(' ', 'T') + 'Z').getTime();
    if (Number.isFinite(cooldownMs) && cooldownMs > Date.now()) {
      return res.status(429).json({
        error: 'რეაქცია დამაკმაყოფილებელია თქვენ შეგიძლიათ თამაშის გაგრძელება 2 საათის შემდეგ, გისურვებთ წარმატებებს',
        cooldown_until: req.user.cooldown_until,
      });
    }
  }

  const { level = 1, target_ms, actual_ms, is_win = false } = req.body || {};
  if (
    typeof target_ms !== 'number' ||
    typeof actual_ms !== 'number' ||
    !Number.isFinite(target_ms) ||
    !Number.isFinite(actual_ms) ||
    target_ms <= 0 ||
    actual_ms < 0
  ) {
    return res.status(400).json({ error: 'არასწორი დროის მონაცემები' });
  }

  const cleanTarget = Math.round(target_ms);
  const cleanActual = Math.round(actual_ms);
  const diffMs = Math.abs(cleanActual - cleanTarget);
  const isHit = diffMs <= 1000;

  let currentHits = req.user.level1_hits || 0;
  let won = false;
  let cooldownUntil = null;

  if (isHit) {
    currentHits += 1;
    if (currentHits >= 2) {
      won = true;
      db.prepare(
        `UPDATE users SET level1_hits = 0, cooldown_ad_count = 0, cooldown_started_at = datetime('now'), cooldown_until = datetime('now', '+2 hours') WHERE id = ?`
      ).run(req.user.id);
      const updated = db.prepare('SELECT cooldown_until FROM users WHERE id = ?').get(req.user.id);
      cooldownUntil = updated?.cooldown_until || null;
    } else {
      db.prepare('UPDATE users SET level1_hits = ? WHERE id = ?').run(currentHits, req.user.id);
    }
  }

  db.prepare(
    `INSERT INTO attempts (user_id, level, target_ms, actual_ms, diff_ms, is_win)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(req.user.id, Number(level) || 1, cleanTarget, cleanActual, diffMs, won ? 1 : 0);

  res.status(201).json({
    ok: true,
    diff_ms: diffMs,
    is_hit: isHit,
    level1_hits: won ? 2 : currentHits,
    is_win: won,
    cooldown_until: cooldownUntil,
  });
});

// ---------- Rewarded ad: shorten the 2-hour cooldown by 30 minutes per ad, only in the first 10 minutes ----------
// Demo verification: the server issues a one-time token when the ad starts and
// only accepts the reward if at least ~15 s have passed. A real ad network must
// instead send its own server-side callback (SSV) before a reward is granted.
const AD_REWARD_SECONDS = 15;
const AD_COOLDOWN_CUT_MS = 30 * 60 * 1000;
const AD_WINDOW_MS = 10 * 60 * 1000; // ads can only be started in the first 10 minutes of a cooldown
const AD_MAX_PER_COOLDOWN = 2; // up to 2 ads per cooldown (max 1 hour total)
const adTokens = new Map(); // token -> { userId, cooldownUntil, issuedAt }

function sqlToMs(value) {
  return value ? new Date(value.replace(' ', 'T') + 'Z').getTime() : 0;
}

function msToSql(ms) {
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 19);
}

app.post('/api/ads/reward-start', requireAuth, (req, res) => {
  const activeUntil = sqlToMs(req.user.cooldown_until);
  if (!activeUntil || activeUntil <= Date.now()) {
    return res.status(400).json({ error: 'ახლა ლოდინის რეჟიმი არ არის აქტიური' });
  }
  const row = db
    .prepare('SELECT cooldown_ad_count, cooldown_started_at FROM users WHERE id = ?')
    .get(req.user.id);
  const startedMs = sqlToMs(row?.cooldown_started_at);
  if (!startedMs || Date.now() > startedMs + AD_WINDOW_MS) {
    return res.status(409).json({ error: 'რეკლამის ვადა (ლოდინის პირველი 10 წუთი) ამოიწურა' });
  }
  if ((row?.cooldown_ad_count || 0) >= AD_MAX_PER_COOLDOWN) {
    return res.status(409).json({ error: 'ამ ლოდინზე რეკლამის ლიმიტი (2-ჯერ) ამოიწურა' });
  }

  const token = crypto.randomBytes(24).toString('hex');
  adTokens.set(token, {
    userId: req.user.id,
    cooldownUntil: req.user.cooldown_until,
    issuedAt: Date.now(),
  });
  res.status(201).json({ ad_token: token, seconds: AD_REWARD_SECONDS });
});

app.post('/api/ads/reward-claim', requireAuth, (req, res) => {
  const token = (req.body || {}).ad_token;
  const entry = typeof token === 'string' ? adTokens.get(token) : null;
  if (token) adTokens.delete(token); // one-time use

  if (!entry || entry.userId !== req.user.id) {
    return res.status(400).json({ error: 'რეკლამის ვერიფიკაცია ვერ მოხერხდა' });
  }
  if (Date.now() - entry.issuedAt < (AD_REWARD_SECONDS - 1) * 1000) {
    return res.status(400).json({ error: 'რეკლამა სრულად არ ნახულა' });
  }

  const row = db
    .prepare('SELECT cooldown_until, cooldown_ad_count FROM users WHERE id = ?')
    .get(req.user.id);
  if (!row?.cooldown_until || row.cooldown_until !== entry.cooldownUntil) {
    return res.status(409).json({ error: 'ლოდინი უკვე შეიცვალა' });
  }
  const usedCount = row.cooldown_ad_count || 0;
  if (usedCount >= AD_MAX_PER_COOLDOWN) {
    return res.status(409).json({ error: 'ამ ლოდინზე რეკლამის ლიმიტი (2-ჯერ) ამოიწურა' });
  }

  const newUntil = msToSql(sqlToMs(row.cooldown_until) - AD_COOLDOWN_CUT_MS);
  db.prepare('UPDATE users SET cooldown_until = ?, cooldown_ad_count = ? WHERE id = ?').run(
    newUntil,
    usedCount + 1,
    req.user.id
  );
  res.json({ ok: true, cooldown_until: newUntil, ads_used: usedCount + 1, ads_left: AD_MAX_PER_COOLDOWN - usedCount - 1 });
});

// Top 10 Leaderboard: closest to target (best attempt per user)
app.get('/api/leaderboard', (req, res) => {
  const rows = db
    .prepare(
      `SELECT
        u.id AS user_id,
        u.email,
        a.target_ms,
        a.actual_ms,
        a.diff_ms,
        a.is_win,
        a.created_at
       FROM attempts a
       JOIN users u ON u.id = a.user_id
       WHERE a.id = (
         SELECT a2.id
         FROM attempts a2
         WHERE a2.user_id = a.user_id
         ORDER BY a2.diff_ms ASC, a2.id ASC
         LIMIT 1
       )
       ORDER BY a.diff_ms ASC, a.id ASC
       LIMIT 10`
    )
    .all();

  const leaderboard = rows.map((row, index) => ({
    rank: index + 1,
    user_id: row.user_id,
    display_email: maskEmail(row.email),
    target_ms: row.target_ms,
    actual_ms: row.actual_ms,
    diff_ms: row.diff_ms,
    is_win: Boolean(row.is_win),
    created_at: row.created_at,
  }));

  res.json({ leaderboard });
});

app.listen(PORT, () => {
  console.log(`TRY Game running at http://localhost:${PORT}`);
});
