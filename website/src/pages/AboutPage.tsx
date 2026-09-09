import React from 'react';
import { ShieldCheck, Heart, Sparkles, Trees, Award } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="py-14 lg:py-24 max-w-4xl mx-auto px-6 sm:px-8 space-y-16">
      
      {/* Header */}
      <div className="space-y-4 text-center">
        <span className="text-xs font-mono uppercase tracking-widest text-stone-500">
          Our Story & Philosophy
        </span>
        <h1 className="text-4xl sm:text-6xl font-bold font-display text-stone-900 leading-tight">
          A rebellion against screen fatigue.
        </h1>
        <p className="text-base sm:text-lg text-stone-600 font-normal leading-relaxed">
          We believe the objects in our living spaces should inspire peace, not demand our attention.
        </p>
      </div>

      {/* Main Story Narrative */}
      <div className="prose prose-stone max-w-none text-stone-700 space-y-6 text-sm sm:text-base leading-relaxed">
        <p>
          In 2024, our founders—architects and hardware engineers from Copenhagen and San Francisco—looked around modern living rooms and noticed a troubling trend: glossy black screens everywhere. Digital picture frames looked like cheap, glowing tablet monitors with distracting blue light and recurring subscription fees.
        </p>
        
        <p>
          We asked a fundamental question: <em>What if a digital canvas behaved exactly like physical cotton paper?</em> What if it reflected the room's morning sunlight, adjusted its warmth to intimate evening candlelight, and let your cherished memories breathe with subtle, organic life?
        </p>

        {/* Highlight Quote Box */}
        <div className="my-10 p-8 rounded-3xl bg-[#F5F2EB] border border-stone-200 text-center space-y-3">
          <p className="font-serif italic text-xl sm:text-2xl text-stone-900">
            "Calm technology is that which informs but doesn't demand our focus or cause cognitive exhaustion."
          </p>
          <div className="text-xs font-mono uppercase tracking-wider text-stone-500">
            The neoCanvas Design Standard
          </div>
        </div>

        <h3 className="text-xl font-bold text-stone-900 font-display pt-4">
          Handcrafted Sourcing & Organic Materials
        </h3>
        <p>
          Every neoCanvas timber bezel is precision CNC-milled from sustainably managed, FSC-certified slow-growth European Oak and American Black Walnut. We never use synthetic plastic faux-wood veneers. Each frame is hand-rubbed with botanical oils to preserve natural timber grain and tactile warmth.
        </p>

        <h3 className="text-xl font-bold text-stone-900 font-display pt-4">
          Our Environmental & Circular Pledge
        </h3>
        <p>
          For every single neoCanvas frame delivered to your door, we plant a native mangrove tree in partnership with Eden Reforestation Projects. Our packaging is 100% recyclable molded pulp with zero single-use expanded polystyrene foam.
        </p>
      </div>

      {/* Trust Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-stone-200">
        <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-2">
          <Trees className="w-5 h-5 text-emerald-800" />
          <h4 className="text-sm font-bold text-stone-900">1 Frame = 1 Tree</h4>
          <p className="text-xs text-stone-500">Reforestation in Madagascar and Kenya.</p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-2">
          <ShieldCheck className="w-5 h-5 text-stone-800" />
          <h4 className="text-sm font-bold text-stone-900">FSC Certified Timber</h4>
          <p className="text-xs text-stone-500">100% sustainable European forests.</p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-stone-200 space-y-2">
          <Award className="w-5 h-5 text-amber-700" />
          <h4 className="text-sm font-bold text-stone-900">Zero Planned Obsolescence</h4>
          <p className="text-xs text-stone-500">Modular hardware & lifelong free sync.</p>
        </div>
      </div>

    </div>
  );
};
