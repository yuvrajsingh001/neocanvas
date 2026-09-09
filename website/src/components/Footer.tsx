import React from 'react';
import { ArrowUpRight, Trees, Globe, Shield } from 'lucide-react';
import { PageId } from './Navbar';

interface FooterProps {
  onNavigate?: (page: PageId) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#09090B] text-[#FAFAFA] pt-16 pb-12 border-t border-zinc-800 relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Top Newsletter & Operational Status */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-zinc-800">
          
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
                <div className="w-3.5 h-3.5 border border-amber-200/70 rounded-[2px] flex items-center justify-center">
                  <div className="w-1 h-1 bg-amber-200 rounded-[0.5px]"></div>
                </div>
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-white">
                neo<span className="font-serif italic font-normal text-zinc-400">Canvas</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-zinc-400 max-w-md leading-relaxed font-normal">
              Next-generation 2.5K nanoscale matte living art canvas encased in handcrafted European timber. Designed to look indistinguishable from real archival cotton paper.
            </p>

            {/* Status Beacon */}
            <div className="flex items-center gap-4 pt-1 text-[11px] font-mono">
              <span className="flex items-center gap-1.5 text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-800/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                All Cloud Services Operational
              </span>
              <span className="text-zinc-500 hidden sm:inline">&bull;</span>
              <span className="text-zinc-400 flex items-center gap-1">
                <Trees className="w-3 h-3 text-emerald-400" /> 1 Frame = 1 Tree Planted
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h4 className="text-sm font-bold text-white font-display">
              Join the Curators' Circle
            </h4>
            <p className="text-xs text-zinc-400">
              Receive weekly private curated drops from The Met, Louvre, and independent digital living artists directly to your inbox.
            </p>

            <form onSubmit={(e) => { e.preventDefault(); alert('Subscribed to Curators’ Circle!'); }} className="flex gap-2 max-w-md">
              <input
                type="email"
                required
                placeholder="Enter your email address"
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded-full px-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-300"
              />
              <button
                type="submit"
                className="bg-white hover:bg-zinc-200 text-zinc-950 px-5 py-2.5 rounded-full text-xs font-bold transition-colors flex items-center gap-1"
              >
                <span>Join</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

        </div>

        {/* Navigation Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12 border-b border-zinc-800 text-xs">
          
          <div className="space-y-3">
            <h5 className="font-mono uppercase tracking-wider text-[10px] text-zinc-400">[ SHOP ]</h5>
            <ul className="space-y-2 text-zinc-400">
              <li><button onClick={() => onNavigate?.('shop')} className="hover:text-white transition-colors">10.1″ Studio Frame</button></li>
              <li><button onClick={() => onNavigate?.('shop')} className="hover:text-white transition-colors">15.6″ Gallery Frame</button></li>
              <li><button onClick={() => onNavigate?.('shop')} className="hover:text-white transition-colors">21.5″ Masterpiece Pro</button></li>
              <li><button onClick={() => onNavigate?.('shop')} className="hover:text-white transition-colors">Solid Timber Finishes</button></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-mono uppercase tracking-wider text-[10px] text-zinc-400">[ TECHNOLOGY ]</h5>
            <ul className="space-y-2 text-zinc-400">
              <li><button onClick={() => onNavigate?.('technology')} className="hover:text-white transition-colors">Nanoscale Matte Glass</button></li>
              <li><button onClick={() => onNavigate?.('technology')} className="hover:text-white transition-colors">TrueAmbient™ CCT Sensor</button></li>
              <li><button onClick={() => onNavigate?.('technology')} className="hover:text-white transition-colors">Living AI Motion Engine</button></li>
              <li><button onClick={() => onNavigate?.('technology')} className="hover:text-white transition-colors">Zero Subscription Guarantee</button></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-mono uppercase tracking-wider text-[10px] text-zinc-400">[ COLLECTIONS ]</h5>
            <ul className="space-y-2 text-zinc-400">
              <li><button onClick={() => onNavigate?.('gallery')} className="hover:text-white transition-colors">The Metropolitan Museum</button></li>
              <li><button onClick={() => onNavigate?.('gallery')} className="hover:text-white transition-colors">Cleveland Museum of Art</button></li>
              <li><button onClick={() => onNavigate?.('gallery')} className="hover:text-white transition-colors">Japanese Woodblock Masters</button></li>
              <li><button onClick={() => onNavigate?.('gallery')} className="hover:text-white transition-colors">Living Cinema-graphs</button></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-mono uppercase tracking-wider text-[10px] text-zinc-400">[ COMPANY ]</h5>
            <ul className="space-y-2 text-zinc-400">
              <li><button onClick={() => onNavigate?.('about')} className="hover:text-white transition-colors">Our Story & Manifesto</button></li>
              <li><button onClick={() => onNavigate?.('support')} className="hover:text-white transition-colors">3-Minute Setup Guide</button></li>
              <li><button onClick={() => onNavigate?.('support')} className="hover:text-white transition-colors">30-Day In-Home Trial</button></li>
              <li><button onClick={() => onNavigate?.('support')} className="hover:text-white transition-colors">Help & Concierge</button></li>
            </ul>
          </div>

        </div>

        {/* Bottom Legal & Meta */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-mono text-zinc-500">
          <div>
            &copy; {new Date().getFullYear()} neoCanvas Inc. Designed in Copenhagen & San Francisco.
          </div>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => onNavigate?.('privacy')} className="hover:text-white transition-colors">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onNavigate?.('support')} className="hover:text-white transition-colors">
              Support
            </button>
            <span>Terms of Service</span>
          </div>
        </div>

      </div>
    </footer>
  );
};
