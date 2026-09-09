import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Compass, BookOpen, Wand2, Monitor, User,
  ChevronRight, ChevronDown, Plus, Check,
  Moon, Sun, Sparkles, Settings,
  Heart, Search, Filter, Video, Mic,
  ArrowUp, Camera, Globe, Wifi, HelpCircle,
  Shuffle, X, Cast, Zap,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = "discover" | "library" | "create" | "devices" | "profile";

// ─── Data ────────────────────────────────────────────────────────────────────

const ARTWORKS = [
  {
    id: "1",
    title: "The Great Wave off Kanagawa",
    artist: "Katsushika Hokusai",
    year: "c. 1831",
    institution: "The Metropolitan Museum of Art",
    medium: "Woodblock print; ink and color on paper",
    theme: "Japanese Woodblock",
    img: "https://images.unsplash.com/photo-1783958384742-b316026f543c?w=900&h=560&fit=crop&auto=format",
  },
  {
    id: "2",
    title: "Portrait of a Young Woman",
    artist: "Rogier van der Weyden",
    year: "c. 1460",
    institution: "Cleveland Museum of Art",
    medium: "Oil on oak panel",
    theme: "High Renaissance",
    img: "https://images.unsplash.com/photo-1693067821550-064a6c8683f8?w=520&h=700&fit=crop&auto=format",
  },
  {
    id: "3",
    title: "Woman at the Window",
    artist: "Flemish School",
    year: "c. 1490",
    institution: "Cleveland Museum of Art",
    medium: "Oil on panel",
    theme: "High Renaissance",
    img: "https://images.unsplash.com/photo-1701960125259-14de0d70ae2d?w=520&h=700&fit=crop&auto=format",
  },
  {
    id: "4",
    title: "Woman in Red",
    artist: "Smithsonian Collection",
    year: "c. 1680",
    institution: "Smithsonian Institution",
    medium: "Oil on canvas",
    theme: "High Renaissance",
    img: "https://images.unsplash.com/photo-1777633102281-a9f3fbbeb38b?w=520&h=680&fit=crop&auto=format",
  },
  {
    id: "5",
    title: "Winter Bridge at Kinryūzan",
    artist: "Utagawa Hiroshige",
    year: "c. 1857",
    institution: "The Metropolitan Museum of Art",
    medium: "Woodblock print; ink and color on paper",
    theme: "Japanese Woodblock",
    img: "https://images.unsplash.com/photo-1784014901189-88000fdaf626?w=900&h=560&fit=crop&auto=format",
  },
  {
    id: "6",
    title: "Solitude at the Window",
    artist: "Kitagawa Utamaro",
    year: "c. 1795",
    institution: "Smithsonian Institution",
    medium: "Woodblock print; ink on paper",
    theme: "Japanese Woodblock",
    img: "https://images.unsplash.com/photo-1779364090207-ad492f44c3cc?w=520&h=720&fit=crop&auto=format",
  },
  {
    id: "7",
    title: "Sand Figure at Dawn",
    artist: "Faraz Ahanin",
    year: "2024",
    institution: "Private Collection",
    medium: "Fine art photography",
    theme: "Minimalist",
    img: "https://images.unsplash.com/photo-1784447138781-b78c8e972fda?w=900&h=560&fit=crop&auto=format",
  },
  {
    id: "8",
    title: "Abstract Shore",
    artist: "Robert Clark",
    year: "2024",
    institution: "Private Collection",
    medium: "Long-exposure photography",
    theme: "Minimalist",
    img: "https://images.unsplash.com/photo-1782127807629-022bd7ecede3?w=900&h=560&fit=crop&auto=format",
  },
  {
    id: "9",
    title: "Grove Intervals",
    artist: "Abdullah Ahmad",
    year: "2023",
    institution: "Private Collection",
    medium: "Fine art photography",
    theme: "Minimalist",
    img: "https://images.unsplash.com/photo-1772532308839-83ae33bfb69b?w=700&h=500&fit=crop&auto=format",
  },
];

const EXHIBITIONS = [
  { id: "e1", name: "Japanese Woodblock", count: 47, img: "https://images.unsplash.com/photo-1783958384742-b316026f543c?w=280&h=420&fit=crop&auto=format" },
  { id: "e2", name: "High Renaissance", count: 83, img: "https://images.unsplash.com/photo-1693067821550-064a6c8683f8?w=280&h=420&fit=crop&auto=format" },
  { id: "e3", name: "Nordic Realism", count: 31, img: "https://images.unsplash.com/photo-1782127807629-022bd7ecede3?w=280&h=420&fit=crop&auto=format" },
  { id: "e4", name: "Minimalist Photo", count: 56, img: "https://images.unsplash.com/photo-1784447138781-b78c8e972fda?w=280&h=420&fit=crop&auto=format" },
  { id: "e5", name: "Bauhaus", count: 24, img: "https://images.unsplash.com/photo-1772532308839-83ae33bfb69b?w=280&h=420&fit=crop&auto=format" },
];

