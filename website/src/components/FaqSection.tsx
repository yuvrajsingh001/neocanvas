import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Sparkles } from 'lucide-react';
import { FAQS } from '../data/productData';

export const FaqSection: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenIdx(openIdx === index ? null : index);
  };

  return (
    <section id="faq" className="py-20 lg:py-28 bg-[#F4F2EC] border-t border-black/[0.06]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#E7E3D8] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" /> Common Inquiries
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Frequently Asked Questions
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg">
            Everything you need to know about neoCanvas hardware, zero-subscription sync, and our Living AI engine.
          </p>
        </div>

        {/* Accordion List */}
        <div className="space-y-4">
          {FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-black/[0.08] shadow-xs overflow-hidden transition-all"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#181715] hover:text-[#8E6F3E] transition-colors"
                >
                  <span className="font-display">{faq.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#7A7871] flex-shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[#8E6F3E]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 text-xs sm:text-sm text-[#5E5D58] leading-relaxed border-t border-black/[0.04] animate-in fade-in duration-200">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Concierge Contact Box */}
        <div className="mt-12 text-center bg-white/70 p-6 rounded-3xl border border-black/[0.06] space-y-2">
          <p className="text-xs sm:text-sm font-bold text-[#181715]">
            Have a custom gallery, architectural, or commercial inquiry?
          </p>
          <p className="text-xs text-[#7A7871]">
            Our design concierge team is available 7 days a week: <a href="mailto:concierge@neocanvas.art" className="text-[#8E6F3E] underline font-medium">concierge@neocanvas.art</a>
          </p>
        </div>

      </div>
    </section>
  );
};
