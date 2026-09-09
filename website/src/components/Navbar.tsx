import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu, X, ArrowUpRight } from 'lucide-react';

export type PageId = 'home' | 'shop' | 'technology' | 'gallery' | 'about' | 'support' | 'privacy';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  cartCount,
  onOpenCart
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems: { id: PageId; label: string }[] = [
    { id: 'home', label: 'Overview' },
    { id: 'shop', label: 'Shop' },
    { id: 'technology', label: 'Technology' },
    { id: 'gallery', label: 'Collections' },
    { id: 'about', label: 'Our Story' },
    { id: 'support', label: 'Support' }
  ];

  return (
    <>
      {/* Top Quiet Announcement */}
      <div className="bg-[#09090B] text-[#FAFAFA] text-xs py-2 px-4 text-center font-mono tracking-wide flex items-center justify-center gap-2 border-b border-zinc-800">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-zinc-300">Edition 01: Free worldwide shipping &bull; 30-day home trial &bull; Code:</span>
        <span className="text-amber-300 font-bold">BLOOM50</span>
      </div>

      {/* Floating AuraMax Capsule Header */}
      <header className="sticky top-4 z-40 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto my-2">
        <div className="auramax-glass-nav rounded-full px-5 py-2.5 flex items-center justify-between">
          
          {/* Brand Logo */}
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="w-7 h-7 rounded-lg bg-zinc-900 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
              <div className="w-3.5 h-3.5 border border-amber-200/70 rounded-[2px] flex items-center justify-center">
                <div className="w-1 h-1 bg-amber-200 rounded-[0.5px]"></div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-base tracking-tight text-zinc-900">
                neo<span className="font-serif italic font-normal text-zinc-600">Canvas</span>
              </span>
              <span className="hidden sm:inline-block text-[9px] font-mono uppercase tracking-wider bg-zinc-100 text-zinc-600 px-1.5 py-0.5 rounded border border-zinc-200">
                2.5K Matte
              </span>
            </div>
          </button>

          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center gap-1 bg-zinc-100/80 p-1 rounded-full border border-zinc-200/80 text-xs font-medium">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`px-3.5 py-1.5 rounded-full transition-all text-xs ${
                    isActive
                      ? 'bg-white text-zinc-900 font-semibold shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2.5">
            {/* Bag Button */}
            <button
              onClick={onOpenCart}
              className="relative p-2 text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200/80 rounded-full transition-colors"
              aria-label="View bag"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-zinc-900 text-white text-[9px] font-mono font-bold rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Order Button */}
            <button
              onClick={() => onNavigate('shop')}
              className="hidden sm:inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-all shadow-xs"
            >
              <span>Order Now</span>
              <span className="font-mono text-zinc-400 text-[11px]">$199</span>
              <ArrowUpRight className="w-3 h-3 text-zinc-400" />
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 text-zinc-700 hover:text-zinc-950"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-2 bg-white rounded-3xl border border-zinc-200 p-5 space-y-3 shadow-xl animate-in fade-in duration-200">
            <div className="flex flex-col space-y-1.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`text-left text-sm px-3 py-2 rounded-xl transition-colors ${
                    currentPage === item.id
                      ? 'bg-zinc-100 text-zinc-900 font-bold'
                      : 'text-zinc-600 hover:bg-zinc-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-zinc-100">
              <button
                onClick={() => {
                  onNavigate('shop');
                  setMobileMenuOpen(false);
                }}
                className="w-full bg-zinc-900 text-white py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
              >
                <span>Order neoCanvas</span>
                <span className="text-zinc-400 font-mono">From $199</span>
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
