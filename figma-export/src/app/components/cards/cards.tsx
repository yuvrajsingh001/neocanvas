import { motion } from "motion/react";
import type { Artwork, Quote, Publication } from "../data/content";
import { LazyImage } from "../LazyImage";
import { SPRING, SPRING_HERO } from "../motion/tokens";

/* Approx heights (px) used by the masonry to lay out before images load. */
export function estimateHeight(item: Artwork | Quote | Publication, colWidth: number) {
  if (item.kind === "artwork") {
    const ratio = item.height / item.width || 1.3;
    return colWidth * ratio;
  }
  if (item.kind === "publication") return 210;
  // quote: rough estimate from text length
  return 90 + Math.min(item.text.length, 160) * 0.55;
}

type CardProps = { onOpen: () => void };

export function ArtworkCard({ item, onOpen }: { item: Artwork } & CardProps) {
  const ratio = item.height / item.width || 1.3;
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      layout
      whileTap={{ scale: 0.97 }}
      transition={SPRING}
      className="block w-full"
    >
      {/* Persistent white slot: stays in the grid while the image is lifted
          into the detail view, so there's a clean white space for it to
          shrink back into on close. */}
      <div
        className="relative w-full rounded-[6px] bg-white"
        style={{ aspectRatio: `1 / ${ratio}` }}
      >
        {/* The image is the shared element. Its rounding + clip live on itself
            (no small clipping parent) so it never gets clipped as it
            grows/shrinks between the slot and the full-screen hero. */}
        <motion.div
          layoutId={`art-${item.id}`}
          transition={SPRING_HERO}
          className="absolute inset-0 rounded-[6px] overflow-hidden"
        >
          <LazyImage src={item.imageUrl} alt={item.title} className="w-full h-full" />
        </motion.div>
      </div>
    </motion.button>
  );
}

export function QuoteCard({ item, onOpen }: { item: Quote } & CardProps) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      layout
      whileTap={{ scale: 0.97 }}
      transition={SPRING}
      className="block w-full text-center"
    >
      <motion.div
        layoutId={`art-${item.id}`}
        transition={SPRING_HERO}
        className="bg-white rounded-[6px] flex flex-col gap-[15px] items-center p-[19px]"
      >
        <p
          className="font-['Platypi'] text-[13px] text-black tracking-[-0.39px]"
          style={{ lineHeight: 1.2 }}
        >
          {item.text}
        </p>
        <p className="font-['IBM_Plex_Mono'] text-[10px] text-[rgba(0,0,0,0.4)] tracking-[-0.22px]">
          {item.author}
        </p>
      </motion.div>
    </motion.button>
  );
}

export function PublicationCard({ item, onOpen }: { item: Publication } & CardProps) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      layout
      whileTap={{ scale: 0.97 }}
      transition={SPRING}
      className="block w-full"
    >
      <motion.div
        layoutId={`art-${item.id}`}
        transition={SPRING_HERO}
        className="rounded-[6px] border-[0.5px] border-dashed border-[rgba(0,0,0,0.2)] flex flex-col gap-[20px] items-center justify-center px-[20px] py-[24px]"
      >
        <div className="h-[110px] w-[85px] shrink-0">
          <LazyImage
            src={item.coverUrl}
            alt={item.title}
            className="w-full h-full"
          />
        </div>
        <div className="flex flex-col items-center text-center font-['IBM_Plex_Mono'] text-[12px] text-black tracking-[-0.22px]">
          <p style={{ lineHeight: "16.5px" }}>{item.title}</p>
          {item.pageCount != null && (
            <p className="opacity-50">{item.pageCount} pages</p>
          )}
        </div>
      </motion.div>
    </motion.button>
  );
}

export function ContentCard({
  item,
  onOpen,
}: {
  item: Artwork | Quote | Publication;
  onOpen: () => void;
}) {
  if (item.kind === "artwork") return <ArtworkCard item={item} onOpen={onOpen} />;
  if (item.kind === "quote") return <QuoteCard item={item} onOpen={onOpen} />;
  return <PublicationCard item={item} onOpen={onOpen} />;
}
