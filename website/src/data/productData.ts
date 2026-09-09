export interface FrameFinish {
  id: string;
  name: string;
  material: string;
  colorHex: string;
  borderStyle: string;
  innerBezel: string;
  description: string;
  imagePreview: string;
}

export interface Artwork {
  id: string;
  title: string;
  artist: string;
  year: string;
  institution: string;
  category: 'classical' | 'japanese' | 'contemporary' | 'memory';
  imageUrl: string;
  livingVideoUrl?: string;
  motionDescription: string;
  aspect: 'landscape' | 'portrait';
}

export interface ProductModel {
  id: string;
  name: string;
  tagline: string;
  screenSize: string;
  resolution: string;
  aspectRatio: string;
  price: number;
  originalPrice: number;
  popular?: boolean;
  specs: string[];
}

export const FRAME_FINISHES: FrameFinish[] = [
  {
    id: 'oak',
    name: 'Nordic Light Oak',
    material: 'FSC-Certified Solid European Oak',
    colorHex: '#D7BA89',
    borderStyle: 'border-[#C8AB79] bg-[#E8D9C0]',
    innerBezel: 'ring-8 ring-[#E2D2B8] border-2 border-[#B99E6E]',
    description: 'Warm, airy organic timber with soft natural grain. Blends seamlessly into modern Scandinavian and Japandi interiors.',
    imagePreview: 'https://images.unsplash.com/photo-1544457070-4cd773b4d71e?w=800&auto=format&fit=crop&q=80'
  },
  {
    id: 'walnut',
    name: 'Smoked American Walnut',
    material: 'Hand-Oiled Solid Black Walnut',
    colorHex: '#5A3D28',
    borderStyle: 'border-[#48301E] bg-[#3B2516]',
    innerBezel: 'ring-8 ring-[#4F3320] border-2 border-[#2E1A0F]',
    description: 'Deep, rich espresso timber with timeless architectural warmth. Elevates gallery walls, studies, and mid-century living spaces.',
    imagePreview: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'
  },
  {
    id: 'white',
    name: 'Studio Matte Porcelain',
    material: 'Micro-Etched Powder-Coated Aluminum',
    colorHex: '#F3F2EE',
    borderStyle: 'border-[#E3E0D8] bg-[#FAF9F5]',
    innerBezel: 'ring-8 ring-[#EAE8E0] border-2 border-[#D8D4C8]',
    description: 'Pure, museum-grade architectural matte white with zero specular glare. Clean, crisp, and ethereal.',
    imagePreview: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80'
  },
  {
    id: 'obsidian',
    name: 'Midnight Obsidian Ash',
    material: 'Brushed Anodized Aluminum & Charred Ash',
    colorHex: '#222220',
    borderStyle: 'border-[#181816] bg-[#1C1C1A]',
    innerBezel: 'ring-8 ring-[#2A2926] border-2 border-[#121210]',
    description: 'Stealth minimalist satin charcoal finish. Gives vibrant classical and modern photography maximum contrast and punch.',
    imagePreview: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=800&auto=format&fit=crop&q=80'
  }
];

