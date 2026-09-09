import React from 'react';
import { Star, CheckCircle, Quote, Sparkles } from 'lucide-react';
import { TESTIMONIALS } from '../data/productData';

export const TestimonialsSection: React.FC = () => {
  return (
    <section id="reviews" className="py-20 lg:py-28 bg-[#FAF9F6] border-t border-black/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#EFECE4] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Star className="w-3.5 h-3.5 fill-current text-amber-500" /> Collector Stories
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Adored by curators, designers &{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E]">everyday families.</span>
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg">
            Over 12,000 living frames illuminating homes across 38 countries.
          </p>
        </div>

        {/* Testimonials Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TESTIMONIALS.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-black/[0.08] shadow-lux-sm flex flex-col justify-between space-y-6 hover:shadow-lux-md transition-shadow relative"
            >
              <div className="space-y-4">
                {/* 5-Star Rating */}
                <div className="flex items-center justify-between">
                  <div className="flex text-amber-500">
                    {[...Array(item.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  {item.verified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" /> Verified Collector
                    </span>
                  )}
                </div>

                {/* Quote Body */}
                <p className="text-xs sm:text-sm leading-relaxed text-[#3E3D38] italic font-serif">
                  {item.quote}
                </p>
              </div>

              {/* Author & Model Purchased */}
              <div className="pt-4 border-t border-black/[0.06] flex items-center gap-3.5">
                <img
                  src={item.avatar}
                  alt={item.author}
                  className="w-11 h-11 rounded-full object-cover border border-black/10 shadow-xs"
                />
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-[#181715] truncate">
                    {item.author}
                  </h4>
                  <p className="text-[11px] text-[#7A7871] truncate">
                    {item.role}
                  </p>
                  <p className="text-[10px] font-semibold text-[#8E6F3E] truncate mt-0.5">
                    {item.modelPurchased}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
