import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, ShieldCheck, Cpu, Sun, Sparkles, Check, Magnet } from 'lucide-react';

interface LayerItem {
  id: string;
  name: string;
  subtitle: string;
  thickness: string;
  description: string;
  highlight: string;
  color: string;
}

export const HardwareAnatomy: React.FC = () => {
  const [selectedLayer, setSelectedLayer] = useState<number>(0);

  const layers: LayerItem[] = [
    {
      id: 'wood-bezel',
      name: 'Solid FSC European Timber Bezel',
      subtitle: 'Precision CNC-milled from sustainable slow-growth European Oak & American Walnut.',
      thickness: '18 mm Solid Timber',
      description: 'Hand-finished with botanical oils to preserve natural wood grain and tactile warmth. Features interchangeable magnetic snap attachments.',
      highlight: 'Zero synthetic veneers. Real, living sustainable timber.',
      color: '#D7BA89'
    },
    {
      id: 'matte-glass',
      name: 'Nanoscale Anti-Glare Matte Glass',
      subtitle: 'Chemical micro-etched surface eliminates 99.8% of room reflections.',
      thickness: '1.1 mm Micro-Etched Glass',
      description: 'Diffuses ambient room glare evenly across the surface. Provides authentic paper tooth texture so brushstrokes look physically printed.',
      highlight: 'True paper aesthetic under direct sun or ceiling chandeliers.',
      color: '#E8E5DD'
    },
    {
      id: 'display-panel',
      name: '2.5K TrueColor Retina IPS Panel',
      subtitle: 'Museum-calibrated display with 100% sRGB and 98% DCI-P3 color gamut.',
      thickness: '10.1″ / 15.6″ / 21.5″ 2.5K Panel',
      description: 'Ultra-wide 178° viewing angles with deep blacks and rich, accurate oil impasto pigment reproduction. Zero backlight bleed.',
      highlight: 'Direct optical bonding with zero air gap.',
      color: '#343330'
    },
    {
      id: 'neural-engine',
      name: 'TrueAmbient™ & Neural AI Co-Processor',
      subtitle: 'Hardware acceleration for 60fps living video decoding and environmental adaptation.',
      thickness: 'Quad-Core Neural SoC',
      description: 'Dual 360° ambient light and color temperature sensors adjust screen brightness and Kelvin continuously. Low-power 4W design.',
      highlight: 'Smooth 60fps living cinema-graph playback without heat.',
      color: '#8E6F3E'
    },
    {
      id: 'flush-mount',
      name: 'Magnetic Flush Wall Mount & Easel',
      subtitle: 'Hang flat against drywall with zero gap or stand on machined brass easel.',
      thickness: '2.5 mm Ultra-Slim Mount',
      description: 'Integrated spirit level, concealed cable channel, and neodymium magnetic locking system for seamless landscape or portrait rotation.',
      highlight: 'Rotates from landscape to portrait in 1 second.',
      color: '#55534E'
    }
  ];

  return (
    <section id="hardware" className="py-20 lg:py-28 bg-[#FAF9F6] border-t border-black/[0.06] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#EFECE4] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Layers className="w-3.5 h-3.5" /> Industrial Craftsmanship
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Engineered layer by layer.{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E]">Built for generations.</span>
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg">
            Five precision layers working in total harmony to create an optical illusion: a physical painting that subtly breathes and lives.
          </p>
        </div>

        {/* Interactive Exploded Layer Viewer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-white rounded-3xl p-6 sm:p-10 border border-black/[0.08] shadow-lux-md">
          
          {/* Left: Layer Selector Tabs */}
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7A7871] mb-2">
              Select Architecture Layer:
            </p>

            {layers.map((layer, index) => {
              const isSelected = selectedLayer === index;
              return (
                <button
                  key={layer.id}
                  onClick={() => setSelectedLayer(index)}
                  className={`w-full text-left p-4 rounded-2xl transition-all border flex items-start gap-3.5 ${
                    isSelected
                      ? 'bg-[#FAF8F5] border-[#8E6F3E] ring-2 ring-[#8E6F3E]/20 shadow-sm'
                      : 'bg-[#FAF9F6] hover:bg-[#F3F1EB] border-black/[0.06]'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
                    isSelected ? 'bg-[#181715] text-white' : 'bg-black/[0.08] text-[#7A7871]'
                  }`}>
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate ${isSelected ? 'text-[#181715]' : 'text-[#44423D]'}`}>
                      {layer.name}
                    </p>
                    <p className="text-xs text-[#7A7871] truncate mt-0.5">
                      {layer.thickness}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Exploded Layer Visualizer & Architectural Blueprint */}
          <div className="lg:col-span-7 flex flex-col items-center">
            
            {/* Visual Stack Representation */}
            <div className="w-full max-w-md bg-[#FAF9F6] p-8 rounded-3xl border border-black/[0.08] relative min-h-[320px] flex flex-col justify-center items-center shadow-inner">
              
              {/* Floating Layer Visualization */}
              <div className="w-full space-y-3 py-4">
                {layers.map((layer, index) => {
                  const isSelected = selectedLayer === index;
                  return (
                    <motion.div
                      key={layer.id}
                      onClick={() => setSelectedLayer(index)}
                      animate={{
                        scale: isSelected ? 1.04 : 0.98,
                        y: isSelected ? -2 : 0,
                        opacity: isSelected ? 1 : 0.65
                      }}
                      className={`cursor-pointer rounded-xl p-3 border transition-all flex items-center justify-between shadow-xs ${
                        isSelected 
                          ? 'bg-white border-[#8E6F3E] ring-1 ring-[#8E6F3E]/30 shadow-md' 
                          : 'bg-white/70 border-black/[0.06] hover:opacity-90'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span 
                          className="w-3.5 h-3.5 rounded-md border border-black/10 shadow-xs inline-block"
                          style={{ backgroundColor: layer.color }}
                        />
                        <span className="text-xs font-bold text-[#181715]">{layer.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#8E8D86]">{layer.thickness}</span>
                    </motion.div>
                  );
                })}
              </div>

              {/* Selected Layer Detailed Blueprint Callout */}
              <div className="mt-4 pt-4 border-t border-black/[0.08] w-full space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E6F3E]">
                    Layer {selectedLayer + 1} Specification:
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-[#181715]">
                    {layers[selectedLayer].thickness}
                  </span>
                </div>
                <p className="text-xs text-[#44423D] leading-relaxed">
                  {layers[selectedLayer].description}
                </p>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E6F3E] bg-[#C5A880]/15 px-2.5 py-1 rounded-lg mt-1">
                  <Check className="w-3.5 h-3.5" /> {layers[selectedLayer].highlight}
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
