import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, RotateCcw, Play, Pause, Sun, Moon, 
  Layers, ArrowRight, ShieldCheck, CheckCircle2, 
  Maximize2, Volume2, VolumeX, Eye
} from 'lucide-react';
import { FRAME_FINISHES, ARTWORKS, FrameFinish, Artwork } from '../data/productData';

interface HeroSectionProps {
  onOrderClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onOrderClick }) => {
  const [selectedFinish, setSelectedFinish] = useState<FrameFinish>(FRAME_FINISHES[0]);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork>(ARTWORKS[0]);
  const [isPortrait, setIsPortrait] = useState<boolean>(false);
  const [isPlayingMotion, setIsPlayingMotion] = useState<boolean>(true);
  const [ambientLight, setAmbientLight] = useState<'daylight' | 'golden' | 'evening'>('daylight');
  const [isZoomed, setIsZoomed] = useState<boolean>(false);

  // Dynamic ambient lighting classes
  const ambientBackgrounds = {
    daylight: 'from-[#FAF9F6] via-[#F4F2EB] to-[#ECE9E0] text-[#151513]',
    golden: 'from-[#FAF4E8] via-[#F3E7D3] to-[#E5D2B5] text-[#1D1711]',
    evening: 'from-[#23201C] via-[#1C1A17] to-[#141210] text-[#FAF8F5]'
  };

  const wallGlow = {
    daylight: 'bg-white/40 shadow-[0_20px_80px_rgba(0,0,0,0.06)]',
    golden: 'bg-[#FFDE9E]/25 shadow-[0_25px_90px_rgba(202,138,4,0.12)]',
    evening: 'bg-[#FF9800]/10 shadow-[0_30px_100px_rgba(255,160,0,0.08)]'
  };

  return (
    <section id="hero" className={`relative pt-8 pb-20 lg:pt-14 lg:pb-28 overflow-hidden transition-colors duration-700 bg-gradient-to-b ${ambientBackgrounds[ambientLight]}`}>
      
      {/* Background Subtle Grid Texture */}
      <div className="absolute inset-0 canvas-texture opacity-60 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Top Eyebrow Pill */}
        <div className="flex justify-center mb-6">
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide shadow-lux-sm border transition-colors ${
              ambientLight === 'evening' 
                ? 'bg-white/10 text-[#E8D6BD] border-white/15' 
                : 'bg-white/90 text-[#5E5D58] border-black/[0.08]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#8E6F3E] animate-pulse"></span>
            <span className="font-display font-medium">Next-Gen Matte Living Art Display</span>
            <span className="text-black/30 dark:text-white/30">•</span>
            <span className="text-[#8E6F3E] font-bold">Zero Glare Technology</span>
          </motion.div>
        </div>

        {/* Main Headline */}
        <div className="text-center max-w-4xl mx-auto space-y-4 mb-10">
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.08] font-display"
          >
            Art that breathes.{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E] block sm:inline">
              Memories that live.
            </span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className={`text-base sm:text-xl font-normal max-w-2xl mx-auto leading-relaxed ${
              ambientLight === 'evening' ? 'text-white/80' : 'text-[#5E5D58]'
            }`}
          >
            An exquisite 2.5K anti-glare matte canvas encased in handcrafted solid European timber. 
            Turns static photos and museum masterpieces into subtle, breathing living art.
          </motion.p>

          {/* Quick CTA Actions */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="pt-2 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              onClick={onOrderClick}
              className="bg-[#181715] hover:bg-[#2F2C27] text-white px-7 py-3.5 rounded-full font-semibold text-sm sm:text-base shadow-lux-lg hover:shadow-2xl transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center gap-2.5 group"
            >
              <span>Order neoCanvas</span>
              <span className="bg-[#C5A880]/30 text-[#E8D6BD] text-xs px-2.5 py-0.5 rounded-full font-bold">Save $50</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <a
              href="#ai-studio"
              className={`px-6 py-3.5 rounded-full font-medium text-sm sm:text-base transition-all border flex items-center gap-2 ${
                ambientLight === 'evening'
                  ? 'bg-white/10 hover:bg-white/15 text-white border-white/20'
                  : 'bg-white/80 hover:bg-white text-[#22211E] border-black/[0.08] shadow-lux-sm'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#8E6F3E]" />
              <span>Explore Living AI Studio</span>
            </a>
          </motion.div>

          {/* Trust Guarantees */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className={`flex flex-wrap items-center justify-center gap-6 pt-3 text-xs ${
              ambientLight === 'evening' ? 'text-white/60' : 'text-[#7A7871]'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#8E6F3E]" /> 30-Day In-Home Trial
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#8E6F3E]" /> Zero Monthly Subscription
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#8E6F3E]" /> 2-Year Full Hardware Warranty
            </span>
          </motion.div>
        </div>

        {/* ─── Interactive Living Frame Preview & Controls ────────────────── */}
        <div className="mt-8 max-w-5xl mx-auto">
          
          {/* Top Frame Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 px-3">
            
            {/* Finish Selector */}
            <div className="flex items-center gap-2 bg-white/80 backdrop-blur-md p-1.5 rounded-2xl border border-black/[0.08] shadow-lux-sm">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A7871] pl-2 pr-1 hidden sm:inline">
                Finish:
              </span>
              {FRAME_FINISHES.map((finish) => (
                <button
                  key={finish.id}
                  onClick={() => setSelectedFinish(finish)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    selectedFinish.id === finish.id
                      ? 'bg-[#181715] text-white shadow-sm'
                      : 'text-[#5E5D58] hover:bg-black/[0.04]'
                  }`}
                  title={finish.description}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/20 shadow-inner inline-block"
                    style={{ backgroundColor: finish.colorHex }}
                  />
                  <span className="hidden md:inline">{finish.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            {/* Right Controls: Orientation & Ambient Light */}
            <div className="flex items-center gap-2 ml-auto">
              
              {/* Orientation Switcher */}
              <button
                onClick={() => setIsPortrait(!isPortrait)}
                className="flex items-center gap-1.5 bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-black/[0.08] text-xs font-medium text-[#44423D] hover:bg-white shadow-lux-sm transition-all"
                title="Toggle Landscape / Portrait orientation"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#8E6F3E]" />
                <span className="hidden sm:inline">{isPortrait ? 'Portrait (10:16)' : 'Landscape (16:10)'}</span>
              </button>

              {/* Ambient Room Light Toggle */}
              <div className="flex items-center bg-white/80 backdrop-blur-md p-1 rounded-xl border border-black/[0.08] shadow-lux-sm">
                <button
                  onClick={() => setAmbientLight('daylight')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${ambientLight === 'daylight' ? 'bg-[#181715] text-white' : 'text-[#7A7871] hover:text-black'}`}
                  title="Daylight 5500K"
                >
                  <Sun className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setAmbientLight('golden')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${ambientLight === 'golden' ? 'bg-[#C5A880] text-black font-bold' : 'text-[#7A7871] hover:text-black'}`}
                  title="Golden Hour 3200K"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setAmbientLight('evening')}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${ambientLight === 'evening' ? 'bg-[#181715] text-[#E8D6BD]' : 'text-[#7A7871] hover:text-black'}`}
                  title="Evening Warm Ambient 2400K"
                >
                  <Moon className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Play/Pause Motion */}
              <button
                onClick={() => setIsPlayingMotion(!isPlayingMotion)}
                className="p-2 rounded-xl bg-white/80 backdrop-blur-md border border-black/[0.08] text-[#44423D] hover:bg-white shadow-lux-sm transition-all"
                title={isPlayingMotion ? 'Pause Living Motion' : 'Play Living Motion'}
              >
                {isPlayingMotion ? <Pause className="w-3.5 h-3.5 text-[#8E6F3E]" /> : <Play className="w-3.5 h-3.5 text-[#8E6F3E]" />}
              </button>
            </div>
          </div>

          {/* ─── The Physical Frame Box Visualizer ────────────────── */}
          <div className="relative flex justify-center items-center py-6">
            
            {/* Soft Ambient Wall Reflection */}
            <div className={`absolute inset-x-8 -inset-y-4 rounded-[40px] filter blur-2xl transition-all duration-700 pointer-events-none ${wallGlow[ambientLight]}`} />

            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              className={`relative transition-all duration-500 rounded-3xl p-3.5 sm:p-5 shadow-frame-deep ${selectedFinish.borderStyle}`}
              style={{
                width: isPortrait ? '340px' : '100%',
                maxWidth: isPortrait ? '380px' : '760px',
                aspectRatio: isPortrait ? '10/14' : '16/10.5',
              }}
            >
              {/* Inner Matted Gallery Bezel */}
              <div className="w-full h-full rounded-2xl bg-[#FAF9F5] p-2.5 sm:p-4 shadow-inner flex flex-col justify-center items-center relative overflow-hidden border border-black/[0.06]">
                
                {/* Micro-Sensor Notch (TrueAmbient Sensor) */}
                <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-1 opacity-70 z-20">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#181715]/40" title="TrueAmbient Sensor" />
                  <div className="w-1 h-1 rounded-full bg-[#181715]/20" />
                </div>

                {/* Display Screen with Matte Glass Reflection Effect */}
                <div className="w-full h-full rounded-xl overflow-hidden relative bg-[#121212] shadow-sm flex items-center justify-center">
                  
                  {/* Active Artwork / Living Canvas Content */}
                  <div className="w-full h-full relative overflow-hidden">
                    <img
                      src={selectedArtwork.imageUrl}
                      alt={selectedArtwork.title}
                      className={`w-full h-full object-cover transition-transform duration-1000 ${
                        isPlayingMotion ? 'animate-living-breathe' : ''
                      }`}
                    />

                    {/* Paper Matte Nanoscale Texture Overlay (Gives zero-glare paper look) */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/[0.04] via-transparent to-white/[0.05] pointer-events-none mix-blend-overlay"></div>
                    <div className="absolute inset-0 shadow-[inset_0_0_20px_rgba(0,0,0,0.12)] pointer-events-none"></div>

                    {/* Dynamic Ambient Light Warmth Tint */}
                    <div 
                      className={`absolute inset-0 pointer-events-none transition-colors duration-700 mix-blend-soft-light ${
                        ambientLight === 'golden' 
                          ? 'bg-[#FF9E00]/15' 
                          : ambientLight === 'evening' 
                          ? 'bg-[#FF7700]/20' 
                          : 'bg-transparent'
                      }`} 
                    />

                    {/* Living Motion Indicator Badge */}
                    <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-medium text-white/90 shadow-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                      <span>Living Motion Active</span>
                    </div>

                    {/* Artwork Details Floating Plaque */}
                    <div className="absolute bottom-3 right-3 z-10 hidden sm:flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-medium text-white/90 shadow-md">
                      <span className="font-serif italic">{selectedArtwork.title}</span>
                      <span className="text-white/40">•</span>
                      <span className="text-white/70">{selectedArtwork.artist}</span>
                    </div>
                  </div>

                </div>

                {/* Bottom Embossed Logo */}
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] uppercase tracking-[0.2em] font-semibold text-black/20 select-none">
                  neoCanvas
                </div>
              </div>
            </motion.div>
          </div>

          {/* ─── Artwork Curated Switcher Carousel Bar ────────────────── */}
          <div className="mt-4 bg-white/80 backdrop-blur-lg rounded-2xl p-3 border border-black/[0.08] shadow-lux-sm">
            <div className="flex items-center justify-between mb-2.5 px-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5E5D58] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#8E6F3E]" /> Curated Living Masterpieces & Memories:
              </span>
              <span className="text-[11px] text-[#8E8D86]">Tap to preview on frame</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ARTWORKS.map((art) => {
                const isActive = selectedArtwork.id === art.id;
                return (
                  <button
                    key={art.id}
                    onClick={() => {
                      setSelectedArtwork(art);
                      if (art.aspect === 'portrait') setIsPortrait(true);
                      else setIsPortrait(false);
                    }}
                    className={`flex items-center gap-2 p-1.5 rounded-xl text-left transition-all border ${
                      isActive
                        ? 'bg-[#181715] text-white border-[#181715] shadow-sm'
                        : 'bg-[#FAF9F6] hover:bg-black/[0.03] text-[#44423D] border-black/[0.04]'
                    }`}
                  >
                    <img
                      src={art.imageUrl}
                      alt={art.title}
                      className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                    />
                    <div className="overflow-hidden min-w-0 pr-1">
                      <p className={`text-[11.5px] font-medium truncate ${isActive ? 'text-white' : 'text-[#181715]'}`}>
                        {art.title}
                      </p>
                      <p className={`text-[9.5px] truncate ${isActive ? 'text-[#C5A880]' : 'text-[#7A7871]'}`}>
                        {art.artist}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Art Motion Description */}
            <div className="mt-2.5 pt-2 border-t border-black/[0.05] flex items-center justify-between text-xs px-2 text-[#5E5D58]">
              <span className="flex items-center gap-1.5">
                <strong className="text-[#8E6F3E] font-medium">Motion Engine:</strong> {selectedArtwork.motionDescription}
              </span>
              <span className="hidden md:inline text-[11px] text-[#8E8D86] font-medium">
                {selectedFinish.name} &bull; {selectedFinish.material}
              </span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