export const ARTWORKS: Artwork[] = [
  {
    id: 'great-wave',
    title: 'The Great Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    year: '1831',
    institution: 'The Metropolitan Museum of Art, New York',
    category: 'japanese',
    imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=1200&auto=format&fit=crop&q=85',
    motionDescription: 'AI Fluid Motion: Cresting foam pulses, ocean swells roll continuously, and mist catches ambient room lighting.',
    aspect: 'landscape'
  },
  {
    id: 'renaissance-muse',
    title: 'Portrait of a Young Florentine Muse',
    artist: 'Sandro Botticelli Circle',
    year: 'c. 1485',
    institution: 'Galleria degli Uffizi, Florence',
    category: 'classical',
    imageUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=900&auto=format&fit=crop&q=85',
    motionDescription: 'Enchanted Oil Portrait: Subtle gentle gaze, breathing impasto brushstrokes, and golden hair drifting in silent wind.',
    aspect: 'portrait'
  },
  {
    id: 'kyoto-bamboo',
    title: 'Kinryūzan Winter Sanctuary',
    artist: 'Utagawa Hiroshige',
    year: '1857',
    institution: 'Cleveland Museum of Art',
    category: 'japanese',
    imageUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1200&auto=format&fit=crop&q=85',
    motionDescription: 'Atmospheric Cinema-graph: Gentle falling snow particles with swaying red lanterns and quiet winter stillness.',
    aspect: 'landscape'
  },
  {
    id: 'golden-memories',
    title: 'Summer Solitude on the Amalfi Coast',
    artist: 'Personal Memory • Living Cinema-graph',
    year: '2025',
    institution: 'Private Family Collection',
    category: 'memory',
    imageUrl: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=1200&auto=format&fit=crop&q=85',
    motionDescription: 'Memory Re-imagined: Sun shimmer ripples on turquoise water while linen curtains float gently.',
    aspect: 'landscape'
  },
  {
    id: 'modern-abstract',
    title: 'Ethereal Geometry & Light No. 4',
    artist: 'Faraz Ahanin',
    year: '2024',
    institution: 'Modernist Fine Art Gallery',
    category: 'contemporary',
    imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&auto=format&fit=crop&q=85',
    motionDescription: 'Generative Ambient: Dynamic shadows move with the real-world trajectory of the sun across your living space.',
    aspect: 'portrait'
  }
];

export const PRODUCT_MODELS: ProductModel[] = [
  {
    id: 'studio-10',
    name: 'neoCanvas 10.1″ Studio',
    tagline: 'Personal intimate living art for bedside tables, desks, and kitchen counters.',
    screenSize: '10.1″ Ultra-Matte IPS',
    resolution: '1920 × 1200 (FHD+ 16:10)',
    aspectRatio: '16:10 Landscape / Portrait',
    price: 199,
    originalPrice: 249,
    specs: [
      '10.1″ Anti-Glare Nanoscale Matte Panel',
      'TrueAmbient™ Color & Brightness Tuning',
      'Free local Wi‑Fi companion sync (same network)',
      'Solid Hardwood Bezel (Interchangeable)',
      'Included Desktop Kickstand & Wall Hanger',
      '15 Free AI credits with frame purchase story'
    ]
  },
  {
    id: 'gallery-15',
    name: 'neoCanvas 15.6″ Gallery',
    tagline: 'The flagship centerpiece for living rooms, dining spaces, and architectural gallery walls.',
    screenSize: '15.6″ 2.5K Retina Matte IPS',
    resolution: '2560 × 1440 (2.5K TrueColor)',
    aspectRatio: '16:9 Cinema / Portrait',
    price: 349,
    originalPrice: 399,
    popular: true,
    specs: [
      '15.6″ 2.5K Nanoscale Anti-Reflective Glass',
      'Dual TrueAmbient™ 360° Environmental Sensors',
      'Precision Flush Magnetic Wall Mount System',
      'Local PIN pairing — no subscription for home sync',
      'Integrated Ambient Stereo Sound Chamber',
      '15 Free AI credits with frame purchase story'
    ]
  },
  {
    id: 'masterpiece-21',
    name: 'neoCanvas 21.5″ Masterpiece Pro',
    tagline: 'Museum-scale exhibition display with motorized gyro rotation and 4K optical clarity.',
    screenSize: '21.5″ 4K Ultra-Matte Glass',
    resolution: '3840 × 2160 (4K UHD DCI-P3 99%)',
    aspectRatio: '16:9 Landscape / Portrait',
    price: 599,
    originalPrice: 699,
    specs: [
      '21.5″ 4K Cinema-Grade Matte Glass Display',
      'Motorized Gyro Auto-Rotation (Wall & Stand)',
      '2.4 GHz Wi‑Fi required (dual-band optional)',
      'Millimeter-Wave Radar Smart Sleep Detector',
      'Architectural Concealed In-Wall Cable Channel',
      '15 Free AI credits with frame purchase story'
    ]
  }
];

