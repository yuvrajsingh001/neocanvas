import React, { useState, useEffect } from 'react';
import { Navbar, PageId } from './components/Navbar';
import { BottomStickyBar } from './components/BottomStickyBar';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { TechnologyPage } from './pages/TechnologyPage';
import { GalleryPage } from './pages/GalleryPage';
import { AboutPage } from './pages/AboutPage';
import { SupportPage } from './pages/SupportPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { CheckoutDrawer } from './components/CheckoutDrawer';
import { Footer } from './components/Footer';
import { CartItem } from './components/ConfiguratorSection';
import { PRODUCT_MODELS, FRAME_FINISHES } from './data/productData';

export function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [cartItems, setCartItems] = useState<CartItem[]>([
    {
      model: PRODUCT_MODELS[1], // 15.6" Gallery
      finish: FRAME_FINISHES[0], // Nordic Light Oak
      accessories: {
        brassEasel: false,
        extraCredits: true,
        extendedCare: false
      },
      totalPrice: PRODUCT_MODELS[1].price + 15
    }
  ]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  const handleNavigate = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (newItem: CartItem) => {
    setCartItems((prev) => [...prev, newItem]);
    setIsCheckoutOpen(true);
  };

  const handleRemoveItem = (index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-900 flex flex-col font-sans selection:bg-amber-100 selection:text-zinc-900">
      
      {/* Floating Capsule Header */}
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        cartCount={cartItems.length}
        onOpenCart={() => setIsCheckoutOpen(true)}
      />

      {/* Main Pages */}
      <main className="flex-grow">
        {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
        {currentPage === 'shop' && <ShopPage onAddToCart={handleAddToCart} />}
        {currentPage === 'technology' && <TechnologyPage />}
        {currentPage === 'gallery' && <GalleryPage />}
        {currentPage === 'about' && <AboutPage />}
        {currentPage === 'support' && <SupportPage />}
        {currentPage === 'privacy' && <PrivacyPage />}
      </main>

      {/* AuraMax Floating Bottom Bar on Scroll */}
      <BottomStickyBar
        onNavigate={handleNavigate}
        onOpenCart={() => setIsCheckoutOpen(true)}
      />

      {/* Slide-over Checkout Drawer */}
      <CheckoutDrawer
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        onRemoveItem={handleRemoveItem}
      />

      {/* Minimalist AuraMax Footer */}
      <Footer onNavigate={handleNavigate} />

    </div>
  );
}

export default App;
