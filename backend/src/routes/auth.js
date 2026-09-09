import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { db } from '../db.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { WELCOME_CREDITS } from '../billing/packs.js';
import { getEntitlements } from '../billing/entitlements.js';

export const authRouter = Router();

authRouter.post('/register', (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(String(email).toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already registered' });
  const id = uuid();
  const now = Date.now();
  const password_hash = bcrypt.hashSync(password, 10);
  db.prepare(
    'INSERT INTO users (id, email, password_hash, name, credits, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, String(email).toLowerCase(), password_hash, name || null, WELCOME_CREDITS, now);
  db.prepare(
    'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(uuid(), id, WELCOME_CREDITS, 'welcome_bonus', null, now);
  const user = { id, email: String(email).toLowerCase(), name: name || null, credits: WELCOME_CREDITS };
  res.json({ token: signToken(user), user, entitlements: getEntitlements(id) });
});

authRouter.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').toLowerCase());
  if (!row || !bcrypt.compareSync(password || '', row.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const user = { id: row.id, email: row.email, name: row.name, credits: row.credits };
  res.json({ token: signToken(user), user, entitlements: getEntitlements(row.id) });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user, entitlements: getEntitlements(req.user.id) });
});
