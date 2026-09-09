import React, { useState } from 'react';
import { Sparkles, Compass, Eye, Cast, Check, Filter } from 'lucide-react';
import { ARTWORKS, Artwork } from '../data/productData';

export const GalleryPage: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedArt, setSelectedArt] = useState<Artwork | null>(null);
  const [castSuccess, setCastSuccess] = useState<boolean>(false);

  const categories = [
    { id: 'all', label: 'All Exhibitions' },
    { id: 'japanese', label: 'Japanese Woodblock' },
    { id: 'classical', label: 'Renaissance & Baroque' },
    { id: 'contemporary', label: 'Modern & Minimalist' },
    { id: 'memory', label: 'Living Cinema-graphs' }
  ];

  const filteredArtworks = activeCategory === 'all' 
    ? ARTWORKS 
    : ARTWORKS.filter(a => a.category === activeCategory);

  const handleCast = (art: Artwork) => {
    setSelectedArt(art);
    setCastSuccess(true);
    setTimeout(() => setCastSuccess(false), 2500);
  };

  return (
    <div className="py-12 lg:py-20 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 space-y-12">
      
      {/* Header */}
      <div className="border-b border-stone-200 pb-8 space-y-3">
        <span className="text-xs font-mono uppercase tracking-widest text-stone-500">
          The Curated Permanent Collection
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold font-display text-stone-900">
          10,000+ Museum Masterpieces
        </h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-2xl">
          High-resolution museum archives from The Metropolitan Museum of Art, Louvre, and Smithsonian calibrated specifically for the neoCanvas optical surface. 100% free with every frame.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              activeCategory === cat.id
                ? 'bg-stone-900 text-white'
                : 'bg-white hover:bg-stone-50 text-stone-600 border border-stone-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Artworks Masonry / Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredArtworks.map((art) => (
          <div
            key={art.id}
            className="bg-white rounded-3xl p-4 border border-stone-200 shadow-lux-sm flex flex-col justify-between space-y-4 group hover:shadow-lux-md transition-shadow"
          >
            {/* Image Frame */}
            <div className="rounded-2xl overflow-hidden bg-stone-100 aspect-[4/3] relative">
              <img
                src={art.imageUrl}
                alt={art.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute top-3 left-3 bg-stone-900/70 backdrop-blur-md px-2 py-0.5 rounded text-[10px] text-white font-mono uppercase">
                {art.category}
              </div>
            </div>

            {/* Artwork Metadata */}
            <div className="space-y-1">
              <h3 className="text-base font-bold text-stone-900 font-display">
                {art.title}
              </h3>
              <p className="text-xs text-stone-600">
                {art.artist} &bull; <span className="font-mono text-stone-400">{art.year}</span>
              </p>
              <p className="text-[11px] text-stone-500 font-serif italic pt-1">
                {art.institution}
              </p>
            </div>

            {/* Motion details & Cast button */}
            <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
              <span className="text-[10px] text-stone-500 font-mono">
                Living Loop: 60fps
              </span>
              <button
                onClick={() => handleCast(art)}
                className="bg-stone-900 hover:bg-stone-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <Cast className="w-3.5 h-3.5" />
                <span>Cast to Frame</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Cast Toast */}
      {castSuccess && (
        <div className="fixed bottom-6 right-6 bg-stone-900 text-white px-5 py-3 rounded-2xl text-xs font-medium shadow-2xl flex items-center gap-2.5 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>"{selectedArt?.title}" transmitted to your living room frame.</span>
        </div>
      )}

    </div>
  );
};
