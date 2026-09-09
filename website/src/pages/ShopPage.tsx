import React, { useState } from 'react';
import { Check, ShoppingBag, Truck, RotateCcw, ShieldCheck, Box, ArrowUpRight } from 'lucide-react';
import { PRODUCT_MODELS, FRAME_FINISHES, ProductModel, FrameFinish } from '../data/productData';
import { CartItem } from '../components/ConfiguratorSection';

interface ShopPageProps {
  onAddToCart: (item: CartItem) => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({ onAddToCart }) => {
  const [selectedModel, setSelectedModel] = useState<ProductModel>(PRODUCT_MODELS[1]); // 15.6" Gallery
  const [selectedFinish, setSelectedFinish] = useState<FrameFinish>(FRAME_FINISHES[0]); // Nordic Oak
  
  // Add-ons
  const [brassEasel, setBrassEasel] = useState<boolean>(false);
  const [extraCredits, setExtraCredits] = useState<boolean>(true);
  const [extendedCare, setExtendedCare] = useState<boolean>(false);

  const basePrice = selectedModel.price;
  const addOnTotal = (brassEasel ? 29 : 0) + (extraCredits ? 15 : 0) + (extendedCare ? 39 : 0);
  const totalPrice = basePrice + addOnTotal;
  const originalTotal = selectedModel.originalPrice + (brassEasel ? 39 : 0) + (extraCredits ? 25 : 0) + (extendedCare ? 49 : 0);
  const savings = originalTotal - totalPrice;

  const handleAddToCart = () => {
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
    <div className="py-10 lg:py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* Page Header */}
      <div className="border-b border-zinc-200 pb-8 mb-10">
        <div className="auramax-pill mb-3">
          <span className="font-mono">[ CONFIGURATOR &bull; 2026 ]</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-zinc-900 tracking-tight">
          Select your neoCanvas
        </h1>
        <p className="text-xs sm:text-sm text-zinc-600 mt-2">
          Complimentary express worldwide shipping &bull; 30-day home trial &bull; 2-year manufacturer warranty.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Column: Frame Visualizer & Box Breakdown */}
        <div className="lg:col-span-6 space-y-6 sticky top-24">
          
          {/* Main Visualizer Card */}
          <div className="auramax-card p-6 sm:p-8 flex flex-col items-center justify-center">
            <div 
              className={`w-full max-w-sm rounded-3xl p-4 shadow-frame-deep transition-all duration-500 ${selectedFinish.borderStyle}`}
              style={{ aspectRatio: '16/11' }}
            >
              <div className="w-full h-full rounded-2xl bg-[#FAF8F5] p-2.5 shadow-inner border border-zinc-200/80 flex items-center justify-center">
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

            <div className="mt-6 text-center space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 font-display">
                {selectedModel.name} &bull; {selectedFinish.name}
              </h3>
              <p className="text-xs text-zinc-500 font-mono">
                {selectedModel.screenSize} &bull; {selectedModel.resolution}
              </p>
            </div>
          </div>

          {/* In The Box Card */}
          <div className="auramax-card p-6 space-y-3 bg-zinc-50">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 uppercase font-mono tracking-wider">
              <Box className="w-4 h-4 text-zinc-700" /> What's in the Box:
            </div>
            <ul className="text-xs text-zinc-600 space-y-2">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-zinc-900" /> neoCanvas Living Frame ({selectedModel.screenSize})
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-zinc-900" /> Precision Magnetic Flush Wall Mount
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-zinc-900" /> Machined Desktop Kickstand
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-zinc-900" /> 2.5m Slim Woven Power Cable & Low-Profile Adapter
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-zinc-900" /> Free Lifelong Companion App & Starter AI Credits
              </li>
            </ul>
          </div>

        </div>

        {/* Right Column: Customization Form & Bag Checkout */}
        <div className="lg:col-span-6 space-y-7">
          
          {/* 1. Size Selection */}
          <div className="space-y-3">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
              [ 01 &bull; SELECT SIZE ]
            </label>
            <div className="space-y-2.5">
              {PRODUCT_MODELS.map((model) => {
                const isSelected = selectedModel.id === model.id;
                return (
                  <button
                    key={model.id}
                    onClick={() => setSelectedModel(model)}
                    className={`w-full p-4 rounded-2xl text-left border transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-white border-zinc-900 ring-1 ring-zinc-900 shadow-xs'
                        : 'bg-white/70 hover:bg-white border-zinc-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-zinc-900 font-display">{model.name}</span>
                        {model.popular && (
                          <span className="bg-zinc-900 text-white text-[9px] uppercase font-bold px-2 py-0.5 rounded-full">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">{model.tagline}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold text-zinc-900 font-mono">${model.price}</div>
                      <div className="text-xs text-zinc-400 line-through font-mono">${model.originalPrice}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Finish Selection */}
          <div className="space-y-3">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
              [ 02 &bull; SELECT TIMBER FINISH ]
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {FRAME_FINISHES.map((finish) => {
                const isSelected = selectedFinish.id === finish.id;
                return (
                  <button
                    key={finish.id}
                    onClick={() => setSelectedFinish(finish)}
                    className={`p-3.5 rounded-2xl text-left border transition-all flex items-center gap-3 ${
                      isSelected
                        ? 'bg-white border-zinc-900 ring-1 ring-zinc-900 shadow-xs'
                        : 'bg-white/70 hover:bg-white border-zinc-200'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/20 flex-shrink-0"
                      style={{ backgroundColor: finish.colorHex }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-900 truncate">{finish.name}</p>
                      <p className="text-[10px] text-zinc-500 truncate">{finish.material.split(' ')[0]} wood</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Optional Add-on Accessories */}
          <div className="space-y-3">
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
              [ 03 &bull; ENHANCEMENTS ]
            </label>
            <div className="space-y-2">
              <div
                onClick={() => setExtraCredits(!extraCredits)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                  extraCredits ? 'bg-white border-zinc-900 shadow-xs' : 'bg-white/60 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded flex items-center justify-center border ${extraCredits ? 'bg-zinc-900 text-white border-zinc-900' : 'border-zinc-300'}`}>
                    {extraCredits && <Check className="w-3 h-3" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-900">100 Extra AI Living Video Credits</p>
                    <p className="text-[10px] text-zinc-500">Launch pack discount</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-zinc-900 font-mono">+$15</span>
              </div>

              <div
                onClick={() => setBrassEasel(!brassEasel)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                  brassEasel ? 'bg-white border-zinc-900 shadow-xs' : 'bg-white/60 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded flex items-center justify-center border ${brassEasel ? 'bg-zinc-900 text-white border-zinc-900' : 'border-zinc-300'}`}>
                    {brassEasel && <Check className="w-3 h-3" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-900">Machined Solid Brass Tabletop Stand</p>
                    <p className="text-[10px] text-zinc-500">Weighted architectural easel</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-zinc-900 font-mono">+$29</span>
              </div>

              <div
                onClick={() => setExtendedCare(!extendedCare)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                  extendedCare ? 'bg-white border-zinc-900 shadow-xs' : 'bg-white/60 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded flex items-center justify-center border ${extendedCare ? 'bg-zinc-900 text-white border-zinc-900' : 'border-zinc-300'}`}>
                    {extendedCare && <Check className="w-3 h-3" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-900">3-Year neoCare+ Protection</p>
                    <p className="text-[10px] text-zinc-500">Accidental damage & express replacement</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-zinc-900 font-mono">+$39</span>
              </div>
            </div>
          </div>

          {/* Price Box & Checkout */}
          <div className="auramax-card p-6 space-y-4 shadow-lux-md">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-zinc-500 font-mono">Total Launch Price</span>
                <div className="text-3xl font-extrabold text-zinc-900 font-mono tracking-tight">${totalPrice}</div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  Save ${savings}
                </span>
                <div className="text-xs text-zinc-400 line-through font-mono mt-1">${originalTotal}</div>
              </div>
            </div>

            <button
              onClick={handleAddToCart}
              className="w-full bg-zinc-900 hover:bg-zinc-800 text-white py-4 rounded-full font-bold text-xs uppercase tracking-wider shadow-lux-sm transition-all flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4 text-amber-200" />
              <span>Add to Bag & Proceed</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>

            <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] text-zinc-500 text-center font-mono">
              <span>✓ Free Express Delivery</span>
              <span>✓ 30-Day Home Trial</span>
              <span>✓ 2-Year Full Warranty</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
