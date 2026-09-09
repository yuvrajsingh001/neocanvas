import React, { useState } from 'react';
import { ShieldCheck, Check, X, SlidersHorizontal, Sparkles, Cpu, Wifi, Eye, Layers } from 'lucide-react';
import { COMPARISON_TABLE } from '../data/productData';

export const TechSpecsComparison: React.FC = () => {
  const [activeSpecTab, setActiveSpecTab] = useState<'specs' | 'comparison'>('comparison');

  const detailedSpecs = [
    {
      category: 'Display & Optics',
      items: [
        { label: 'Screen Sizes', value: '10.1″ (Studio) | 15.6″ (Gallery) | 21.5″ (Masterpiece Pro)' },
        { label: 'Resolution', value: 'Up to 3840 × 2160 (4K UHD) / 2560 × 1440 (2.5K TrueColor)' },
        { label: 'Surface Finish', value: 'Nanoscale micro-etched matte optical glass (Anti-glare 0% reflection)' },
        { label: 'Color Calibration', value: '100% sRGB, 98% DCI-P3 wide color gamut, museum ΔE < 1.2' },
        { label: 'Viewing Angle', value: '178° Ultra-wide IPS paper reproduction' }
      ]
    },
    {
      category: 'Sensors & Intelligence',
      items: [
        { label: 'Ambient Color Sensor', value: 'TrueAmbient™ Dual 360° CCT Sensors (2200K–6500K dynamic tuning)' },
        { label: 'Motion & Sleep', value: 'Millimeter-Wave Radar room presence sensor + schedule automation' },
        { label: 'Orientation', value: 'Integrated 6-axis gyroscope (Auto-rotates landscape / portrait)' }
      ]
    },
    {
      category: 'Hardware & Connectivity',
      items: [
        { label: 'Processor', value: 'Quad-Core 64-bit Neural Living Video SoC with H.264/H.265 HW decode' },
        { label: 'Wireless', value: 'Dual-Band Wi-Fi (2.4GHz / 5GHz 802.11ac) + Bluetooth 5.3 LE' },
        { label: 'Storage', value: '32 GB high-speed eMMC storage (holds 25,000+ local artworks)' },
        { label: 'Power Consumption', value: 'Ultra-low 4W–6W typical draw (Energy Star Certified)' },
        { label: 'Mounting', value: 'Precision Magnetic Flush Wall Mount + Solid Machined Desktop Easel included' }
      ]
    }
  ];

  return (
    <section id="tech-specs" className="py-20 lg:py-28 bg-[#F4F2EC] border-t border-black/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#E7E3D8] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Technical Precision
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Uncompromising specifications.{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E]">Side by side.</span>
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg">
            See how neoCanvas outperforms legacy plastic picture frames and bulky television displays.
          </p>

          {/* Toggle between Comparison Matrix and Full Spec Sheet */}
          <div className="inline-flex bg-white p-1 rounded-2xl border border-black/[0.08] shadow-lux-sm mt-4">
            <button
              onClick={() => setActiveSpecTab('comparison')}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSpecTab === 'comparison'
                  ? 'bg-[#181715] text-white shadow-xs'
                  : 'text-[#5E5D58] hover:text-[#181715]'
              }`}
            >
              Head-to-Head Comparison
            </button>
            <button
              onClick={() => setActiveSpecTab('specs')}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSpecTab === 'specs'
                  ? 'bg-[#181715] text-white shadow-xs'
                  : 'text-[#5E5D58] hover:text-[#181715]'
              }`}
            >
              Full Technical Specifications
            </button>
          </div>
        </div>

        {/* ─── Comparison Matrix Table View ────────────────── */}
        {activeSpecTab === 'comparison' && (
          <div className="bg-white rounded-3xl border border-black/[0.08] shadow-lux-md overflow-hidden animate-in fade-in duration-300">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/[0.08] bg-[#FAF9F6]">
                    <th className="py-5 px-6 text-xs font-bold uppercase tracking-wider text-[#7A7871] w-1/4">
                      Feature & Capability
                    </th>
                    <th className="py-5 px-6 text-xs font-bold uppercase tracking-wider text-[#8E6F3E] bg-[#FAF8F5] border-x border-[#8E6F3E]/20 w-1/3">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#8E6F3E]" />
                        <span>neoCanvas Living Frame</span>
                      </div>
                    </th>
                    <th className="py-5 px-6 text-xs font-bold uppercase tracking-wider text-[#7A7871] w-1/5">
                      Legacy Digital Frames
                    </th>
                    <th className="py-5 px-6 text-xs font-bold uppercase tracking-wider text-[#7A7871] w-1/5">
                      Smart Frame TVs
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] text-xs sm:text-sm">
                  {COMPARISON_TABLE.map((row, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF9F6]/40'}>
                      <td className="py-4 px-6 font-semibold text-[#181715]">
                        {row.feature}
                      </td>
                      <td className="py-4 px-6 font-medium text-[#181715] bg-[#FAF8F5] border-x border-[#8E6F3E]/20">
                        <div className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#8E6F3E] flex-shrink-0 mt-0.5" />
                          <span>{row.neoCanvas}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-[#7A7871]">
                        <div className="flex items-start gap-2">
                          <X className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                          <span>{row.traditionalFrame}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-[#7A7871]">
                        <div className="flex items-start gap-2">
                          <X className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                          <span>{row.smartTv}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── Full Spec Sheet Grid View ────────────────── */}
        {activeSpecTab === 'specs' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-300">
            {detailedSpecs.map((group, idx) => (
              <div key={idx} className="bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-sm space-y-4">
                <h3 className="text-base font-bold text-[#181715] font-display pb-2 border-b border-black/[0.06]">
                  {group.category}
                </h3>
                <div className="space-y-3">
                  {group.items.map((item, i) => (
                    <div key={i} className="text-xs space-y-1">
                      <p className="font-semibold text-[#7A7871]">{item.label}</p>
                      <p className="font-medium text-[#181715]">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
};
