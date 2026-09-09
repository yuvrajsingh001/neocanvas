import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { 
  X, ShoppingBag, Trash2, ArrowRight, ShieldCheck, 
  Sparkles, Check, CreditCard, Lock, Truck, Gift 
} from 'lucide-react';
import { CartItem } from './ConfiguratorSection';

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onRemoveItem: (index: number) => void;
}

export const CheckoutDrawer: React.FC<CheckoutDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem
}) => {
  const [promoCode, setPromoCode] = useState<string>('BLOOM50');
  const [promoApplied, setPromoApplied] = useState<boolean>(true);
  const [promoDiscount, setPromoDiscount] = useState<number>(50);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [orderComplete, setOrderComplete] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'apple' | 'card'>('apple');

  const subtotal = cartItems.reduce((acc, item) => acc + item.totalPrice, 0);
  const finalTotal = Math.max(0, subtotal - (promoApplied ? promoDiscount : 0));

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === 'BLOOM50') {
      setPromoApplied(true);
      setPromoDiscount(50);
    } else {
      alert('Invalid promo code. Try "BLOOM50" for $50 off!');
    }
  };

  const handleCompleteCheckout = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setOrderComplete(true);

      // Multi-burst confetti
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 }
      });
      setTimeout(() => {
        confetti({
          particleCount: 80,
          angle: 60,
          spread: 55,
          origin: { x: 0 }
        });
        confetti({
          particleCount: 80,
          angle: 120,
          spread: 55,
          origin: { x: 1 }
        });
      }, 250);
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
      />

      {/* Slide-over Drawer Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#FAF9F6] border-l border-black/[0.08] shadow-2xl flex flex-col justify-between p-6 sm:p-8 overflow-y-auto">
          
          {/* Top Bar */}
          <div className="flex items-center justify-between pb-4 border-b border-black/[0.08]">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#8E6F3E]" />
              <h3 className="text-lg font-bold text-[#181715] font-display">Your Living Canvas Order</h3>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-[#7A7871] hover:text-[#181715] hover:bg-black/[0.04] rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          {orderComplete ? (
            <div className="py-12 text-center space-y-5 my-auto">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <Check className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h4 className="text-2xl font-bold font-display text-[#181715]">Welcome to the Family!</h4>
                <p className="text-xs sm:text-sm text-[#5E5D58] max-w-xs mx-auto leading-relaxed">
                  Your neoCanvas reservation is confirmed. Order #NC-89421 is preparing for dispatch with free express shipping.
                </p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-black/[0.06] text-xs text-left space-y-1.5 shadow-xs">
                <div className="flex justify-between font-semibold text-[#181715]">
                  <span>Tracking Details:</span>
                  <span className="text-emerald-700 font-mono">FEDEX-PRIORITY</span>
                </div>
                <div className="flex justify-between text-[#7A7871]">
                  <span>Estimated Delivery:</span>
                  <span>2–4 Business Days</span>
                </div>
                <div className="flex justify-between text-[#7A7871]">
                  <span>Included AI Credits:</span>
                  <span className="font-bold text-[#8E6F3E]">125 Starter Credits</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setOrderComplete(false);
                  onClose();
                }}
                className="w-full bg-[#181715] text-white py-3.5 rounded-xl text-xs font-bold"
              >
                Back to neoCanvas Showcase
              </button>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="py-16 text-center space-y-4 my-auto">
              <div className="w-14 h-14 bg-black/[0.04] rounded-full flex items-center justify-center mx-auto text-[#8E8D86]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-base text-[#181715]">Your bag is currently empty</h4>
                <p className="text-xs text-[#7A7871]">Configure your frame size and finish above.</p>
              </div>
              <button
                onClick={onClose}
                className="bg-[#181715] text-white px-6 py-2.5 rounded-xl text-xs font-bold"
              >
                Explore Frames
              </button>
            </div>
          ) : (
            <div className="py-6 space-y-6 flex-1">
              
              {/* Items List */}
              <div className="space-y-4">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-2xl border border-black/[0.08] shadow-xs space-y-3 relative">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-sm font-bold text-[#181715]">{item.model.name}</h4>
                        <p className="text-xs text-[#8E6F3E] font-medium mt-0.5">{item.finish.name}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-[#181715]">${item.totalPrice}</span>
                        <button
                          onClick={() => onRemoveItem(idx)}
                          className="block text-rose-500 hover:text-rose-700 text-[10px] ml-auto mt-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {/* Included Add-ons tags */}
                    <div className="pt-2 border-t border-black/[0.04] flex flex-wrap gap-1.5 text-[10px]">
                      {item.accessories.extraCredits && (
                        <span className="bg-[#FAF8F5] border border-black/[0.06] text-[#785E32] px-2 py-0.5 rounded-md font-medium">
                          +100 AI Credits Pack
                        </span>
                      )}
                      {item.accessories.brassEasel && (
                        <span className="bg-[#FAF8F5] border border-black/[0.06] text-[#785E32] px-2 py-0.5 rounded-md font-medium">
                          +Brass Tabletop Stand
                        </span>
                      )}
                      {item.accessories.extendedCare && (
                        <span className="bg-[#FAF8F5] border border-black/[0.06] text-[#785E32] px-2 py-0.5 rounded-md font-medium">
                          +3-Yr neoCare+ Warranty
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code Box */}
              <div className="bg-white p-3.5 rounded-2xl border border-black/[0.08] shadow-xs space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Enter Promo Code"
                    className="flex-1 bg-[#FAF9F6] border border-black/[0.08] rounded-xl px-3 py-2 text-xs uppercase font-mono font-bold focus:outline-none focus:ring-1 focus:ring-[#8E6F3E]"
                  />
                  <button
                    onClick={handleApplyPromo}
                    className="bg-[#181715] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#2C2A26]"
                  >
                    Apply
                  </button>
                </div>
                {promoApplied && (
                  <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Coupon BLOOM50 applied: -$50.00 discount!
                  </p>
                )}
              </div>

              {/* Order Summary Calculations */}
              <div className="space-y-2 text-xs pt-2">
                <div className="flex justify-between text-[#5E5D58]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#181715]">${subtotal}</span>
                </div>
                <div className="flex justify-between text-[#5E5D58]">
                  <span>Express Global Shipping</span>
                  <span className="text-emerald-700 font-bold">FREE</span>
                </div>
                {promoApplied && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Launch Savings (BLOOM50)</span>
                    <span>-${promoDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#181715] pt-2 border-t border-black/[0.08]">
                  <span>Total</span>
                  <span className="text-base">${finalTotal}</span>
                </div>
              </div>

              {/* Express Payment Options */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={handleCompleteCheckout}
                  disabled={isProcessing}
                  className="w-full bg-[#181715] hover:bg-[#2C2A26] disabled:opacity-60 text-white py-3.5 rounded-2xl text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-lux-sm transition-all"
                >
                  {isProcessing ? (
                    <span>Processing Reservation...</span>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-[#C5A880]" />
                      <span>Pay ${finalTotal} with Apple Pay / Card</span>
                    </>
                  )}
                </button>
              </div>

              <div className="text-[10px] text-center text-[#7A7871] space-y-1">
                <p>30-Day Money-Back Guarantee &bull; Free Global Returns</p>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
