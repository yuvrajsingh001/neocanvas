import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Smartphone, QrCode, Wand2, Compass, Image, 
  Send, Users, Check, Sparkles, Mic, Apple
} from 'lucide-react';

export const CompanionAppSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'discover' | 'create' | 'devices'>('create');

  return (
    <section className="py-20 lg:py-28 bg-[#FAF9F6] border-t border-black/[0.06] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: App Features & Messaging */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 bg-[#EFECE4] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
              <Smartphone className="w-3.5 h-3.5" /> Companion App Ecosystem
            </div>

            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
              Curate, animate & cast.{' '}
              <span className="font-serif italic font-normal text-[#8E6F3E]">From anywhere.</span>
            </h2>

            <p className="text-[#5E5D58] text-base sm:text-lg leading-relaxed">
              The neoCanvas companion for iOS and Android puts curated art and generative tools in your pocket.
              Local photo and video sync on your home Wi‑Fi is free — no account required to pair with a PIN.
            </p>

            {/* Interactive Tab Switcher */}
            <div className="space-y-3 pt-2">
              
              <button
                onClick={() => setActiveTab('create')}
                className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-4 ${
                  activeTab === 'create'
                    ? 'bg-white border-[#8E6F3E] ring-2 ring-[#8E6F3E]/20 shadow-md'
                    : 'bg-white/60 hover:bg-white border-black/[0.06]'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${activeTab === 'create' ? 'bg-[#181715] text-white' : 'bg-black/[0.06] text-[#5E5D58]'}`}>
                  <Wand2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#181715]">Living AI Prompt & Voice Studio</h4>
                  <p className="text-xs text-[#5E5D58] mt-1">
                    Speak or type your creative intent. The app auto-refines prompts and streams generative living loops to your frame in seconds.
                  </p>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('discover')}
                className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-4 ${
                  activeTab === 'discover'
                    ? 'bg-white border-[#8E6F3E] ring-2 ring-[#8E6F3E]/20 shadow-md'
                    : 'bg-white/60 hover:bg-white border-black/[0.06]'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${activeTab === 'discover' ? 'bg-[#181715] text-white' : 'bg-black/[0.06] text-[#5E5D58]'}`}>
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#181715]">Curated Museum Collections</h4>
                  <p className="text-xs text-[#5E5D58] mt-1">
                    Browse and schedule 10,000+ classical, impressionist, and modern masterworks from The Met, Louvre, and Smithsonian.
                  </p>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('devices')}
                className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-4 ${
                  activeTab === 'devices'
                    ? 'bg-white border-[#8E6F3E] ring-2 ring-[#8E6F3E]/20 shadow-md'
                    : 'bg-white/60 hover:bg-white border-black/[0.06]'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${activeTab === 'devices' ? 'bg-[#181715] text-white' : 'bg-black/[0.06] text-[#5E5D58]'}`}>
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#181715]">Multi-Frame at Home</h4>
                  <p className="text-xs text-[#5E5D58] mt-1">
                    Manage every canvas on your local network. Remote family sharing is a later premium option — soft launch is same-Wi‑Fi first.
                  </p>
                </div>
              </button>

            </div>

            {/* App Store Badges — replace hrefs when listings are live */}
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <a
                href="https://apps.apple.com/app/neocanvas"
                target="_blank"
                rel="noreferrer"
                className="bg-[#181715] text-white px-5 py-2.5 rounded-xl flex items-center gap-3 shadow-lux-sm hover:bg-[#2C2A26] transition-colors"
                aria-label="Download on the App Store"
              >
                <Apple className="w-6 h-6" />
                <div className="text-left">
                  <div className="text-[9px] uppercase tracking-wider text-white/60">Download on the</div>
                  <div className="text-xs font-bold leading-tight">Apple App Store</div>
                </div>
              </a>

              <a
                href="https://play.google.com/store/apps/details?id=com.neocanvas.companion"
                target="_blank"
                rel="noreferrer"
                className="bg-[#181715] text-white px-5 py-2.5 rounded-xl flex items-center gap-3 shadow-lux-sm hover:bg-[#2C2A26] transition-colors"
                aria-label="Get it on Google Play"
              >
                <Smartphone className="w-5 h-5 text-[#C5A880]" />
                <div className="text-left">
                  <div className="text-[9px] uppercase tracking-wider text-white/60">Get it on</div>
                  <div className="text-xs font-bold leading-tight">Google Play</div>
                </div>
              </a>
            </div>

          </div>

          {/* Right Column: iPhone 16 Mockup with Live Screen View */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="relative w-[300px] sm:w-[330px] rounded-[52px] bg-[#181715] p-3.5 shadow-2xl border-4 border-[#3D3A35] ring-1 ring-black/20">
              
              {/* iPhone Dynamic Island */}
              <div className="absolute top-6 left-1/2 -translate-x-1/2 w-24 h-6 bg-black rounded-full z-30 flex items-center justify-between px-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#181715] border border-white/10" />
                <div className="w-2 h-2 rounded-full bg-emerald-500/80" />
              </div>

              {/* iPhone Screen Content */}
              <div className="w-full h-[620px] rounded-[42px] bg-[#FAF9F6] overflow-hidden flex flex-col justify-between pt-10 pb-4 px-4 text-[#181715] relative shadow-inner">
                
                {/* Active Tab Screen Content */}
                {activeTab === 'create' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-base font-display">Create Living Motion</h3>
                      <span className="text-[11px] font-bold bg-[#E8D6BD] text-[#785E32] px-2 py-0.5 rounded-full">
                        75 Credits
                      </span>
                    </div>

                    <div className="h-44 rounded-2xl overflow-hidden relative shadow-sm">
                      <img
                        src="https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=500&auto=format&fit=crop&q=80"
                        alt="Photo input"
                        className="w-full h-full object-cover animate-living-breathe"
                      />
                      <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[10px] text-white">
                        Enchanted Oil Motion
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-black/[0.06] shadow-xs space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-[#7A7871]">
                        <span>Prompt Composer:</span>
                        <span className="text-emerald-600 font-semibold flex items-center gap-1">
                          <Mic className="w-3 h-3" /> Voice active
                        </span>
                      </div>
                      <p className="text-xs text-[#181715] italic">
                        "Gentle breathing gaze, golden sunlight dusting the oil paint texture."
                      </p>
                    </div>

                    <button className="w-full bg-[#181715] text-white py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm">
                      <Send className="w-3.5 h-3.5 text-[#C5A880]" />
                      <span>Send to Living Room Frame</span>
                    </button>
                  </div>
                )}

                {activeTab === 'discover' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-base font-display">Curated Collections</h3>
                      <span className="text-[11px] text-[#7A7871]">10,480 Works</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl overflow-hidden h-28 relative shadow-xs">
                        <img src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=300&auto=format&fit=crop&q=80" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent p-2 flex items-end text-white text-[10px] font-bold">
                          The Met Classics
                        </div>
                      </div>
                      <div className="rounded-xl overflow-hidden h-28 relative shadow-xs">
                        <img src="https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=300&auto=format&fit=crop&q=80" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent p-2 flex items-end text-white text-[10px] font-bold">
                          Japanese Woodblock
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-black/[0.06] text-xs space-y-1">
                      <p className="font-bold text-[#181715]">Daily Masterpiece Rotation</p>
                      <p className="text-[11px] text-[#5E5D58]">New curated piece every morning at 7:30 AM.</p>
                    </div>
                  </div>
                )}

                {activeTab === 'devices' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-base font-display">My Frames</h3>
                      <span className="text-[11px] font-bold text-emerald-600">● 2 Online</span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-black/[0.06] shadow-xs flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#181715]">Living Room Frame</p>
                        <p className="text-[10px] text-[#7A7871]">15.6″ Gallery • Nordic Oak</p>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                        Syncing 60fps
                      </span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-black/[0.06] shadow-xs flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#181715]">Parents’ Home (Seoul)</p>
                        <p className="text-[10px] text-[#7A7871]">10.1″ Studio • Smoked Walnut</p>
                      </div>
                      <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                        Connected
                      </span>
                    </div>

                    <div className="border-2 border-dashed border-black/10 p-3 rounded-xl text-center text-xs text-[#7A7871] flex items-center justify-center gap-1.5">
                      <QrCode className="w-4 h-4 text-[#8E6F3E]" /> Scan Frame QR to Pair
                    </div>
                  </div>
                )}

                {/* Bottom App Navigation Bar */}
                <div className="bg-white/90 backdrop-blur-md rounded-2xl p-2 border border-black/[0.06] flex items-center justify-around text-[10px] font-medium text-[#7A7871]">
                  <button 
                    onClick={() => setActiveTab('discover')}
                    className={`flex flex-col items-center gap-0.5 ${activeTab === 'discover' ? 'text-[#181715] font-bold' : ''}`}
                  >
                    <Compass className="w-4 h-4" />
                    <span>Discover</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab('create')}
                    className={`flex flex-col items-center gap-0.5 ${activeTab === 'create' ? 'text-[#8E6F3E] font-bold' : ''}`}
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>Create</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab('devices')}
                    className={`flex flex-col items-center gap-0.5 ${activeTab === 'devices' ? 'text-[#181715] font-bold' : ''}`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Frames</span>
                  </button>
                </div>

              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