const GENERATIONS = [
  {
    id: "g1",
    prompt: "Cinematic naturalistic color, shallow depth of field, woman portrait in dark interior",
    img: "https://images.unsplash.com/photo-1606819717115-9159c900370b?w=400&h=400&fit=crop&auto=format",
    canvas: "Living Room",
    date: "Aug 17",
  },
  {
    id: "g2",
    prompt: "Cinematic shot of a horse through golden Icelandic fields, dusk light, wide format",
    img: "https://images.unsplash.com/photo-1784447138781-b78c8e972fda?w=400&h=400&fit=crop&auto=format",
    canvas: "Study",
    date: "Aug 16",
  },
  {
    id: "g3",
    prompt: "Abstract coastal dawn, Norwegian light, vast horizon, oil impasto texture",
    img: "https://images.unsplash.com/photo-1782127807629-022bd7ecede3?w=400&h=400&fit=crop&auto=format",
    canvas: "Living Room",
    date: "Aug 15",
  },
  {
    id: "g4",
    prompt: "Dense ancient forest, vertical light rays through canopy, minimalist composition",
    img: "https://images.unsplash.com/photo-1772532308839-83ae33bfb69b?w=400&h=400&fit=crop&auto=format",
    canvas: "Study",
    date: "Aug 15",
  },
];

const CANVASES = [
  {
    id: "c1",
    name: "Living Room",
    room: "Main Floor",
    status: "active" as const,
    currentArt: "The Great Wave off Kanagawa",
    resolution: "3840×2160",
    online: true,
    artImg: "https://images.unsplash.com/photo-1783958384742-b316026f543c?w=120&h=70&fit=crop&auto=format",
    lastSeen: "Active now",
    schedule: { sleep: "23:00", wake: "07:30" },
  },
  {
    id: "c2",
    name: "Study",
    room: "Second Floor",
    status: "sleeping" as const,
    currentArt: "Sand Figure at Dawn",
    resolution: "2560×1600",
    online: true,
    artImg: "https://images.unsplash.com/photo-1784447138781-b78c8e972fda?w=120&h=70&fit=crop&auto=format",
    lastSeen: "Last seen 17 Aug, 5:35 PM",
    schedule: { sleep: "22:00", wake: "08:00" },
  },
  {
    id: "c3",
    name: "Primary Bedroom",
    room: "Second Floor",
    status: "offline" as const,
    currentArt: "—",
    resolution: "3840×2160",
    online: false,
    artImg: null,
    lastSeen: "Last seen 14 Aug, 9:15 AM",
    schedule: { sleep: "21:30", wake: "09:00" },
  },
];

// ─── Primitives ───────────────────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] tracking-[0.18em] uppercase font-['DM_Mono'] text-[#706a5f]">
      {children}
    </span>
  );
}