export const AI_PRESET_PROMPTS = [
  {
    id: 'enchanted-oil',
    title: 'Enchanted Oil Portrait',
    prompt: 'Transform into a living Renaissance oil masterpiece with breathing gaze and impasto brush strokes',
    badge: 'Most Popular',
    icon: 'Sparkles',
    duration: '5s / 10s',
    previewUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ocean-drift',
    title: 'Fluid Ocean Surge',
    prompt: 'Add natural rolling sea foam, drifting misty spray, and subtle tidal swell to this coastal seascape',
    badge: 'Atmospheric',
    icon: 'Waves',
    duration: '5s / 10s',
    previewUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'ghibli-wind',
    title: 'Studio Ghibli Meadow Wind',
    prompt: 'Animate soft painterly grassy plains with drifting dandelion seeds and warm summer sunlight dapples',
    badge: 'Anime & Art',
    icon: 'Wind',
    duration: '5s / 10s',
    previewUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=700&auto=format&fit=crop&q=80'
  },
  {
    id: 'nostalgic-cinema',
    title: '35mm Nostalgic Memory',
    prompt: 'Add warm golden-hour light rays, subtle organic 35mm film grain, and gentle cinematic slow motion',
    badge: 'Family & Photos',
    icon: 'Camera',
    duration: '5s / 10s',
    previewUrl: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=700&auto=format&fit=crop&q=80'
  }
];

export const ROOM_SCENES = [
  {
    id: 'living-room',
    name: 'Japandi Living Room',
    description: 'Clean oak shelves, linen sofa, and soft morning ambient light.',
    bgImage: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1600&auto=format&fit=crop&q=85',
    framePosition: 'center',
    suggestedFinish: 'oak'
  },
  {
    id: 'executive-study',
    name: 'Mid-Century Study',
    description: 'Rich dark walnut desk, brass reading lamp, and curated hardcover library.',
    bgImage: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=1600&auto=format&fit=crop&q=85',
    framePosition: 'center',
    suggestedFinish: 'walnut'
  },
  {
    id: 'minimalist-bedroom',
    name: 'Alabaster Bedroom',
    description: 'Serene travertine walls, warm linen bedding, and calming bedtime artwork schedule.',
    bgImage: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1600&auto=format&fit=crop&q=85',
    framePosition: 'center',
    suggestedFinish: 'white'
  },
  {
    id: 'gallery-wall',
    name: 'Architectural Gallery',
    description: 'Double-height concrete wall paired with modern physical art prints.',
    bgImage: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=1600&auto=format&fit=crop&q=85',
    framePosition: 'center',
    suggestedFinish: 'obsidian'
  }
];

export const COMPARISON_TABLE = [
  {
    feature: 'Display Surface & Glare',
    neoCanvas: 'Nanoscale anti-glare micro-etched matte glass (0% reflection, paper-like texture)',
    traditionalFrame: 'Glossy standard LCD with harsh reflections and washed-out angles',
    smartTv: 'Semi-matte glass but large bulky profile with high heat emission'
  },
  {
    feature: 'AI Living Art & Video Generator',
    neoCanvas: 'Built-in Flux + Kling 3.0 neural engine (converts photos & classical art to living motion)',
    traditionalFrame: 'None (Static JPEG slideshow only)',
    smartTv: 'Static images only; requires expensive monthly art subscription'
  },
  {
    feature: 'TrueAmbient™ Color Sensor',
    neoCanvas: 'Dynamic 2200K–6500K CCT sensor (blends with candle light or midday sun)',
    traditionalFrame: 'Fixed 6500K blue backlight (causes eye fatigue in evening)',
    smartTv: 'Basic brightness sensor only'
  },
  {
    feature: 'Mandatory Monthly Subscription',
    neoCanvas: '$0 / month for local Wi‑Fi sync + companion app; optional AI credit packs; remote relay later',
    traditionalFrame: 'Often requires $4–$8/mo for cloud storage',
    smartTv: '$5.99–$9.99/mo to keep curated art active'
  },
  {
    feature: 'Material & Bezel Craftsmanship',
    neoCanvas: 'Handcrafted solid European Oak, American Walnut & Anodized Aluminum',
    traditionalFrame: 'Molded plastic with printed faux-wood sticker',
    smartTv: 'Snap-on plastic magnetic bezels (sold separately for $150+)'
  },
  {
    feature: 'Energy & Sleep Automation',
    neoCanvas: 'Ultra-low 4W draw with radar presence detection and scheduled night sleep',
    traditionalFrame: '8W–12W constant drain',
    smartTv: '70W–120W power draw (too warm for 24/7 display)'
  }
];

