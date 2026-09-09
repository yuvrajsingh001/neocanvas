import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { 
  Sparkles, Wand2, RefreshCw, Cast, Check, 
  Layers, Sliders, Play, Pause, Image as ImageIcon,
  Flame, Wind, Droplets, Mic
} from 'lucide-react';
import { AI_PRESET_PROMPTS } from '../data/productData';

export const LivingAiStudioDemo: React.FC = () => {
  const [selectedPreset, setSelectedPreset] = useState(AI_PRESET_PROMPTS[0]);
  const [customPrompt, setCustomPrompt] = useState(AI_PRESET_PROMPTS[0].prompt);
  const [motionIntensity, setMotionIntensity] = useState<number>(65);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [hasGenerated, setHasGenerated] = useState<boolean>(true);
  const [castSuccess, setCastSuccess] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [duration, setDuration] = useState<'5s' | '10s'>('5s');

  const handleGenerate = () => {
    setIsGenerating(true);
    setGenerationStep('Deconstructing depth map & ambient layers...');
    
    setTimeout(() => {
      setGenerationStep('Synthesizing fluid neural vector fields (Kling 3.0)...');
    }, 1000);

    setTimeout(() => {
      setGenerationStep('Applying nanoscale color harmony & motion loops...');
    }, 2000);

    setTimeout(() => {
      setIsGenerating(false);
      setHasGenerated(true);
      setGenerationStep('');
    }, 3000);
  };

  const handleCastToFrame = (e: React.MouseEvent) => {
    // Fire confetti celebration
    const rect = e.currentTarget.getBoundingClientRect();
    confetti({
      particleCount: 60,
      spread: 70,
      origin: {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: (rect.top + rect.height / 2) / window.innerHeight
      },
      colors: ['#C5A880', '#181715', '#FAF9F6', '#E8D6BD']
    });

    setCastSuccess(true);
    setTimeout(() => setCastSuccess(false), 3000);
  };

  return (
    <section id="ai-studio" className="py-20 lg:py-28 bg-[#FAF9F6] relative overflow-hidden">
      
      {/* Background Decorative Blur */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-[#C5A880]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#EFECE4] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Living AI Studio
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Transform static memories into{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E]">living cinema-graphs.</span>
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg leading-relaxed">
            Our proprietary on-device and cloud neural pipeline (Flux + Kling 3.0) understands the physical depth, lighting, and textures of any photograph to create gentle, breathing motion loops that feel completely organic.
          </p>
        </div>

        {/* Interactive Studio Workspace Simulator */}
        <div className="bg-white rounded-3xl border border-black/[0.08] shadow-lux-lg p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Prompt & Studio Controls */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Style Presets */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#7A7871] block mb-3">
                1. Select Artistic Motion Preset:
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {AI_PRESET_PROMPTS.map((preset) => {
                  const isSelected = selectedPreset.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => {
                        setSelectedPreset(preset);
                        setCustomPrompt(preset.prompt);
                      }}
                      className={`p-3 rounded-2xl text-left transition-all border relative flex flex-col justify-between h-24 ${
                        isSelected
                          ? 'bg-[#FAF8F5] border-[#8E6F3E] ring-2 ring-[#8E6F3E]/20 shadow-sm'
                          : 'bg-[#FAF9F6] hover:bg-[#F4F2EC] border-black/[0.06]'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-[10px] uppercase font-bold text-[#8E6F3E] bg-[#C5A880]/20 px-2 py-0.5 rounded-full">
                          {preset.badge}
                        </span>
                        {isSelected && <Check className="w-4 h-4 text-[#8E6F3E]" />}
                      </div>
                      <p className="text-xs font-bold text-[#181715] truncate">
                        {preset.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prompt Editor */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#7A7871]">
                  2. Prompt / Creative Direction:
                </label>
                <span className="text-[11px] text-[#8E6F3E] flex items-center gap-1 font-medium">
                  <Mic className="w-3 h-3" /> Voice auto-improver active
                </span>
              </div>
              <div className="relative">
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  rows={3}
                  className="w-full bg-[#FAF9F6] border border-black/[0.08] rounded-2xl p-3.5 text-xs sm:text-sm text-[#181715] placeholder-[#8E8D86] focus:outline-none focus:ring-2 focus:ring-[#8E6F3E]/30 focus:border-[#8E6F3E] transition-all resize-none"
                  placeholder="Describe how the canvas should breathe or animate..."
                />
              </div>
            </div>

            {/* Motion Intensity & Duration Slider */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#44423D] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#8E6F3E]" /> Motion Intensity:
                </span>
                <span className="text-[#8E6F3E] font-bold">{motionIntensity}% (Subtle Ambient)</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={motionIntensity}
                onChange={(e) => setMotionIntensity(Number(e.target.value))}
                className="w-full h-1.5 bg-[#E6E3DB] rounded-lg appearance-none cursor-pointer accent-[#8E6F3E]"
              />
              <div className="flex items-center justify-between text-[10px] text-[#8E8D86] font-medium">
                <span>Whisper Soft (20%)</span>
                <span>Living Cinema (65%)</span>
                <span>Vivid Motion (100%)</span>
              </div>
            </div>

            {/* Duration Selector */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-[#44423D]">Video Loop Duration:</span>
              <div className="flex bg-[#FAF9F6] p-1 rounded-xl border border-black/[0.06]">
                <button
                  onClick={() => setDuration('5s')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    duration === '5s' ? 'bg-[#181715] text-white shadow-xs' : 'text-[#7A7871]'
                  }`}
                >
                  5s (15 credits)
                </button>
                <button
                  onClick={() => setDuration('10s')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    duration === '10s' ? 'bg-[#181715] text-white shadow-xs' : 'text-[#7A7871]'
                  }`}
                >
                  10s (25 credits)
                </button>
              </div>
            </div>

            {/* Generate Action Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full bg-[#181715] hover:bg-[#2C2A26] disabled:opacity-70 text-white py-4 rounded-2xl font-semibold text-sm shadow-lux-md flex items-center justify-center gap-2.5 transition-all active:scale-[0.99]"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#C5A880]" />
                  <span>Generating Living Artwork...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 text-[#C5A880]" />
                  <span>Generate Living Motion Canvas</span>
                </>
              )}
            </button>

          </div>

          {/* Right Column: Live Interactive Canvas Frame Preview */}
          <div className="lg:col-span-7 flex flex-col items-center">
            
            {/* The Canvas Display */}
            <div className="relative w-full max-w-md bg-[#E8D9C0] p-4 sm:p-5 rounded-3xl shadow-frame-deep border-4 border-[#C8AB79]">
              
              {/* Inner Matted Frame */}
              <div className="w-full aspect-[4/3] rounded-2xl bg-[#FAF9F5] p-3 shadow-inner relative overflow-hidden border border-black/[0.06] flex flex-col justify-center items-center">
                
                {/* Screen Display */}
                <div className="w-full h-full rounded-xl overflow-hidden relative bg-[#121212] shadow-sm">
                  
                  {isGenerating ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#181715] text-white space-y-4">
                      <div className="relative w-16 h-16">
                        <div className="absolute inset-0 rounded-full border-2 border-white/10 animate-ping" />
                        <div className="w-16 h-16 rounded-full border-2 border-[#C5A880] border-t-transparent animate-spin flex items-center justify-center">
                          <Sparkles className="w-6 h-6 text-[#C5A880]" />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#E8D6BD] uppercase tracking-wider">Neural Synthesis</p>
                        <p className="text-xs text-white/80 font-mono">{generationStep}</p>
                      </div>
                      {/* Shimmer Progress Bar */}
                      <div className="w-48 h-1.5 bg-white/10 rounded-full overflow-hidden relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#C5A880] to-transparent animate-shimmer" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-full relative overflow-hidden">
                      <img
                        src={selectedPreset.previewUrl}
                        alt={selectedPreset.title}
                        className={`w-full h-full object-cover transition-all duration-700 ${
                          isPlaying ? 'animate-living-breathe' : ''
                        }`}
                        style={{
                          filter: `contrast(1.02) saturate(1.05)`
                        }}
                      />

                      {/* Nanoscale Paper Texture Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-tr from-black/[0.04] via-transparent to-white/[0.05] pointer-events-none mix-blend-overlay" />

                      {/* Living Motion Active Watermark */}
                      <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-semibold text-white/90 flex items-center gap-1.5 shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Living AI Motion (60fps)</span>
                      </div>

                      {/* Play/Pause Control on preview */}
                      <button
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="absolute bottom-3 left-3 bg-black/60 hover:bg-black/80 backdrop-blur-md p-1.5 rounded-full text-white/90 transition-colors shadow-sm"
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>

                      {/* Loop Tag */}
                      <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-mono text-white/80">
                        Loop: {duration}
                      </div>
                    </div>
                  )}

                </div>

                {/* Subtle Brand Stamp */}
                <div className="text-[7.5px] uppercase tracking-[0.2em] font-semibold text-black/25 mt-1">
                  neoCanvas Studio Engine
                </div>
              </div>
            </div>

            {/* Bottom Actions: Cast to Living Frame */}
            <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 w-full max-w-md">
              <button
                onClick={handleCastToFrame}
                className="w-full bg-[#FAF9F6] hover:bg-[#F3F0E6] text-[#181715] border border-black/[0.1] py-3 rounded-xl text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-lux-sm transition-all hover:scale-[1.01]"
              >
                {castSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">Pushed to neoCanvas Living Frame!</span>
                  </>
                ) : (
                  <>
                    <Cast className="w-4 h-4 text-[#8E6F3E]" />
                    <span>Cast to Living Room neoCanvas</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-[#7A7871] text-center mt-3">
              Included with every neoCanvas: 25–100 free AI creation credits. Additional packs start at $0.08 / generation.
            </p>

          </div>

        </div>

      </div>
    </section>
  );
};
