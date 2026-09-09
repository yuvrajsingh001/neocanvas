import React from 'react';
import { Smartphone, HelpCircle, Mail, Apple } from 'lucide-react';
import { FaqSection } from '../components/FaqSection';

/** Replace when App Store / Play listings are live */
const APP_STORE_URL = 'https://apps.apple.com/app/neocanvas'; // placeholder
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.neocanvas.companion'; // placeholder

export const SupportPage: React.FC = () => {
  return (
    <div className="py-12 lg:py-20 max-w-5xl mx-auto px-6 sm:px-8 space-y-16">
      <div className="space-y-4 text-center">
        <span className="text-xs font-mono uppercase tracking-widest text-stone-500">
          Concierge & Support
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold font-display text-stone-900">
          How can we assist you?
        </h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-xl mx-auto">
          Setup guides, local Wi‑Fi pairing, FAQ, and support for frame offline / PIN / same-network
          issues.
        </p>
      </div>

      <div className="space-y-6">
        <h3 className="text-lg font-bold text-stone-900 font-display text-center">
          3-Minute Setup Guide
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-lux-sm space-y-3">
            <div className="w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center text-xs font-mono font-bold">
              1
            </div>
            <h4 className="text-sm font-bold text-stone-900">Power On</h4>
            <p className="text-xs text-stone-600 leading-relaxed">
              Connect the DC power cable. neoCanvas boots to the canvas / pairing screen. Keep it
              plugged in for everyday use.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-lux-sm space-y-3">
            <div className="w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center text-xs font-mono font-bold">
              2
            </div>
            <h4 className="text-sm font-bold text-stone-900">Join 2.4 GHz Wi‑Fi</h4>
            <p className="text-xs text-stone-600 leading-relaxed">
              On the frame, open Wi‑Fi settings and join your home <strong>2.4 GHz</strong> network
              (or a combined SSID that serves 2.4). Avoid guest networks.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-lux-sm space-y-3">
            <div className="w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center text-xs font-mono font-bold">
              3
            </div>
            <h4 className="text-sm font-bold text-stone-900">Pair with PIN</h4>
            <p className="text-xs text-stone-600 leading-relaxed">
              Put your phone on the <strong>same Wi‑Fi</strong>, open the free neoCanvas app, select
              your frame, and enter the 4-digit PIN on the canvas. No account needed for local sync.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-[#F5F2EB] p-8 rounded-3xl border border-stone-200 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <h4 className="text-base font-bold text-stone-900">Download the Companion App</h4>
          <p className="text-xs text-stone-600">
            Free on iOS and Android. Local casting needs the same Wi‑Fi — not cellular. Replace badge
            links when store listings go live.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <a
            href={APP_STORE_URL}
            target="_blank"
            rel="noreferrer"
            className="bg-stone-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-stone-800"
            aria-label="Download on the App Store"
          >
            <Apple className="w-4 h-4" /> App Store
          </a>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noreferrer"
            className="bg-stone-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-stone-800"
            aria-label="Get it on Google Play"
          >
            <Smartphone className="w-4 h-4" /> Google Play
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-stone-600">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1">
          <HelpCircle className="w-4 h-4 text-stone-700" />
          <h5 className="font-bold text-stone-900">Frame offline?</h5>
          <p>Same SSID, 2.4 GHz, reboot frame, refresh discovery in the app.</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1">
          <HelpCircle className="w-4 h-4 text-stone-700" />
          <h5 className="font-bold text-stone-900">PIN expired?</h5>
          <p>Use only the PIN currently on screen — codes refresh about every 10 minutes.</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-1">
          <HelpCircle className="w-4 h-4 text-stone-700" />
          <h5 className="font-bold text-stone-900">Same Wi‑Fi required</h5>
          <p>Free tier is local-only. Turn off VPN/guest isolation while pairing.</p>
        </div>
      </div>

      <FaqSection />

      <div className="bg-white p-8 rounded-3xl border border-stone-200 text-center space-y-3 shadow-lux-sm">
        <Mail className="w-6 h-6 mx-auto text-stone-700" />
        <h4 className="text-base font-bold text-stone-900">Need personal assistance?</h4>
        <p className="text-xs text-stone-600 max-w-md mx-auto">
          Email support with your issue type (frame offline / PIN expired / same Wi‑Fi). We aim to
          reply within one business day during soft launch.
        </p>
        <a
          href="mailto:support@neocanvas.app?subject=neoCanvas%20help"
          className="inline-block text-xs font-semibold text-stone-900 underline hover:text-stone-600 pt-1"
        >
          support@neocanvas.app
        </a>
      </div>
    </div>
  );
};