export const TESTIMONIALS = [
  {
    id: '1',
    author: 'Elena Rostova',
    role: 'Interior Designer & Architect, Milan',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    quote: 'neoCanvas completely solves the digital frame problem. The anti-glare finish looks genuinely indistinguishable from archival cotton paper. My clients cannot believe it is a screen.',
    rating: 5,
    verified: true,
    modelPurchased: 'neoCanvas 15.6″ Gallery in Nordic Oak'
  },
  {
    id: '2',
    author: 'Marcus Vance',
    role: 'Fine Art Photographer & Collector, London',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    quote: 'The AI Living Cinema-graph engine blew me away. I uploaded a 35mm photo of my daughter on a sailboat in Greece, and neoCanvas gave it subtle breathing waves and wind. It feels like magic.',
    rating: 5,
    verified: true,
    modelPurchased: 'neoCanvas 21.5″ Masterpiece Pro in Smoked Walnut'
  },
  {
    id: '3',
    author: 'Dr. Sarah & James Kim',
    role: 'Family Gift & Living Room Curators, San Francisco',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    quote: 'We bought one for our home and one for my parents in Seoul. We can drop photos directly from the mobile app onto their living room wall in real-time. Zero subscription fees is unheard of today.',
    rating: 5,
    verified: true,
    modelPurchased: 'neoCanvas 10.1″ Studio Duo Pack'
  }
];

export const FAQS = [
  {
    question: 'Do I need a subscription?',
    answer:
      'No. Local photo and video sync on your home Wi‑Fi is free, and the companion app is free. Optional AI generations use one-time credit packs (50 / 150 / 500 credits). Remote casting from outside your home is a later paid feature and is not included at soft launch.'
  },
  {
    question: 'What Wi‑Fi does neoCanvas need?',
    answer:
      'The frame requires 2.4 GHz Wi‑Fi (dual-band routers are fine — join the 2.4 GHz SSID or a combined network that serves 2.4). Your phone and frame must be on the same network. Guest Wi‑Fi and client isolation often block pairing.'
  },
  {
    question: 'How do I pair the companion app?',
    answer:
      'Plug in the frame, connect it to Wi‑Fi, open the free neoCanvas app, select your frame when it appears, and enter the 4-digit PIN shown on the frame. No account is required for local sync. The PIN refreshes about every 10 minutes.'
  },
  {
    question: 'What’s in the box?',
    answer:
      'neoCanvas frame with software preinstalled, DC power adapter/cable, wall mount or desktop easel (depends on SKU), and a quick-start card with a QR to the companion app stores. See the product page for your exact SKU packing list.'
  },
  {
    question: 'Which sizes / SKUs are available?',
    answer:
      'Soft-launch guide: neoCanvas Core (10.1″), Home (13.3″), and Studio (15.6″). Live retail prices and finishes are listed on the Shop page. Build-your-own configurator is Phase 2.'
  },
  {
    question: 'Where do I download the app?',
    answer:
      'The companion is free on the App Store (iOS) and Google Play (Android). Use the badges on this site once listings are live, or scan the QR in the box. Until then, TestFlight / Play internal testing is used for closed beta.'
  },
  {
    question: 'How is neoCanvas different from a regular digital photo frame?',
    answer:
      'neoCanvas is designed for always-on wall presence with matte display modes (Paper / Ink / Grayscale / Classic), local Wi‑Fi companion sync without a mandatory subscription, curated public-domain art, and optional AI living video via credit packs.'
  },
  {
    question: 'How does the AI Living Art generator work?',
    answer:
      'In the companion app, use Create with credits. Generation runs in the cloud; your phone previews the result, then the frame downloads from a trusted CDN while it has internet. You still need the same Wi‑Fi to send the job to the frame.'
  },
  {
    question: 'How is neoCanvas powered?',
    answer:
      'Designed to stay plugged into a standard outlet via a slim DC cable. Typical draw is low single-digit watts with schedule-based sleep. Mount hardware is included per SKU.'
  },
  {
    question: 'What is your warranty and return policy?',
    answer:
      'Soft-launch target: 30-day in-home trial and a 2-year hardware warranty — confirm the live policy on your order confirmation and packing insert.'
  }
];
