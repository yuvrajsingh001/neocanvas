/**
 * Premium gate middleware — Phase 2 cloud relay only.
 *
 * When PREMIUM_GATE_ENABLED is off (default), all handlers pass through so
 * local dogfood / existing Express cloud path keeps working.
 * Free local (frame Ktor / mDNS) never uses these routes.
 */

import { getEntitlements, premiumGateEnabled, userHasFeature } from '../billing/entitlements.js';

/**
 * @param {import('../billing/entitlements.js').PremiumFeature} feature
 */
export function requirePremium(feature) {
  return (req, res, next) => {
    if (!premiumGateEnabled()) {
      return next();
    }
    if (!req.user?.id) {
      return res.status(401).json({ error: 'Unauthorized', code: 'auth_required' });
    }
    if (!userHasFeature(req.user.id, feature)) {
      const ent = getEntitlements(req.user.id);
      return res.status(402).json({
        error: 'Premium subscription required',
        code: 'premium_required',
        feature,
        plan: ent.plan,
        upgrade: feature === 'cloud_backup' ? 'neocanvas_pro_monthly' : 'neocanvas_plus_monthly',
      });
    }
    req.entitlements = getEntitlements(req.user.id);
    return next();
  };
}