function StatusPill({ status }: { status: "active" | "sleeping" | "offline" }) {
  const cfg = {
    active: { dot: "bg-[#c4a265] shadow-[0_0_6px_rgba(196,162,101,0.6)]", text: "text-[#c4a265]", label: "Active" },
    sleeping: { dot: "bg-[#706a5f]", text: "text-[#706a5f]", label: "Sleeping" },
    offline: { dot: "bg-[#3a3532]", text: "text-[#3a3532]", label: "Offline" },
  }[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] tracking-[0.15em] uppercase font-['DM_Mono'] ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function SendBadge() {
  return (
    <span className="px-2 py-1 bg-[rgba(11,11,9,0.75)] border border-[rgba(196,162,101,0.3)] text-[#c4a265] text-[8px] tracking-wider font-['DM_Mono']">
      SEND
    </span>
  );
}

// ─── Discover ────────────────────────────────────────────────────────────────

function DiscoverScreen() {
  const [search, setSearch] = useState("");
  const [contentTab, setContentTab] = useState<"artwork" | "collections">("artwork");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const toggleFav = (id: string) => {
    setFavorites(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const featured = ARTWORKS[0];
  const grid = search
    ? ARTWORKS.filter(a =>
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.artist.toLowerCase().includes(search.toLowerCase())
      )
    : ARTWORKS.slice(1);

  return (
    <div className="h-full overflow-y-auto scrollbar-none pb-24">
      <div className="px-5 pt-5 pb-3">
        <Label>Discover</Label>
        <h1 className="text-[24px] font-['Gloock'] text-[#ede9e0] leading-tight mt-1">
          Find what belongs<br />on the wall.
        </h1>
      </div>

      {/* Search */}
      <div className="px-5 mb-4">
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border border-[rgba(255,255,255,0.08)] bg-[#111110] focus-within:border-[rgba(255,255,255,0.14)] transition-colors">
          <Search size={13} className="text-[#4a4542] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search title, artist, medium..."
            className="flex-1 bg-transparent text-[13px] font-['Instrument_Sans'] text-[#ede9e0] placeholder-[#3a3532] outline-none"
          />
          {search && (
            <button onClick={() => setSearch("")} className="shrink-0">
              <X size={12} className="text-[#706a5f]" />
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="flex items-end px-5 border-b border-[rgba(255,255,255,0.06)]">
        {(["artwork", "collections"] as const).map(t => (
          <button
            key={t}
            onClick={() => setContentTab(t)}
            className={`pb-2.5 mr-5 text-[10px] tracking-[0.15em] uppercase font-['DM_Mono'] border-b-[1.5px] transition-colors ${
              contentTab === t ? "border-[#c4a265] text-[#c4a265]" : "border-transparent text-[#706a5f] hover:text-[#9a9488]"
            }`}
          >
            {t === "artwork" ? "Artwork" : "Collections"}
          </button>
        ))}
        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          className="ml-auto pb-2.5 flex items-center gap-1.5 text-[10px] tracking-[0.12em] uppercase font-['DM_Mono'] text-[#706a5f] hover:text-[#9a9488] transition-colors"
        >
          <Filter size={11} />
          Filters
          <ChevronDown size={10} className={`transition-transform duration-200 ${filtersOpen ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* Filters panel */}
      <AnimatePresence initial={false}>
        {filtersOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-[rgba(255,255,255,0.06)] space-y-2.5">
              <div className="flex items-start gap-3">
                <span className="text-[9px] font-['DM_Mono'] text-[#706a5f] w-16 shrink-0 pt-1.5 uppercase tracking-wider">Orient.</span>
                <div className="flex gap-1.5 flex-wrap">
                  {["All", "Landscape", "Portrait", "Square"].map(o => (
                    <button key={o} className="px-2.5 py-1 text-[9px] font-['DM_Mono'] border border-[rgba(255,255,255,0.07)] text-[#706a5f] hover:border-[rgba(255,255,255,0.14)] transition-colors">
                      {o}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-[9px] font-['DM_Mono'] text-[#706a5f] w-16 shrink-0 pt-1.5 uppercase tracking-wider">Theme</span>
                <div className="flex gap-1.5 flex-wrap">
                  {["All", "Renaissance", "Woodblock", "Minimalist", "Bauhaus"].map(t => (
                    <button key={t} className="px-2.5 py-1 text-[9px] font-['DM_Mono'] border border-[rgba(255,255,255,0.07)] text-[#706a5f] hover:border-[rgba(255,255,255,0.14)] transition-colors">
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {contentTab === "artwork" && (
        <div className="mt-4">
          {!search && (
            <div className="flex items-center justify-between px-5 mb-3">
              <span className="text-[10px] font-['DM_Mono'] text-[#4a4542] tracking-wide">Catalog · CCO</span>
              <button className="flex items-center gap-1 text-[10px] font-['DM_Mono'] text-[#706a5f] hover:text-[#9a9488] transition-colors">
                <Shuffle size={11} />
                Shuffle
              </button>
            </div>
          )}

          {/* Hero — outer is a div, not a button, so inner buttons are fine */}
          {!search && (
            <div className="px-5 mb-4">
              <div className="relative overflow-hidden bg-[#141412]" style={{ aspectRatio: "16/9" }}>
                <img src={featured.img} alt={featured.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                <div className="absolute top-3 left-3">
                  <span className="px-2 py-1 bg-[rgba(11,11,9,0.75)] border border-[rgba(196,162,101,0.35)] text-[#c4a265] text-[9px] tracking-[0.22em] uppercase font-['DM_Mono'] backdrop-blur-sm">
                    Today&apos;s Masterwork
                  </span>
                </div>
                <button
                  onClick={() => toggleFav(featured.id)}
                  className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center bg-black/50 border border-[rgba(255,255,255,0.12)]"
                >
                  <Heart size={11} className={favorites.has(featured.id) ? "text-[#c4a265] fill-[#c4a265]" : "text-[#ede9e0]"} />
                </button>
                <div className="absolute bottom-0 left-0 right-0 p-4 flex items-end justify-between">
                  <div className="flex-1 min-w-0 pr-3">
                    <p className="text-[9px] tracking-[0.18em] uppercase font-['DM_Mono'] text-[rgba(237,233,224,0.45)] mb-1.5">
                      {featured.theme} · {featured.institution}
                    </p>
                    <h2 className="text-[17px] font-['Gloock'] text-[#ede9e0] leading-snug">{featured.title}</h2>
                    <p className="text-[11px] font-['Instrument_Sans'] text-[rgba(237,233,224,0.55)] mt-0.5">{featured.artist} · {featured.year}</p>
                  </div>
                  <button className="shrink-0 px-3 py-1.5 border border-[rgba(196,162,101,0.45)] text-[#c4a265] text-[9px] tracking-[0.2em] uppercase font-['DM_Mono'] bg-[rgba(11,11,9,0.65)] backdrop-blur-sm hover:bg-[rgba(196,162,101,0.1)] transition-colors">
                    SEND
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Grid — outer is div (not button) to avoid nesting buttons inside */}
          <div className="grid grid-cols-2 gap-2.5 px-5">
            {grid.map(art => (
              <div key={art.id} className="cursor-pointer group">
                <div className="relative overflow-hidden bg-[#141412] mb-2" style={{ aspectRatio: "3/4" }}>
                  <img src={art.img} alt={art.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                  <div className="absolute top-2 left-2">
                    <span className="px-1.5 py-0.5 bg-black/60 text-[rgba(237,233,224,0.55)] text-[8px] tracking-wider font-['DM_Mono'] backdrop-blur-sm">
                      {art.theme.split(" ")[0].toUpperCase()}
                    </span>
                  </div>
                  {/* Heart — standalone button, no nesting */}
                  <button
                    onClick={() => toggleFav(art.id)}
                    className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center bg-black/50 border border-[rgba(255,255,255,0.1)]"
                  >
                    <Heart size={9} className={favorites.has(art.id) ? "text-[#c4a265] fill-[#c4a265]" : "text-[rgba(237,233,224,0.7)]"} />
                  </button>
                  <div className="absolute bottom-2 right-2">
                    <SendBadge />
                  </div>
                </div>
                <p className="text-[11px] font-['Gloock'] text-[#ede9e0] leading-snug">{art.title}</p>
                <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] mt-0.5">{art.artist}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {contentTab === "collections" && (
        <div className="grid grid-cols-2 gap-2.5 px-5 mt-4">
          {EXHIBITIONS.map(ex => (
            <div key={ex.id} className="cursor-pointer group">
              <div className="relative overflow-hidden bg-[#141412] mb-2" style={{ aspectRatio: "3/4" }}>
                <img src={ex.img} alt={ex.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3">
                  <p className="text-[9px] font-['DM_Mono'] text-[rgba(237,233,224,0.45)]">{ex.count} works</p>
                  <p className="text-[13px] font-['Gloock'] text-[#ede9e0] leading-snug mt-0.5">{ex.name}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Library ─────────────────────────────────────────────────────────────────

function LibraryScreen() {
  const [historyTab, setHistoryTab] = useState<"history" | "favourites">("history");
  const [contentType, setContentType] = useState<"uploads" | "catalog">("uploads");

  return (
    <div className="h-full relative">
      <div className="h-full overflow-y-auto scrollbar-none pb-28">
        <div className="px-5 pt-5 pb-3">
          <Label>Library</Label>
          <h1 className="text-[24px] font-['Gloock'] text-[#ede9e0] leading-tight mt-1">Your collection.</h1>
          <p className="text-[12px] font-['Instrument_Sans'] text-[#706a5f] mt-1.5 leading-relaxed">
            Browse history, keep favourites, and<br />upload from the + button.
          </p>
        </div>

        <div className="flex gap-0 px-5 mb-4 border-b border-[rgba(255,255,255,0.06)]">
          {(["history", "favourites"] as const).map(t => (
            <button
              key={t}
              onClick={() => setHistoryTab(t)}
              className={`pb-2.5 mr-5 text-[10px] tracking-[0.15em] uppercase font-['DM_Mono'] border-b-[1.5px] transition-colors ${
                historyTab === t ? "border-[#c4a265] text-[#c4a265]" : "border-transparent text-[#706a5f] hover:text-[#9a9488]"
              }`}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {historyTab === "history" && (
          <>
            <div className="flex mx-5 mb-4 border border-[rgba(255,255,255,0.08)] overflow-hidden">
              {(["uploads", "catalog"] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setContentType(t)}
                  className={`flex-1 py-2 text-[10px] tracking-[0.12em] uppercase font-['DM_Mono'] transition-colors ${
                    contentType === t ? "bg-[#ede9e0] text-[#0b0b09]" : "text-[#706a5f] hover:text-[#9a9488]"
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            {contentType === "uploads" && (
              <div className="grid grid-cols-2 gap-2.5 px-5">
                {GENERATIONS.map(gen => (
                  <div key={gen.id} className="group cursor-pointer">
                    <div className="relative overflow-hidden bg-[#141412] mb-2" style={{ aspectRatio: "1" }}>
                      <img src={gen.img} alt={gen.prompt} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute top-2 right-2">
                        <SendBadge />
                      </div>
                    </div>
                    <p className="text-[11px] font-['Instrument_Sans'] text-[#ede9e0] leading-snug line-clamp-2">{gen.prompt}</p>
                    <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] mt-0.5">Canvas · {gen.date}</p>
                  </div>
                ))}
              </div>
            )}

            {contentType === "catalog" && (
              <div className="grid grid-cols-3 gap-0.5 px-5">
                {ARTWORKS.map(art => (
                  <div key={art.id} className="relative bg-[#141412] group cursor-pointer" style={{ aspectRatio: "1" }}>
                    <img src={art.img} alt={art.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                      <span className="text-[8px] font-['DM_Mono'] text-[#c4a265] border border-[rgba(196,162,101,0.45)] px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        SEND
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {historyTab === "favourites" && (
          <div className="grid grid-cols-2 gap-2.5 px-5">
            {ARTWORKS.slice(0, 4).map(art => (
              <div key={art.id} className="group cursor-pointer">
                <div className="relative overflow-hidden bg-[#141412] mb-2" style={{ aspectRatio: "3/4" }}>
                  <img src={art.img} alt={art.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <div className="absolute top-2 right-2">
                    <Heart size={10} className="text-[#c4a265] fill-[#c4a265]" />
                  </div>
                </div>
                <p className="text-[11px] font-['Gloock'] text-[#ede9e0] leading-snug">{art.title}</p>
                <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] mt-0.5">{art.artist}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="absolute bottom-20 right-5 z-10">
        <button className="w-12 h-12 bg-[#c4a265] flex items-center justify-center shadow-[0_4px_20px_rgba(196,162,101,0.3)] hover:bg-[#d4b47a] transition-colors">
          <Plus size={20} className="text-[#0b0b09]" />
        </button>
      </div>
    </div>
  );
}

// ─── Create ──────────────────────────────────────────────────────────────────

type OutputType = "Image" | "Video";
type Orientation = "Landscape" | "Portrait" | "Square";
type ArtStyle = "Cinematic" | "Fine Art" | "Illustration";

function CreateScreen() {
  const [prompt, setPrompt] = useState("");
  const [outputType, setOutputType] = useState<OutputType>("Image");
  const [orientation, setOrientation] = useState<Orientation>("Landscape");
  const [artStyle, setArtStyle] = useState<ArtStyle>("Cinematic");
  const [phase, setPhase] = useState<"idle" | "generating" | "done">("idle");
  const credits = 240;
  const cost = outputType === "Video" ? 4 : 2;

  const generate = () => {
    if (!prompt || phase === "generating") return;
    setPhase("generating");
    setTimeout(() => setPhase("done"), 2400);
  };

  const aspectRatio = orientation === "Landscape" ? "16/9" : orientation === "Portrait" ? "9/16" : "1/1";

  return (
    <div className="h-full flex flex-col pb-14">
      <div className="flex-1 overflow-y-auto scrollbar-none">
        <div className="px-5 pt-5 pb-3">
          <Label>Create</Label>
          <h1 className="text-[24px] font-['Gloock'] text-[#ede9e0] leading-tight mt-1">Make something new.</h1>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-[11px] font-['DM_Mono'] text-[#706a5f]">Credit balance: {credits}</span>
            <button className="text-[11px] font-['DM_Mono'] text-[#c4a265] hover:text-[#d4b47a] transition-colors">Buy more</button>
            <span className="text-[#2a2a27]">·</span>
            <button className="text-[9px] font-['DM_Mono'] text-[#706a5f] hover:text-[#9a9488] transition-colors uppercase tracking-[0.12em]">See history</button>
          </div>
        </div>

        <div className="px-5 mb-4">
          <div className="inline-flex items-center px-3 py-1.5 border border-[rgba(255,255,255,0.07)] bg-[#111110]">
            {[outputType, orientation, artStyle].map((val, i) => (
              <span key={i} className="text-[10px] font-['DM_Mono'] text-[#706a5f] tracking-wider uppercase">
                {i > 0 && <span className="px-1.5 text-[#2a2a27]">·</span>}
                {val}
              </span>
            ))}
          </div>
        </div>

        <div className="px-5 mb-2">
          <div
            className="relative w-full bg-[#0e0e0c] border border-[rgba(255,255,255,0.05)] overflow-hidden flex items-center justify-center"
            style={{ aspectRatio, maxHeight: "260px" }}
          >
            {phase === "idle" && (
              <div className="text-center">
                <Sparkles size={18} className="text-[#2a2a27] mx-auto mb-2" />
                <p className="text-[10px] font-['DM_Mono'] text-[#2a2a27] tracking-widest">canvas preview</p>
              </div>
            )}
            {phase === "generating" && (
              <div className="text-center">
                <div className="flex gap-1.5 justify-center mb-2.5">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      animate={{ opacity: [0.2, 1, 0.2], scaleY: [0.6, 1.3, 0.6] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
                      className="w-px h-5 bg-[#c4a265]"
                    />
                  ))}
                </div>
                <p className="text-[9px] font-['DM_Mono'] text-[#706a5f] tracking-[0.2em]">synthesizing</p>
              </div>
            )}
            {phase === "done" && (
              <img
                src="https://images.unsplash.com/photo-1781695620242-1f0e6dbc9de6?w=800&h=500&fit=crop&auto=format"
                alt="Generated artwork"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div className="absolute bottom-2 right-2.5">
              <span className="text-[9px] font-['DM_Mono'] text-[rgba(255,255,255,0.2)] tracking-widest">{orientation.toUpperCase()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky bottom dock */}
      <div className="shrink-0 border-t border-[rgba(255,255,255,0.07)] bg-[#0b0b09] px-4 pt-3 pb-3">
        <div className="flex items-end gap-2 px-3 py-2.5 border border-[rgba(255,255,255,0.08)] bg-[#111110] mb-2.5 focus-within:border-[rgba(255,255,255,0.14)] transition-colors">
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Describe what you want..."
            className="flex-1 bg-transparent text-[13px] text-[#ede9e0] placeholder-[#3a3532] resize-none outline-none font-['Instrument_Sans'] leading-relaxed min-h-[40px] max-h-[72px]"
            rows={2}
          />
          <button
            onClick={generate}
            disabled={!prompt || phase === "generating"}
            className={`shrink-0 w-8 h-8 flex items-center justify-center transition-colors ${
              prompt && phase !== "generating" ? "bg-[#c4a265] text-[#0b0b09] hover:bg-[#d4b47a]" : "bg-[#1a1a17] text-[#3a3532]"
            }`}
          >
            <ArrowUp size={14} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-2.5 py-1.5 border border-[rgba(255,255,255,0.07)] text-[10px] font-['DM_Mono'] text-[#706a5f] hover:border-[rgba(255,255,255,0.14)] transition-colors">
            <Camera size={11} />
            Photo
          </button>
          {(["Image", "Video"] as const).map(t => (
            <button
              key={t}
              onClick={() => setOutputType(t)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-['DM_Mono'] border transition-colors ${
                outputType === t
                  ? "border-[#c4a265] text-[#c4a265] bg-[rgba(196,162,101,0.07)]"
                  : "border-[rgba(255,255,255,0.07)] text-[#706a5f] hover:border-[rgba(255,255,255,0.14)]"
              }`}
            >
              {t === "Image" ? <Sparkles size={11} /> : <Video size={11} />}
              {t}
            </button>
          ))}
          <button className="ml-auto w-8 h-8 flex items-center justify-center border border-[rgba(255,255,255,0.07)] text-[#706a5f] hover:border-[rgba(255,255,255,0.14)] transition-colors">
            <Mic size={13} />
          </button>
        </div>

        <div className="flex gap-1.5 mt-2 items-center flex-wrap">
          {(["Landscape", "Portrait", "Square"] as const).map(o => (
            <button
              key={o}
              onClick={() => setOrientation(o)}
              className={`px-2 py-0.5 text-[9px] font-['DM_Mono'] border transition-colors ${
                orientation === o ? "border-[rgba(196,162,101,0.4)] text-[#c4a265]" : "border-[rgba(255,255,255,0.06)] text-[#4a4542]"
              }`}
            >
              {o}
            </button>
          ))}
          <span className="text-[#2a2a27] text-[9px]">·</span>
          {(["Cinematic", "Fine Art", "Illustration"] as const).map(s => (
            <button
              key={s}
              onClick={() => setArtStyle(s)}
              className={`px-2 py-0.5 text-[9px] font-['DM_Mono'] border transition-colors ${
                artStyle === s ? "border-[rgba(196,162,101,0.4)] text-[#c4a265]" : "border-[rgba(255,255,255,0.06)] text-[#4a4542]"
              }`}
            >
              {s}
            </button>
          ))}
          <span className="ml-auto text-[9px] font-['DM_Mono'] text-[#4a4542] whitespace-nowrap">
            {outputType.toUpperCase()} · {cost} CREDITS
          </span>
        </div>

        {phase === "done" && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2.5"
          >
            <button className="w-full py-2.5 border border-[#c4a265] text-[#c4a265] text-[10px] font-['DM_Mono'] tracking-[0.15em] uppercase flex items-center justify-center gap-2 hover:bg-[rgba(196,162,101,0.08)] transition-colors">
              <Cast size={11} />
              Send to Canvas
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}

// ─── Devices ─────────────────────────────────────────────────────────────────

function DevicesScreen() {
  const [expanded, setExpanded] = useState<string | null>("c1");

  return (
    <div className="h-full overflow-y-auto scrollbar-none pb-24">
      <div className="px-5 pt-5 pb-4">
        <Label>Devices</Label>
        <h1 className="text-[24px] font-['Gloock'] text-[#ede9e0] leading-tight mt-1">Your canvases.</h1>
        <p className="text-[12px] font-['Instrument_Sans'] text-[#706a5f] mt-1.5 leading-relaxed">
          Add frames, set a room location, and<br />manage what hangs on the wall.
        </p>
      </div>

      <div className="px-5 mb-5">
        <button className="w-full py-3.5 border border-[#c4a265] text-[#c4a265] text-[11px] font-['DM_Mono'] tracking-[0.14em] uppercase flex items-center justify-center gap-2 hover:bg-[rgba(196,162,101,0.08)] transition-colors">
          <Plus size={13} />
          Add a frame
        </button>
      </div>

      <div className="px-5 space-y-3">
        {CANVASES.map(canvas => (
          <div key={canvas.id} className="border border-[rgba(255,255,255,0.06)] bg-[#111110] overflow-hidden">
            {/* Header row — standalone button, nothing nested inside */}
            <button
              onClick={() => setExpanded(expanded === canvas.id ? null : canvas.id)}
              className="w-full p-4 text-left"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 border border-[rgba(255,255,255,0.08)] flex items-center justify-center shrink-0">
                  <Monitor size={14} className={canvas.online ? "text-[#c4a265]" : "text-[#3a3532]"} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-['Gloock'] text-[#ede9e0]">{canvas.name}</h3>
                    <ChevronRight size={13} className={`text-[#3a3532] transition-transform duration-200 ${expanded === canvas.id ? "rotate-90" : ""}`} />
                  </div>
                  <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] mt-0.5">{canvas.lastSeen}</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 border border-[rgba(255,255,255,0.07)] px-2 py-1">
                  <span className="text-[10px] font-['DM_Mono'] text-[#706a5f]">{canvas.room}</span>
                  <ChevronDown size={9} className="text-[#4a4542]" />
                </div>
                <StatusPill status={canvas.status} />
              </div>
            </button>

            {/* Expanded panel — sibling to the header button, not inside it */}
            <AnimatePresence initial={false}>
              {expanded === canvas.id && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 border-t border-[rgba(255,255,255,0.04)] pt-3.5 space-y-3">
                    {canvas.artImg && (
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-7 overflow-hidden bg-[#1a1a18] shrink-0 border border-[rgba(255,255,255,0.05)]">
                          <img src={canvas.artImg} alt="" className="w-full h-full object-cover opacity-70" />
                        </div>
                        <p className="text-[11px] font-['Instrument_Sans'] text-[#706a5f] truncate flex-1">{canvas.currentArt}</p>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><Moon size={11} className="text-[#706a5f]" /><Label>Sleep</Label></div>
                      <span className="text-[12px] font-['DM_Mono'] text-[#ede9e0]">{canvas.schedule.sleep}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><Sun size={11} className="text-[#706a5f]" /><Label>Wake</Label></div>
                      <span className="text-[12px] font-['DM_Mono'] text-[#ede9e0]">{canvas.schedule.wake}</span>
                    </div>
                    <div className="flex gap-2 pt-0.5">
                      <button className="flex-1 py-2 text-[10px] font-['DM_Mono'] tracking-wider border border-[rgba(255,255,255,0.07)] text-[#706a5f] flex items-center justify-center gap-1.5 hover:border-[rgba(255,255,255,0.13)] transition-colors">
                        <Cast size={10} />Cast
                      </button>
                      <button className="flex-1 py-2 text-[10px] font-['DM_Mono'] tracking-wider border border-[rgba(255,255,255,0.07)] text-[#706a5f] flex items-center justify-center gap-1.5 hover:border-[rgba(255,255,255,0.13)] transition-colors">
                        <Settings size={10} />Settings
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Profile ─────────────────────────────────────────────────────────────────

type AppearanceMode = "System" | "Light" | "Dark";

function ProfileScreen() {
  const [appearance, setAppearance] = useState<AppearanceMode>("Dark");

  return (
    <div className="h-full overflow-y-auto scrollbar-none pb-24">
      <div className="px-5 pt-5 pb-4">
        <Label>Profile</Label>
        <h1 className="text-[22px] font-['Gloock'] text-[#ede9e0] mt-1">Yuvraj</h1>
        <p className="text-[11px] font-['DM_Mono'] text-[#706a5f] mt-0.5">yuvi1jan@gmail.com</p>
        <p className="text-[11px] font-['DM_Mono'] text-[#706a5f]">Credits · 169</p>
      </div>

      <div className="px-5 mb-5">
        <div className="relative overflow-hidden border border-[rgba(196,162,101,0.2)] bg-[#0f0f0d] p-4">
          <div className="absolute inset-0 bg-gradient-to-br from-[rgba(196,162,101,0.04)] to-transparent pointer-events-none" />
          <div className="relative flex items-start justify-between">
            <div>
              <Label>neoCanvas Pro</Label>
              <h3 className="text-[15px] font-['Gloock'] text-[#ede9e0] mt-1">Get Pro</h3>
              <p className="text-[11px] font-['Instrument_Sans'] text-[#706a5f] mt-1 leading-relaxed">
                Unlimited sends, extra AI credits,<br />and early features.
              </p>
            </div>
            <button className="shrink-0 mt-0.5 w-8 h-8 bg-[#c4a265] flex items-center justify-center hover:bg-[#d4b47a] transition-colors">
              <Zap size={13} className="text-[#0b0b09]" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-5 mb-5">
        <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] uppercase tracking-[0.15em] mb-2.5">Appearance</p>
        <div className="flex border border-[rgba(255,255,255,0.08)] overflow-hidden">
          {(["System", "Light", "Dark"] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setAppearance(mode)}
              className={`flex-1 py-2.5 text-[11px] font-['DM_Mono'] tracking-wide transition-colors ${
                appearance === mode ? "bg-[#ede9e0] text-[#0b0b09]" : "text-[#706a5f] hover:text-[#9a9488]"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
        <p className="text-[10px] font-['DM_Mono'] text-[#4a4542] mt-2 leading-relaxed">
          System follows your phone&apos;s light or dark mode.
        </p>
      </div>

      <div className="px-5 mb-4">
        <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] uppercase tracking-[0.15em] mb-2">Account</p>
        <div className="border border-[rgba(255,255,255,0.06)] divide-y divide-[rgba(255,255,255,0.04)]">
          {[
            { label: "Account", value: "yuvi1jan@gmail.com" },
            { label: "Buy credits" },
            { label: "Redeem code" },
          ].map(row => (
            <button key={row.label} className="w-full flex items-center justify-between px-3.5 py-3 text-left hover:bg-[rgba(255,255,255,0.02)] transition-colors">
              <span className="text-[13px] font-['Instrument_Sans'] text-[#ede9e0]">{row.label}</span>
              <span className="flex items-center gap-1.5 text-[11px] font-['DM_Mono'] text-[#706a5f]">
                {row.value && <span>{row.value}</span>}
                <ChevronRight size={12} className="text-[#3a3532]" />
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 mb-4">
        <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] uppercase tracking-[0.15em] mb-2">Preferences</p>
        <div className="border border-[rgba(255,255,255,0.06)] divide-y divide-[rgba(255,255,255,0.04)]">
          <button className="w-full flex items-center justify-between px-3.5 py-3 text-left hover:bg-[rgba(255,255,255,0.02)] transition-colors">
            <div className="flex items-center gap-2.5">
              <Globe size={13} className="text-[#706a5f]" />
              <span className="text-[13px] font-['Instrument_Sans'] text-[#ede9e0]">Language</span>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] font-['DM_Mono'] text-[#706a5f]">
              English <ChevronRight size={12} className="text-[#3a3532]" />
            </span>
          </button>
          <button className="w-full flex items-center justify-between px-3.5 py-3 text-left hover:bg-[rgba(255,255,255,0.02)] transition-colors">
            <div className="flex items-center gap-2.5">
              <Wifi size={13} className="text-[#706a5f]" />
              <span className="text-[13px] font-['Instrument_Sans'] text-[#ede9e0]">Wi-Fi / network</span>
            </div>
            <ChevronRight size={12} className="text-[#3a3532]" />
          </button>
        </div>
      </div>

      <div className="px-5 mb-5">
        <p className="text-[10px] font-['DM_Mono'] text-[#706a5f] uppercase tracking-[0.15em] mb-2">Help</p>
        <div className="border border-[rgba(255,255,255,0.06)]">
          <button className="w-full flex items-center justify-between px-3.5 py-3 text-left hover:bg-[rgba(255,255,255,0.02)] transition-colors">
            <div className="flex items-center gap-2.5">
              <HelpCircle size={13} className="text-[#706a5f]" />
              <span className="text-[13px] font-['Instrument_Sans'] text-[#ede9e0]">Support</span>
            </div>
            <ChevronRight size={12} className="text-[#3a3532]" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Navigation ──────────────────────────────────────────────────────────────

const NAV: Array<{ id: Tab; label: string; Icon: React.ElementType }> = [
  { id: "discover", label: "Discover", Icon: Compass },
  { id: "library", label: "Library", Icon: BookOpen },
  { id: "create", label: "Create", Icon: Wand2 },
  { id: "devices", label: "Devices", Icon: Monitor },
  { id: "profile", label: "Profile", Icon: User },
];

function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <div className="absolute bottom-0 left-0 right-0 border-t border-[rgba(255,255,255,0.05)] bg-[rgba(11,11,9,0.97)] backdrop-blur-xl">
      <div className="flex items-center justify-around px-1 py-2">
        {NAV.map(({ id, label, Icon }) => {
          const on = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className="flex flex-col items-center gap-1 px-2 py-1.5 flex-1 min-w-0"
            >
              <Icon
                size={18}
                strokeWidth={on ? 1.75 : 1.5}
                className={`transition-colors duration-200 ${on ? "text-[#c4a265]" : "text-[#3a3532]"}`}
              />
              <span className={`text-[9px] font-['DM_Mono'] tracking-wider transition-colors duration-200 ${on ? "text-[#c4a265]" : "text-[#3a3532]"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [tab, setTab] = useState<Tab>("discover");

  const screen = {
    discover: <DiscoverScreen />,
    library: <LibraryScreen />,
    create: <CreateScreen />,
    devices: <DevicesScreen />,
    profile: <ProfileScreen />,
  }[tab];

  return (
    <div className="w-full h-full bg-background overflow-hidden relative">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16, ease: [0.25, 0.1, 0.25, 1] }}
          className="absolute inset-0"
        >
          {screen}
        </motion.div>
      </AnimatePresence>
      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
