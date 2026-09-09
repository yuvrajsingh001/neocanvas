import React from 'react';
import { Star, Award, Sparkles } from 'lucide-react';

export const AccoladesBanner: React.FC = () => {
  const pressQuotes = [
    {
      outlet: 'Architectural Digest',
      quote: '"The holy grail of digital art displays — zero reflection, true paper texture, and flawless timber craftsmanship."'
    },
    {
      outlet: 'Wallpaper*',
      quote: '"Transforms any interior into a living museum gallery. The ambient light adaptation feels almost sentient."'
    },
    {
      outlet: 'Wired',
      quote: '"Generative living video done with utmost restraint and elegance. An absolute triumph of industrial design."'
    },
    {
      outlet: 'The Verge',
      quote: '"Finally, a smart frame you never have to pay a recurring subscription for. 10/10."'
    }
  ];

  return (
    <section className="border-y border-black/[0.06] bg-[#F7F5F0] py-10 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Rating & Trust Summary */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-black/[0.06]">
          
          <div className="flex items-center gap-3">
            <div className="flex text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-current" />
              ))}
            </div>
            <div className="text-sm font-medium text-[#181715]">
              <span className="font-bold">4.9 / 5</span> rating across 2,400+ verified collectors & interior designers
            </div>
          </div>

          <div className="flex items-center gap-8 text-xs font-semibold uppercase tracking-wider text-[#7A7871]">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8E6F3E]"></span>
              10,000+ Museum Masterpieces
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8E6F3E]"></span>
              Zero Cloud Subscriptions
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8E6F3E]"></span>
              FSC Certified European Wood
            </span>
          </div>

        </div>

        {/* Press Quotes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-8">
          {pressQuotes.map((item, idx) => (
            <div key={idx} className="flex flex-col justify-between space-y-3">
              <p className="text-xs sm:text-[13px] leading-relaxed text-[#4A4843] italic font-serif">
                {item.quote}
              </p>
              <div className="font-display font-bold text-xs uppercase tracking-widest text-[#181715]">
                {item.outlet}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
