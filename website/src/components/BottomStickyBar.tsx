import React, { useState, useEffect } from 'react';
import { ShoppingBag, ArrowUpRight } from 'lucide-react';
import { PageId } from './Navbar';
import { PRODUCT_MODELS, FRAME_FINISHES } from '../data/productData';

interface BottomStickyBarProps {
  onNavigate: (page: PageId) => void;
  onOpenCart: () => void;
}

export const BottomStickyBar: React.FC<BottomStickyBarProps> = ({ onNavigate, onOpenCart }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 inset-x-0 z-40 px-4 sm:px-6 pointer-events-none flex justify-center animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className="auramax-glass-nav rounded-full px-5 py-2.5 shadow-2xl flex items-center justify-between gap-4 sm:gap-8 max-w-xl w-full pointer-events-auto border border-zinc-200">
        
        {/* Product Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 overflow-hidden flex-shrink-0 border border-zinc-200">
            <img
              src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=100&auto=format&fit=crop&q=80"
              alt="neoCanvas"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-zinc-900 truncate font-display">neoCanvas 15.6″ Gallery</h4>
            <p className="text-[10px] text-zinc-500 font-mono truncate">Solid European Oak &bull; 2.5K Matte</p>
          </div>
        </div>

        {/* Feature Badges (Desktop) */}
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-zinc-600">
          <span className="bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">0% Glare</span>
          <span className="bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">$0/mo</span>
        </div>

        {/* Price & Action */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="text-right">
            <span className="text-xs font-bold text-zinc-900 font-mono">$349</span>
            <span className="text-[10px] text-zinc-400 line-through font-mono ml-1 hidden xs:inline">$399</span>
          </div>

          <button
            onClick={() => onNavigate('shop')}
            className="bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-1.5 rounded-full text-xs font-bold tracking-wide transition-all shadow-xs flex items-center gap-1.5"
          >
            <span>Order</span>
            <ArrowUpRight className="w-3 h-3 text-zinc-400" />
          </button>
        </div>

      </div>
    </div>
  );
};
