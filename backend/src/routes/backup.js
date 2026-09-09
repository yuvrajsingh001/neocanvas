/**
 * Cloud backup stub (neoCanvas Pro) — Phase 2 scaffolding.
 * Does not persist real backup blobs yet; returns 501-shaped success stubs
 * when entitled, or 402 when PREMIUM_GATE_ENABLED and plan < pro.
 */

import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requirePremium } from '../middleware/premium.js';
import { getEntitlements } from '../billing/entitlements.js';

export const backupRouter = Router();

backupRouter.get('/status', requireAuth, (req, res) => {
  const ent = getEntitlements(req.user.id);
  res.json({
    stub: true,
    available: ent.features.cloud_backup,
    plan: ent.plan,
    lastBackupAt: null,
    message: ent.features.cloud_backup
      ? 'Cloud backup endpoint scaffolded — persistence not implemented yet'
      : 'Upgrade to neoCanvas Pro for cloud backup',
  });
});

backupRouter.post('/export', requireAuth, requirePremium('cloud_backup'), (req, res) => {
  res.status(501).json({
    stub: true,
    error: 'Cloud backup export not implemented yet',
    code: 'backup_stub',
    accepted: false,
  });
});

backupRouter.post('/restore', requireAuth, requirePremium('cloud_backup'), (req, res) => {
  res.status(501).json({
    stub: true,
    error: 'Cloud backup restore not implemented yet',
    code: 'backup_stub',
    accepted: false,
  });
});
