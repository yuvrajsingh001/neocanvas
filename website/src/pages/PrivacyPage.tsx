import React from 'react';

/** Soft-launch placeholder — host at https://neocanvas.com/privacy for store consoles. */
export const PrivacyPage: React.FC = () => {
  return (
    <div className="py-12 lg:py-20 max-w-3xl mx-auto px-6 sm:px-8 space-y-8">
      <div className="space-y-3">
        <span className="text-xs font-mono uppercase tracking-widest text-stone-500">Legal</span>
        <h1 className="text-3xl sm:text-4xl font-bold font-display text-stone-900">Privacy Policy</h1>
        <p className="text-sm text-stone-600">
          Placeholder for App Store / Play submission. Last updated 5 September 2026. Replace with
          counsel-reviewed copy before public launch. Canonical URL:{' '}
          <span className="font-mono text-xs">https://neocanvas.com/privacy</span>
        </p>
      </div>

      <section className="space-y-3 text-sm text-stone-700 leading-relaxed">
        <h2 className="text-lg font-bold text-stone-900 font-display">Who we are</h2>
        <p>
          neoCanvas provides a digital canvas (hardware) and a free companion app for pairing over
          local Wi‑Fi, sending photos and videos, browsing curated art, and optionally buying AI
          credits. Contact: support@neocanvas.app.
        </p>
      </section>

      <section className="space-y-3 text-sm text-stone-700 leading-relaxed">
        <h2 className="text-lg font-bold text-stone-900 font-display">What we collect</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Account email/name when you sign up (needed for AI credits)</li>
          <li>Media you choose to send to your frame</li>
          <li>On-device pairing tokens after PIN authentication</li>
          <li>Purchase / receipt metadata for credit packs</li>
          <li>AI prompts when you use Create</li>
          <li>Diagnostics when you contact support</li>
        </ul>
        <p>
          <strong>Local-first free tier:</strong> photo/video sync stays on your home Wi‑Fi. An
          account is not required for basic local pairing and transfers.
        </p>
      </section>

      <section className="space-y-3 text-sm text-stone-700 leading-relaxed">
        <h2 className="text-lg font-bold text-stone-900 font-display">What we do not do</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Sell personal data</li>
          <li>Use private photos for advertising or model training</li>
          <li>Require cloud sync for the free local companion experience</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm text-stone-700 leading-relaxed">
        <h2 className="text-lg font-bold text-stone-900 font-display">Third parties</h2>
        <p>
          Apple/Google (billing), AI providers (e.g. fal.ai), and hosting/CDN partners (e.g.
          Cloudflare R2, Azure) process data only as needed for features you use.
        </p>
      </section>

      <section className="space-y-3 text-sm text-stone-700 leading-relaxed">
        <h2 className="text-lg font-bold text-stone-900 font-display">Your choices</h2>
        <p>
          Pair locally without an account; delete frame media when on the same Wi‑Fi; request
          account deletion via support; revoke camera/photo/mic permissions in system settings.
        </p>
      </section>

      <section className="space-y-3 text-sm text-stone-700 leading-relaxed">
        <h2 className="text-lg font-bold text-stone-900 font-display">Children</h2>
        <p>
          The companion app is not directed at children under 13 (or the minimum age in your
          region).
        </p>
      </section>

      <p className="text-xs text-stone-500 font-mono border-t border-stone-200 pt-6">
        Full checklist: docs/PRIVACY.md · Support templates: docs/SUPPORT_TEMPLATES.md
      </p>
    </div>
  );
};
