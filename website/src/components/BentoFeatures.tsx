import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Sun, Eye, ShieldCheck, Sparkles, Smartphone, 
  Wifi, Heart, Clock, Layers, Zap, Compass, 
  Check, Lock, Share2, Infinity
} from 'lucide-react';

export const BentoFeatures: React.FC = () => {
  // Interactive Glare Comparison Slider State
  const [glareSliderPos, setGlareSliderPos] = useState<number>(50);
  const [isTrueAmbientActive, setIsTrueAmbientActive] = useState<boolean>(true);
  const [ambientKelvin, setAmbientKelvin] = useState<number>(3200);

  return (
    <section id="features" className="py-20 lg:py-28 bg-[#F4F2EC] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#E7E3D8] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5" /> Engineered for Elegance
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Every detail refined.{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E]">Down to the nanometer.</span>
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg">
            We combined museum-grade optical engineering with Scandinavian minimalism to create a canvas that looks completely indistinguishable from real archival paper.
          </p>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Bento Card 1: Interactive Anti-Glare Comparison Slider (Span 7) */}
          <div className="md:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-sm flex flex-col justify-between overflow-hidden relative">
            <div className="space-y-2 mb-6">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8E6F3E]">
                <Eye className="w-4 h-4" /> Nanoscale Etched Matte Glass
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#181715] font-display">
                0% Specular Glare. 100% Archival Paper Texture.
              </h3>
              <p className="text-xs sm:text-sm text-[#5E5D58] leading-relaxed">
                Unlike glossy digital frames and tablets that reflect ceiling lights and windows, our micro-etched glass diffuses light evenly from any viewing angle up to 178°.
              </p>
            </div>

            {/* Interactive Before / After Glare Slider */}
            <div className="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden select-none border border-black/[0.06] shadow-inner">
              
              {/* After: neoCanvas Matte Anti-Glare */}
              <div className="absolute inset-0 bg-[#121212]">
                <img
                  src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=1000&auto=format&fit=crop&q=85"
                  alt="neoCanvas Matte Display"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-black/[0.02] to-white/[0.04] pointer-events-none mix-blend-overlay" />
                <div className="absolute top-3 left-3 bg-[#181715]/80 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
                  ✓ neoCanvas (Nanoscale Matte)
                </div>
              </div>

              {/* Before: Standard Glossy Frame with Glare Reflections */}
              <div 
                className="absolute inset-0 overflow-hidden bg-black"
                style={{ clipPath: `polygon(0 0, ${glareSliderPos}% 0, ${glareSliderPos}% 100%, 0 100%)` }}
              >
                <img
                  src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=1000&auto=format&fit=crop&q=85"
                  alt="Standard Glossy Display"
                  className="w-full h-full object-cover filter brightness-90 contrast-90"
                />
                {/* Harsh Glare Light Reflection simulation */}
                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/50 to-transparent pointer-events-none transform -skew-x-12" />
                <div className="absolute top-3 left-3 bg-red-600/80 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
                  ✗ Legacy Frame (Harsh Reflection)
                </div>
              </div>

              {/* Slider Divider Line & Thumb */}
              <div 
                className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] cursor-ew-resize flex items-center justify-center pointer-events-none"
                style={{ left: `${glareSliderPos}%` }}
              >
                <div className="w-7 h-7 rounded-full bg-white text-[#181715] shadow-lg flex items-center justify-center text-[10px] font-bold border border-black/10">
                  ↔
                </div>
              </div>

              {/* Interactive Range Input Overlay */}
              <input
                type="range"
                min="0"
                max="100"
                value={glareSliderPos}
                onChange={(e) => setGlareSliderPos(Number(e.target.value))}
                className="absolute inset-0 opacity-0 cursor-ew-resize w-full h-full z-20"
                aria-label="Drag to compare glare vs anti-glare"
              />
            </div>

            <div className="mt-3 text-center text-[11px] text-[#7A7871] font-medium">
              ← Drag slider to compare reflection behavior →
            </div>
          </div>

          {/* Bento Card 2: TrueAmbient Sensor (Span 5) */}
          <div className="md:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-sm flex flex-col justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8E6F3E]">
                <Sun className="w-4 h-4" /> TrueAmbient™ 360° Intelligence
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#181715] font-display">
                Adapts seamlessly from dawn to candlelight.
              </h3>
              <p className="text-xs sm:text-sm text-[#5E5D58] leading-relaxed">
                Dual embedded spectral sensors read the color temperature (2200K–6500K) and lux of your room in real-time.
              </p>
            </div>

            {/* Live Interactive Ambient Kelvin Simulator */}
            <div className="my-6 bg-[#FAF9F6] p-4 rounded-2xl border border-black/[0.06] space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#181715]">
                <span>Room Light Temperature:</span>
                <span className="text-[#8E6F3E] font-mono font-bold">{ambientKelvin}K</span>
              </div>
              
              <input
                type="range"
                min="2200"
                max="6500"
                step="100"
                value={ambientKelvin}
                onChange={(e) => setAmbientKelvin(Number(e.target.value))}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                style={{
                  background: 'linear-gradient(to right, #FFA63D, #FFD285, #FFFFFF, #C2DCFF)'
                }}
              />

              <div className="flex justify-between text-[10px] text-[#7A7871] font-medium">
                <span>2200K (Candlelight)</span>
                <span>4000K (Warm White)</span>
                <span>6500K (Daylight)</span>
              </div>

              {/* Sample Art preview tint */}
              <div className="h-20 rounded-xl overflow-hidden relative shadow-inner">
                <img
                  src="https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=500&auto=format&fit=crop&q=80"
                  alt="Color adaptation preview"
                  className="w-full h-full object-cover"
                />
                <div 
                  className="absolute inset-0 mix-blend-color pointer-events-none transition-colors duration-200"
                  style={{
                    backgroundColor: ambientKelvin < 3500 ? 'rgba(255, 160, 40, 0.25)' : ambientKelvin > 5500 ? 'rgba(160, 200, 255, 0.2)' : 'transparent'
                  }}
                />
              </div>
            </div>

            <div className="text-[11px] text-[#7A7871] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" /> Never emits blue-light glare in dark rooms
            </div>
          </div>

          {/* Bento Card 3: Free Companion Cloud Sync (Span 4) */}
          <div className="md:col-span-4 bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-sm space-y-4">
            <div className="w-10 h-10 rounded-2xl bg-[#E8D6BD]/40 text-[#8E6F3E] flex items-center justify-center">
              <Infinity className="w-5 h-5" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[#181715] font-display">
              Zero Subscription Fees. Forever.
            </h3>
            <p className="text-xs sm:text-sm text-[#5E5D58] leading-relaxed">
              We reject the monthly fee trap. Core photo and 4K video sync, family circle sharing, and museum collections are 100% free for the life of your hardware.
            </p>
            <div className="pt-2 text-xs font-semibold text-[#8E6F3E] flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> No paywalls on your own memories
            </div>
          </div>

          {/* Bento Card 4: 10,000+ Curated Masterpieces (Span 4) */}
          <div className="md:col-span-4 bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-sm space-y-4">
            <div className="w-10 h-10 rounded-2xl bg-[#E8D6BD]/40 text-[#8E6F3E] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[#181715] font-display">
              10,000+ Museum Classics
            </h3>
            <p className="text-xs sm:text-sm text-[#5E5D58] leading-relaxed">
              Instantly access high-resolution curated archives from The Metropolitan Museum of Art, Rijksmuseum, Louvre, Smithsonian, and independent artists.
            </p>
            <div className="pt-2 text-xs font-semibold text-[#8E6F3E] flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Masterpieces rotated on your schedule
            </div>
          </div>

          {/* Bento Card 5: Instant Mobile & Family Sync (Span 4) */}
          <div className="md:col-span-4 bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-sm space-y-4">
            <div className="w-10 h-10 rounded-2xl bg-[#E8D6BD]/40 text-[#8E6F3E] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[#181715] font-display">
              Send from Anywhere in 1.2s
            </h3>
            <p className="text-xs sm:text-sm text-[#5E5D58] leading-relaxed">
              Pair your iPhone or Android with a 3-second QR scan. Invite grandparents or partners with private friend codes to cast photos directly to the wall.
            </p>
            <div className="pt-2 text-xs font-semibold text-[#8E6F3E] flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> End-to-end encrypted cloud transfer
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
