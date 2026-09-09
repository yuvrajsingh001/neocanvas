import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowUpRight, RotateCcw, Check, Sparkles, 
  Sun, Moon, Eye, Layers, ShieldCheck, Zap,
  Compass, Infinity, Smartphone, ShoppingBag,
  Sliders, BatteryFull, Mail, Clock, MessageSquare
} from 'lucide-react';
import { FRAME_FINISHES, ARTWORKS, FrameFinish, Artwork } from '../data/productData';
import { PageId } from '../components/Navbar';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  onOpenCart?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenCart }) => {
  const [selectedFinish, setSelectedFinish] = useState<FrameFinish>(FRAME_FINISHES[0]);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork>(ARTWORKS[0]);
  const [isPortrait, setIsPortrait] = useState<boolean>(false);
  const [ambientSetting, setAmbientSetting] = useState<'day' | 'evening'>('day');
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "What is neoCanvas Living Display?",
      a: "neoCanvas is a matte digital canvas with companion app sync over your home Wi‑Fi, display filters (Paper / Ink / Grayscale), curated art, and optional AI living video via credit packs — without a mandatory subscription."
    },
    {
      q: "What Wi‑Fi and setup do I need?",
      a: "The frame needs 2.4 GHz Wi‑Fi and stays plugged in. Put your phone on the same network, open the free app, and enter the on-screen 4-digit PIN. No account required for local photo/video sync."
    },
    {
      q: "Are there any monthly subscription fees?",
      a: "None for local sync or the companion app. AI uses one-time credit packs (credits_50 / credits_150 / credits_500). Remote casting from outside your home is Phase 2 and not included at soft launch."
    },
    {
      q: "What is the warranty and trial period?",
      a: "Soft-launch target: 30-day in-home trial and a 2-year hardware warranty — confirm the live policy on your order confirmation."
    }
  ];

  return (
    <div className="space-y-0 text-[#09090B] font-sans">
      
      {/* ─── SECTION 1: HERO (Matching Framer Hero) ────────────────── */}
      <section className="relative bg-[#0D0D0F] text-white py-16 lg:py-24 px-6 sm:px-10 lg:px-16 overflow-hidden border-b border-zinc-800">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Typography & CTAs */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left flex flex-col items-center lg:items-start">
            
            {/* Top Badge */}
            <div className="framer-badge bg-zinc-900 border border-zinc-700">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>Living Art Canvas &bull; 2.5K Matte</span>
            </div>

            {/* Headline */}
            <div className="space-y-1">
              <div className="text-xs font-mono uppercase tracking-[0.25em] text-zinc-400">
                neoCanvas Edition
              </div>
              <h1 className="framer-h1 text-white text-3xl sm:text-5xl lg:text-6xl tracking-[0.14em] font-light leading-[1.08]">
                Art that breathes.
              </h1>
              <div className="font-serif italic text-amber-200/90 text-2xl sm:text-3xl font-normal pt-1">
                Memories that live forever.
              </div>
            </div>

            {/* Subtitle */}
            <p className="framer-body text-zinc-400 text-sm sm:text-base max-w-lg leading-relaxed">
              Desktop-class optical clarity and generative neural motion in handcrafted solid European timber. Indistinguishable from museum archival paper.
            </p>

            {/* CTA Row (FX Button, Mic Button, Cart) */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                onClick={() => onNavigate('shop')}
                className="framer-fx-button bg-white text-zinc-950 hover:bg-zinc-100 shadow-lg"
              >
                <span>Pre-Order Canvas</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigate('technology')}
                className="framer-secondary-button bg-zinc-900/80 text-white border-zinc-700 hover:bg-zinc-800"
              >
                <span>Explore Tech</span>
              </button>

              <button
                onClick={onOpenCart}
                className="w-11 h-11 rounded-full bg-zinc-900 border border-zinc-700 text-white flex items-center justify-center hover:bg-zinc-800 transition-colors"
                title="View Bag"
              >
                <ShoppingBag className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-4 pt-2 text-[11px] font-mono text-zinc-400">
              <span>✓ 0% Glare</span>
              <span>&bull;</span>
              <span>✓ TrueAmbient™ CCT</span>
              <span>&bull;</span>
              <span>✓ $0/mo Subscriptions</span>
            </div>

          </div>

          {/* Right Column: Physical Product Visualizer (ProductVisual in Framer) */}
          <div className="lg:col-span-6 flex flex-col items-center">
            
            {/* Frame Top Controls */}
            <div className="flex items-center gap-2 mb-4 bg-zinc-900/80 p-1.5 rounded-2xl border border-zinc-700/80 text-xs font-mono">
              <button
                onClick={() => setIsPortrait(!isPortrait)}
                className="px-2.5 py-1 rounded-xl bg-zinc-800 text-zinc-200 hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3 text-amber-400" />
                <span>{isPortrait ? 'Portrait' : 'Landscape'}</span>
              </button>

              <div className="h-4 w-px bg-zinc-700" />

              <div className="flex items-center gap-1">
                {FRAME_FINISHES.map(f => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFinish(f)}
                    className={`w-4 h-4 rounded-full border transition-transform ${selectedFinish.id === f.id ? 'scale-125 ring-2 ring-amber-400' : 'opacity-70'}`}
                    style={{ backgroundColor: f.colorHex }}
                    title={f.name}
                  />
                ))}
              </div>
            </div>

            {/* Physical Frame Box */}
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              className={`relative transition-all duration-500 rounded-3xl p-4 sm:p-5 shadow-2xl border-4 ${selectedFinish.borderStyle}`}
              style={{
                width: isPortrait ? '280px' : '100%',
                maxWidth: isPortrait ? '310px' : '520px',
                aspectRatio: isPortrait ? '10/14' : '16/10.5',
              }}
            >
              {/* Inner Matted Frame */}
              <div className="w-full h-full rounded-2xl bg-[#FAF8F5] p-3 shadow-inner flex flex-col justify-center items-center relative overflow-hidden border border-black/10">
                <div className="w-full h-full rounded-xl overflow-hidden relative bg-black shadow-sm flex items-center justify-center">
                  <img
                    src={selectedArtwork.imageUrl}
                    alt={selectedArtwork.title}
                    className="w-full h-full object-cover animate-living-breathe"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-black/[0.02] to-white/[0.04] pointer-events-none mix-blend-overlay" />
                  
                  <div className="absolute bottom-2.5 left-2.5 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded text-[9px] text-white font-mono flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{selectedArtwork.title}</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Artwork Selector Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 w-full max-w-lg">
              {ARTWORKS.slice(0, 4).map((art) => (
                <button
                  key={art.id}
                  onClick={() => {
                    setSelectedArtwork(art);
                    if (art.aspect === 'portrait') setIsPortrait(true);
                    else setIsPortrait(false);
                  }}
                  className={`p-2 rounded-xl text-left border transition-all flex items-center gap-2 ${
                    selectedArtwork.id === art.id
                      ? 'bg-zinc-800 border-amber-400 text-white'
                      : 'bg-zinc-900/60 hover:bg-zinc-800 border-zinc-700 text-zinc-400'
                  }`}
                >
                  <img src={art.imageUrl} className="w-7 h-7 rounded object-cover flex-shrink-0" />
                  <span className="text-[10px] font-mono truncate">{art.title}</span>
                </button>
              ))}
            </div>

          </div>

        </div>
      </section>

      {/* ─── SECTION 2: PRODUCT SHOWCASE (Matching Framer ProductShowcase in Warm Stone /Background 2) ─── */}
      <section className="py-20 bg-[#F4F2EE] px-6 sm:px-10 lg:px-16 border-b border-stone-300">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Text Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="framer-overline text-stone-500">
              neoCanvas Studio GX-1 &bull; 2026 Collection
            </div>

            <h2 className="framer-section-1 text-stone-950 text-3xl sm:text-4xl lg:text-5xl">
              Limitless beauty in your space.
            </h2>

            <p className="framer-body text-stone-600 text-sm sm:text-base leading-relaxed">
              The neoCanvas GX-1 redefines digital art displays. Powered by a next-generation neural video processor and nanoscale micro-etched glass, you won’t miss a single brushstroke.
            </p>

            {/* Specs Bullet Stack (Matching Framer Specs list) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-stone-900 flex-shrink-0" />
                <span className="framer-body-sm font-medium text-stone-800">
                  2.5K TrueColor IPS Display &bull; Nanoscale Anti-Glare Glass (0% Reflection)
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-stone-900 flex-shrink-0" />
                <span className="framer-body-sm font-medium text-stone-800">
                  TrueAmbient™ Dual 360° Spectral CCT Sensors (2200K–6500K dynamic tuning)
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-stone-900 flex-shrink-0" />
                <span className="framer-body-sm font-medium text-stone-800">
                  Built-in Kling 3.0 & Flux Neural Living Cinema-graph Engine (60fps loop)
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-stone-900 flex-shrink-0" />
                <span className="framer-body-sm font-medium text-stone-800">
                  Free iOS & Android Companion Cloud Sync & 10,000+ Museum Classics
                </span>
              </div>
            </div>

            <div className="pt-4">
              <button
                onClick={() => onNavigate('shop')}
                className="framer-fx-button bg-stone-900 text-white hover:bg-stone-800"
              >
                <span>Customize & Order</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Visual Column */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden bg-stone-200 border border-stone-300 shadow-xl h-[440px] sm:h-[500px]">
              <img
                src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1000&auto=format&fit=crop&q=85"
                alt="neoCanvas living room in situ"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

        </div>
      </section>

      {/* ─── SECTION 3: FEATURES GRID (Matching Framer Features in /Background 3) ─── */}
      <section className="py-20 bg-[#141418] text-white px-6 sm:px-10 lg:px-16 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto space-y-12">
          
          <div className="text-center space-y-3">
            <div className="framer-overline text-zinc-400">
              Why neoCanvas?
            </div>
            <h2 className="framer-section-2 text-white text-3xl sm:text-4xl tracking-[0.14em]">
              Engineered for Serenity.
            </h2>
          </div>

          {/* 3-Column Grid (Matching Framer Feature1, Feature2, Feature3) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            
            {/* Feature 1 */}
            <div className="bg-[#1C1C22] p-7 rounded-2xl border border-zinc-800 space-y-4 flex flex-col justify-between">
              <div className="w-9 h-9 rounded-lg bg-black flex items-center justify-center border border-zinc-800">
                <Eye className="w-4 h-4 text-white" />
              </div>
              <div className="space-y-1">
                <h3 className="font-oxanium font-bold text-lg text-white">Nanoscale Matte Glass</h3>
                <p className="framer-body-sm text-zinc-400 text-xs sm:text-[13px] leading-relaxed">
                  Chemical micro-etched optical surface eliminates 99.8% of glare. Provides true paper tooth texture under any light.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="bg-[#1C1C22] p-7 rounded-2xl border border-zinc-800 space-y-4 flex flex-col justify-between">
              <div className="w-9 h-9 rounded-lg bg-black flex items-center justify-center border border-zinc-800">
                <Sun className="w-4 h-4 text-white" />
              </div>
              <div className="space-y-1">
                <h3 className="font-oxanium font-bold text-lg text-white">TrueAmbient™ Sensor</h3>
                <p className="framer-body-sm text-zinc-400 text-xs sm:text-[13px] leading-relaxed">
                  Dynamic 2200K–6500K spectral sensor balances display temperature with your room's natural and artificial lighting.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="bg-[#1C1C22] p-7 rounded-2xl border border-zinc-800 space-y-4 flex flex-col justify-between">
              <div className="w-9 h-9 rounded-lg bg-black flex items-center justify-center border border-zinc-800">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div className="space-y-1">
                <h3 className="font-oxanium font-bold text-lg text-white">Living Neural AI</h3>
                <p className="framer-body-sm text-zinc-400 text-xs sm:text-[13px] leading-relaxed">
                  Flux and Kling 3.0 motion engine converts static memories and classical fine art into subtle, breathing 60fps cinema-graphs.
                </p>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ─── SECTION 4: GALLERY BENTO GRID (Matching Framer Gallery in /Background 4) ─── */}
      <section className="py-20 bg-white px-6 sm:px-10 lg:px-16 border-b border-stone-200">
        <div className="max-w-6xl mx-auto space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="framer-badge-light">
              <span>Gallery</span>
            </div>
            <h2 className="framer-section-2 text-stone-950 text-3xl sm:text-4xl tracking-[0.14em]">
              Every Angle. Every Detail.
            </h2>
            <p className="framer-body text-stone-600 text-sm max-w-lg mx-auto">
              neoCanvas is precision-crafted from sustainable European Oak and American Walnut. Explore it in every setting.
            </p>
          </div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="h-72 rounded-3xl overflow-hidden bg-stone-100 border border-stone-200 relative group shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1544457070-4cd773b4d71e?w=800&auto=format&fit=crop&q=80"
                alt="Nordic Oak Timber Finish"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-white text-[11px] font-mono">
                Solid Nordic Light Oak
              </div>
            </div>

            <div className="h-72 rounded-3xl overflow-hidden bg-stone-100 border border-stone-200 relative group shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80"
                alt="Smoked Walnut Finish"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-white text-[11px] font-mono">
                Smoked American Walnut
              </div>
            </div>

            <div className="h-72 rounded-3xl overflow-hidden bg-stone-100 border border-stone-200 relative group shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&auto=format&fit=crop&q=80"
                alt="Mid-century study"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-white text-[11px] font-mono">
                Magnetic Flush Mount
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ─── SECTION 5: REVIEWS / TESTIMONIALS (Matching Framer Reviews) ─── */}
      <section className="py-20 bg-[#F4F2EE] px-6 sm:px-10 lg:px-16 border-b border-stone-300">
        <div className="max-w-6xl mx-auto space-y-12">
          
          <div className="text-center space-y-3">
            <div className="framer-badge">
              <span>Reviews</span>
            </div>
            <h2 className="framer-section-2 text-stone-950 text-3xl sm:text-4xl tracking-[0.14em]">
              What Curators Say.
            </h2>
            <p className="framer-body text-stone-600 text-sm">
              Rated 4.9/5 from over 2,400 verified collectors and interior designers worldwide.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="bg-white p-7 rounded-3xl border border-stone-200 space-y-4 shadow-sm flex flex-col justify-between">
              <p className="font-serif italic text-stone-800 text-sm leading-relaxed">
                "The anti-glare finish is genuinely indistinguishable from archival cotton paper. My clients are mesmerized."
              </p>
              <div className="pt-2 border-t border-stone-100 text-xs">
                <p className="font-bold text-stone-950">Elena Rostova</p>
                <p className="text-stone-500 font-mono text-[11px]">Architect & Designer, Milan</p>
              </div>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-stone-200 space-y-4 shadow-sm flex flex-col justify-between">
              <p className="font-serif italic text-stone-800 text-sm leading-relaxed">
                "The AI Living Cinema-graph engine blew me away. It turned our 35mm Greece family memory into subtle, living art."
              </p>
              <div className="pt-2 border-t border-stone-100 text-xs">
                <p className="font-bold text-stone-950">Marcus Vance</p>
                <p className="text-stone-500 font-mono text-[11px]">Fine Art Photographer, London</p>
              </div>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-stone-200 space-y-4 shadow-sm flex flex-col justify-between">
              <p className="font-serif italic text-stone-800 text-sm leading-relaxed">
                "Zero subscription fees is unheard of today. We cast photos from Paris to my parents in Seoul in seconds."
              </p>
              <div className="pt-2 border-t border-stone-100 text-xs">
                <p className="font-bold text-stone-950">Dr. Sarah & James Kim</p>
                <p className="text-stone-500 font-mono text-[11px]">San Francisco & Seoul</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ─── SECTION 6: FAQS (Matching Framer FaQs) ─── */}
      <section className="py-20 bg-[#141418] text-white px-6 sm:px-10 lg:px-16 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Column (Matching Framer FaqLeft: 380px) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="framer-badge bg-zinc-900 border border-zinc-700">
              <span>FAQs</span>
            </div>
            <h2 className="framer-section-1 text-white text-3xl sm:text-4xl">
              Got Questions?
            </h2>
            <p className="framer-body text-zinc-400 text-sm leading-relaxed">
              Everything you need to know about neoCanvas hardware, shipping, software sync, and warranty. Reach out directly anytime.
            </p>

            <a
              href="mailto:hello@neocanvas.art"
              className="inline-flex items-center gap-3 p-4 rounded-xl bg-[#1C1C22] border border-zinc-800 text-xs font-mono text-zinc-300 hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4 text-amber-400" />
              <span>hello@neocanvas.art</span>
            </a>
          </div>

          {/* Right Column: Accordion (Matching Framer FaqRight) */}
          <div className="lg:col-span-8 space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div
                  key={idx}
                  onClick={() => setActiveFaq(isOpen ? null : idx)}
                  className="bg-[#1C1C22] rounded-2xl border border-zinc-800 p-5 cursor-pointer transition-all hover:border-zinc-700"
                >
                  <div className="flex items-center justify-between font-bold text-sm text-white">
                    <span className="font-oxanium">{faq.q}</span>
                    <span className="text-amber-400 font-mono text-sm">{isOpen ? '−' : '+'}</span>
                  </div>
                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-zinc-800 text-xs text-zinc-400 leading-relaxed font-inter animate-in fade-in duration-200">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* ─── SECTION 7: CONTACT & PRE-ORDER (Matching Framer Contact) ─── */}
      <section className="py-20 bg-white px-6 sm:px-10 lg:px-16">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Contact Left */}
          <div className="lg:col-span-5 space-y-6">
            <div className="framer-badge-light">
              <span>Contact</span>
            </div>
            <h2 className="framer-section-1 text-stone-950 text-3xl sm:text-4xl">
              Get in Touch.
            </h2>
            <p className="framer-body text-stone-600 text-sm leading-relaxed">
              Questions, gallery partnerships, or architectural inquiries — our team in Copenhagen and San Francisco reads every message.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                <Mail className="w-4 h-4 text-stone-700" />
                <div>
                  <p className="font-bold text-stone-900">Email</p>
                  <p className="text-stone-500 font-mono">concierge@neocanvas.art</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                <Clock className="w-4 h-4 text-stone-700" />
                <div>
                  <p className="font-bold text-stone-900">Concierge Hours</p>
                  <p className="text-stone-500 font-mono">Mon–Fri, 9 am–6 pm EST</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Right / Form */}
          <div className="lg:col-span-7 bg-[#F4F2EE] p-8 sm:p-10 rounded-3xl border border-stone-300 shadow-sm space-y-4">
            <h3 className="font-oxanium font-bold text-lg text-stone-950">
              Send an Inquiry or Reserve Early Access
            </h3>
            
            <form onSubmit={(e) => { e.preventDefault(); alert('Thank you! Your message has been sent to our concierge team.'); }} className="space-y-4 text-xs font-mono">
              <div className="space-y-1">
                <label className="text-stone-600 uppercase">Your Name</label>
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  className="w-full p-3.5 bg-white rounded-xl border border-stone-300 text-stone-950 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-950"
                />
              </div>

              <div className="space-y-1">
                <label className="text-stone-600 uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@domain.com"
                  className="w-full p-3.5 bg-white rounded-xl border border-stone-300 text-stone-950 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-950"
                />
              </div>

              <div className="space-y-1">
                <label className="text-stone-600 uppercase">Message / Frame Inquiries</label>
                <textarea
                  rows={3}
                  required
                  placeholder="How can our concierge assist you?"
                  className="w-full p-3.5 bg-white rounded-xl border border-stone-300 text-stone-950 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-950 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-stone-950 hover:bg-stone-800 text-white py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs shadow-md transition-all"
              >
                Submit Message
              </button>
            </form>
          </div>

        </div>
      </section>

    </div>
  );
};
