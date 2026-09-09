import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Check, ShoppingBag, ShieldCheck, Sparkles, 
  ArrowRight, Gift, Truck, RotateCcw, Plus 
} from 'lucide-react';
import { PRODUCT_MODELS, FRAME_FINISHES, ProductModel, FrameFinish } from '../data/productData';

export interface CartItem {
  model: ProductModel;
  finish: FrameFinish;
  accessories: {
    brassEasel: boolean;
    extraCredits: boolean;
    extendedCare: boolean;
  };
  totalPrice: number;
}

interface ConfiguratorSectionProps {
  onAddToCart: (item: CartItem) => void;
}

export const ConfiguratorSection: React.FC<ConfiguratorSectionProps> = ({ onAddToCart }) => {
  const [selectedModel, setSelectedModel] = useState<ProductModel>(PRODUCT_MODELS[1]); // Default 15.6 Gallery
  const [selectedFinish, setSelectedFinish] = useState<FrameFinish>(FRAME_FINISHES[0]); // Default Nordic Oak
  
  // Accessories state
  const [brassEasel, setBrassEasel] = useState<boolean>(false);
  const [extraCredits, setExtraCredits] = useState<boolean>(true);
  const [extendedCare, setExtendedCare] = useState<boolean>(false);

  // Price calculations
  const basePrice = selectedModel.price;
  const accessoriesPrice = 
    (brassEasel ? 29 : 0) + 
    (extraCredits ? 15 : 0) + 
    (extendedCare ? 39 : 0);
  
  const totalPrice = basePrice + accessoriesPrice;
  const originalTotalPrice = selectedModel.originalPrice + (brassEasel ? 39 : 0) + (extraCredits ? 25 : 0) + (extendedCare ? 49 : 0);
  const totalSavings = originalTotalPrice - totalPrice;

  const handleBuyNow = () => {
    onAddToCart({
      model: selectedModel,
      finish: selectedFinish,
      accessories: {
        brassEasel,
        extraCredits,
        extendedCare
      },
      totalPrice
    });
  };

  return (
    <section id="configurator" className="py-20 lg:py-28 bg-[#FAF9F6] border-t border-black/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 bg-[#EFECE4] text-[#785E32] px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Bespoke Configurator
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display text-[#151513]">
            Choose your canvas.{' '}
            <span className="font-serif italic font-normal text-[#8E6F3E]">Make it yours.</span>
          </h2>
          <p className="text-[#5E5D58] text-base sm:text-lg">
            Every neoCanvas is backed by our 30-day risk-free in-home trial and 2-year full hardware warranty.
          </p>
        </div>

        {/* Configurator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Left Column: Live Visual Representation */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-8 sm:p-10 border border-black/[0.08] shadow-lux-md flex flex-col items-center justify-between sticky top-24">
            
            <div className="w-full flex items-center justify-between text-xs text-[#7A7871] pb-4 border-b border-black/[0.06]">
              <span className="font-semibold uppercase tracking-wider">{selectedModel.name}</span>
              <span className="font-mono">{selectedModel.screenSize}</span>
            </div>

            {/* Visual Frame Render */}
            <div className="my-8 relative flex justify-center w-full">
              <div 
                className={`w-full max-w-sm rounded-3xl p-3.5 sm:p-4 shadow-frame-deep transition-all duration-500 ${selectedFinish.borderStyle}`}
                style={{ aspectRatio: '16/11' }}
              >
                <div className="w-full h-full rounded-2xl bg-[#FAF9F5] p-2.5 shadow-inner border border-black/[0.06] flex items-center justify-center">
                  <div className="w-full h-full rounded-xl overflow-hidden relative shadow-sm">
                    <img
                      src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80"
                      alt={selectedModel.name}
                      className="w-full h-full object-cover animate-living-breathe"
                    />
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/[0.02] to-white/[0.04] pointer-events-none mix-blend-overlay" />
                  </div>
                </div>
              </div>
            </div>

            {/* Model & Finish Summary Pill */}
            <div className="w-full bg-[#FAF9F6] p-4 rounded-2xl border border-black/[0.06] space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold text-[#181715]">
                <span>{selectedFinish.name}</span>
                <span className="text-[#8E6F3E]">{selectedFinish.material}</span>
              </div>
              <p className="text-[11px] text-[#5E5D58] leading-relaxed">
                {selectedFinish.description}
              </p>
            </div>

            {/* Trust Checklist */}
            <div className="grid grid-cols-2 gap-3 w-full pt-6 text-xs text-[#5E5D58]">
              <div className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#8E6F3E]" /> Free Express Shipping
              </div>
              <div className="flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-[#8E6F3E]" /> 30-Day Money-Back
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#8E6F3E]" /> 2-Year Full Warranty
              </div>
              <div className="flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#8E6F3E]" /> Free Starter AI Credits
              </div>
            </div>

          </div>

          {/* Right Column: Customization Controls & Order Form */}
          <div className="lg:col-span-6 space-y-8">
            
            {/* 1. Size & Model Selection */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-[#7A7871] block">
                1. Select Display Size & Resolution:
              </label>
              
              <div className="space-y-3">
                {PRODUCT_MODELS.map((model) => {
                  const isSelected = selectedModel.id === model.id;
                  return (
                    <button
                      key={model.id}
                      onClick={() => setSelectedModel(model)}
                      className={`w-full p-4 sm:p-5 rounded-2xl text-left border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-white border-[#8E6F3E] ring-2 ring-[#8E6F3E]/20 shadow-md'
                          : 'bg-white/70 hover:bg-white border-black/[0.06]'
                      }`}
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm sm:text-base font-bold text-[#181715]">
                            {model.name}
                          </h4>
                          {model.popular && (
                            <span className="bg-[#8E6F3E] text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                              Best Seller
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5E5D58] mt-1">{model.tagline}</p>
                        <p className="text-[11px] font-mono text-[#8E8D86] mt-0.5">{model.resolution}</p>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-lg sm:text-xl font-bold text-[#181715]">
                          ${model.price}
                        </div>
                        <div className="text-xs text-[#8E8D86] line-through">
                          ${model.originalPrice}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Finish & Wood Bezel Selection */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-[#7A7871] block">
                2. Select Handcrafted Timber Finish:
              </label>
              
              <div className="grid grid-cols-2 gap-3">
                {FRAME_FINISHES.map((finish) => {
                  const isSelected = selectedFinish.id === finish.id;
                  return (
                    <button
                      key={finish.id}
                      onClick={() => setSelectedFinish(finish)}
                      className={`p-3.5 rounded-2xl text-left border transition-all flex items-center gap-3 ${
                        isSelected
                          ? 'bg-white border-[#8E6F3E] ring-2 ring-[#8E6F3E]/20 shadow-md'
                          : 'bg-white/70 hover:bg-white border-black/[0.06]'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-black/20 shadow-inner flex-shrink-0"
                        style={{ backgroundColor: finish.colorHex }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#181715] truncate">{finish.name}</p>
                        <p className="text-[10px] text-[#7A7871] truncate">{finish.material.split(' ')[0]} solid wood</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Optional Add-on Accessories */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-[#7A7871] block">
                3. Add-on Enhancements & Bundles:
              </label>

              <div className="space-y-2.5">
                {/* Extra Credits */}
                <div 
                  onClick={() => setExtraCredits(!extraCredits)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                    extraCredits ? 'bg-white border-[#8E6F3E] shadow-xs' : 'bg-white/60 border-black/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${extraCredits ? 'bg-[#181715] text-white border-[#181715]' : 'border-black/20'}`}>
                      {extraCredits && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#181715]">100 Extra AI Living Video Credits Pack</p>
                      <p className="text-[11px] text-[#7A7871]">Special bundle rate (normally $25)</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#181715]">+$15</span>
                </div>

                {/* Brass Tabletop Stand */}
                <div 
                  onClick={() => setBrassEasel(!brassEasel)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                    brassEasel ? 'bg-white border-[#8E6F3E] shadow-xs' : 'bg-white/60 border-black/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${brassEasel ? 'bg-[#181715] text-white border-[#181715]' : 'border-black/20'}`}>
                      {brassEasel && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#181715]">Solid Machined Brass Desktop Easel</p>
                      <p className="text-[11px] text-[#7A7871]">Weighted architectural desk stand</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#181715]">+$29</span>
                </div>

                {/* Extended Warranty */}
                <div 
                  onClick={() => setExtendedCare(!extendedCare)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                    extendedCare ? 'bg-white border-[#8E6F3E] shadow-xs' : 'bg-white/60 border-black/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${extendedCare ? 'bg-[#181715] text-white border-[#181715]' : 'border-black/20'}`}>
                      {extendedCare && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#181715]">3-Year neoCare+ Protection & Express Replacement</p>
                      <p className="text-[11px] text-[#7A7871]">Covers accidental drops and spills</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#181715]">+$39</span>
                </div>
              </div>
            </div>

            {/* Price Total Card & Checkout Button */}
            <div className="bg-white rounded-3xl p-6 border border-black/[0.08] shadow-lux-lg space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-[#7A7871]">Total Launch Price</div>
                  <div className="text-3xl font-extrabold text-[#181715] tracking-tight">
                    ${totalPrice}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full">
                    You Save ${totalSavings}
                  </div>
                  <div className="text-xs text-[#8E8D86] line-through mt-0.5">
                    ${originalTotalPrice}
                  </div>
                </div>
              </div>

              <button
                onClick={handleBuyNow}
                className="w-full bg-[#181715] hover:bg-[#2C2A26] text-white py-4 rounded-2xl font-bold text-sm sm:text-base tracking-wide shadow-lux-md flex items-center justify-center gap-3 transition-all hover:scale-[1.01] active:scale-[0.99]"
              >
                <ShoppingBag className="w-5 h-5 text-[#C5A880]" />
                <span>Pre-Order neoCanvas Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-[11px] text-center text-[#7A7871]">
                🔒 256-bit encrypted checkout &bull; Ships in 24–48 hours &bull; 30-day money-back guarantee
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
