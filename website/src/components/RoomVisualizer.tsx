import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Moon, Home, Sparkles, Sliders, Check } from 'lucide-react';
import { ROOM_SCENES, FRAME_FINISHES, FrameFinish } from '../data/productData';

export const RoomVisualizer: React.FC = () => {
  const [selectedScene, setSelectedScene] = useState(ROOM_SCENES[0]);
  const [selectedFinish, setSelectedFinish] = useState<FrameFinish>(FRAME_FINISHES[0]);
  const [timeOfDay, setTimeOfDay] = useState<number>(30); // 0 (morning) to 100 (night)

  return (
    <section id="room-visualizer" className="py-20 lg:py-28 bg-[#F4F2EC] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#E7E3D8] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Home className="w-3.5 h-3.5" /> In-Situ Experience
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Designed to belong{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E]">in any sanctuary.</span>
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg">
            See how neoCanvas blends into diverse architectural spaces and adapts its temperature from bright midday sun to intimate evening glow.
          </p>
        </div>

        {/* Room Visualizer Interactive Container */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-lg space-y-6">
          
          {/* Top Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-black/[0.06]">
            
            {/* Room Selector Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {ROOM_SCENES.map((scene) => {
                const isSelected = selectedScene.id === scene.id;
                return (
                  <button
                    key={scene.id}
                    onClick={() => {
                      setSelectedScene(scene);
                      const matchingFinish = FRAME_FINISHES.find(f => f.id === scene.suggestedFinish);
                      if (matchingFinish) setSelectedFinish(matchingFinish);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-[#181715] text-white shadow-xs'
                        : 'bg-[#FAF9F6] text-[#5E5D58] hover:bg-black/[0.04]'
                    }`}
                  >
                    {scene.name}
                  </button>
                );
              })}
            </div>

            {/* Time of Day Ambient Slider */}
            <div className="flex items-center gap-3 bg-[#FAF9F6] px-4 py-2 rounded-2xl border border-black/[0.06]">
              <Sun className="w-4 h-4 text-amber-500" />
              <input
                type="range"
                min="0"
                max="100"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(Number(e.target.value))}
                className="w-28 sm:w-36 h-1.5 bg-[#E6E3DB] rounded-lg appearance-none cursor-pointer accent-[#8E6F3E]"
                aria-label="Time of Day slider"
              />
              <Moon className="w-4 h-4 text-indigo-700" />
              <span className="text-[11px] font-mono font-bold text-[#181715]">
                {timeOfDay < 33 ? '10:00 AM' : timeOfDay < 66 ? '5:30 PM' : '9:45 PM'}
              </span>
            </div>

          </div>

          {/* Room Photographic Canvas Preview */}
          <div className="relative w-full h-[400px] sm:h-[520px] rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
            
            {/* Base Room Background */}
            <img
              src={selectedScene.bgImage}
              alt={selectedScene.name}
              className="absolute inset-0 w-full h-full object-cover transition-all duration-700"
              style={{
                filter: `brightness(${1 - timeOfDay * 0.005}) contrast(${1 + timeOfDay * 0.002})`
              }}
            />

            {/* Night Ambient Darkness Overlay */}
            <div 
              className="absolute inset-0 bg-[#120F0D] pointer-events-none transition-opacity duration-500"
              style={{ opacity: timeOfDay * 0.007 }}
            />

            {/* Evening Warm Window / Lamp Glow */}
            <div 
              className="absolute inset-0 bg-gradient-to-t from-[#FF9800]/15 via-transparent to-transparent pointer-events-none transition-opacity duration-500"
              style={{ opacity: timeOfDay > 50 ? (timeOfDay - 50) * 0.015 : 0 }}
            />

            {/* Simulated In-Situ Mounted neoCanvas Frame */}
            <motion.div
              layout
              className={`relative z-20 rounded-2xl p-2.5 sm:p-3 shadow-2xl transition-all duration-700 ${selectedFinish.borderStyle}`}
              style={{
                width: '280px',
                maxWidth: '80%',
                aspectRatio: '16/11'
              }}
            >
              {/* Inner Matted Frame */}
              <div className="w-full h-full rounded-xl bg-[#FAF9F5] p-2 shadow-inner border border-black/[0.08] flex items-center justify-center overflow-hidden">
                <div className="w-full h-full rounded-lg overflow-hidden relative bg-black shadow-sm">
                  <img
                    src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80"
                    alt="neoCanvas in Room"
                    className="w-full h-full object-cover animate-living-breathe"
                  />
                  {/* TrueAmbient Screen Color Shift based on time of day */}
                  <div 
                    className="absolute inset-0 mix-blend-color pointer-events-none transition-colors duration-500"
                    style={{
                      backgroundColor: timeOfDay > 60 
                        ? 'rgba(255, 140, 20, 0.35)' 
                        : timeOfDay > 30 
                        ? 'rgba(255, 190, 80, 0.15)' 
                        : 'transparent'
                    }}
                  />
                </div>
              </div>

              {/* Ambient Screen Radiance Glow behind frame in dark room */}
              <div 
                className="absolute inset-0 rounded-2xl filter blur-xl -z-10 transition-opacity duration-500 pointer-events-none"
                style={{
                  backgroundColor: '#E8D6BD',
                  opacity: timeOfDay > 50 ? 0.35 : 0.05
                }}
              />
            </motion.div>

            {/* Room Info Floating Tag */}
            <div className="absolute bottom-4 left-4 z-20 bg-white/90 backdrop-blur-md px-4 py-2.5 rounded-xl border border-black/[0.08] shadow-md max-w-xs">
              <p className="text-xs font-bold text-[#181715]">{selectedScene.name}</p>
              <p className="text-[11px] text-[#5E5D58] mt-0.5">{selectedScene.description}</p>
            </div>

            {/* Finish Switcher Floating on Bottom Right */}
            <div className="absolute bottom-4 right-4 z-20 bg-white/90 backdrop-blur-md p-1.5 rounded-xl border border-black/[0.08] shadow-md flex items-center gap-1.5">
              {FRAME_FINISHES.map((finish) => (
                <button
                  key={finish.id}
                  onClick={() => setSelectedFinish(finish)}
                  className={`w-6 h-6 rounded-full border border-black/20 transition-transform ${
                    selectedFinish.id === finish.id ? 'scale-125 ring-2 ring-[#8E6F3E]' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: finish.colorHex }}
                  title={finish.name}
                />
              ))}
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
