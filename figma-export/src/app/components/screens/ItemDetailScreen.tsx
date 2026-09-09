import { useState } from "react";
import { motion } from "motion/react";
import { Check, Plus, MoreHorizontal } from "lucide-react";
import { TopBar } from "../TopBar";
import { LazyImage } from "../LazyImage";
import { SPRING, SPRING_HERO, T, EASE, fadeUp } from "../motion/tokens";
import { useStore } from "../store";
import type { ContentItem } from "../data/content";

export function ItemDetailScreen({ itemId }: { itemId: string }) {
  const {
    getItem,
    collections,
    collectionsForItem,
    toggleItemInCollection,
    popOverlay,
    pushOverlay,
  } = useStore();
  const [showAll, setShowAll] = useState(false);

  const item = getItem(itemId);
  if (!item) return null;

  const members = collectionsForItem(itemId);
  const memberIds = new Set(members.map((c) => c.id));
  const suggestions = collections.filter((c) => !memberIds.has(c.id));
  const visibleSuggestions = showAll ? suggestions : suggestions.slice(0, 4);
  const hiddenCount = suggestions.length - visibleSuggestions.length;

  const bgImage =
    item.kind === "artwork"
      ? item.imageUrl
      : item.kind === "publication"
      ? item.coverUrl
      : "";
  const heroRatio =
    item.kind === "artwork" ? item.height / item.width || 1.2 : 1.2;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Dark, blurred version of the selected image fills the background.
          It fades IN on open (over the expanding hero) and OUT fast on close
          (while the hero shrinks back into its card) — no hard jump. */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: T.base }}
        exit={{ opacity: 0, transition: { duration: 0.08, ease: EASE } }}
        className="absolute inset-0"
      >
        <div className="absolute inset-0 bg-[#1c1c1c]" />
        {bgImage && (
          <>
            <LazyImage
              src={bgImage}
              alt=""
              className="w-full h-full"
              imgClassName="object-cover w-full h-full scale-125 blur-3xl"
            />
            {/* single darkening veil — keeps the image's color faintly present */}
            <div className="absolute inset-0 bg-black/65" />
          </>
        )}
      </motion.div>

      <div className="relative h-full flex flex-col">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: T.base }}
          exit={{ opacity: 0, transition: { duration: 0 } }}
        >
          <TopBar variant="dark" center="close" onClose={popOverlay} />
        </motion.div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-[20px] pb-[60px]">
          <div className="flex flex-col gap-[30px] items-center pt-[10px]">
            <Header item={item} />

            {/* hero */}
            <div className="w-full px-[10px]">
              <motion.div
                layoutId={`art-${item.id}`}
                transition={SPRING_HERO}
                className="w-full rounded-[20px] overflow-hidden shadow-[0px_4px_50px_rgba(0,0,0,0.4)] border border-white/20"
              >
                {item.kind === "quote" ? (
                  <div className="bg-white flex flex-col gap-[18px] items-center justify-center px-[24px] py-[60px] text-center min-h-[360px]">
                    <p className="font-['Platypi'] text-[22px] text-black tracking-[-0.6px]" style={{ lineHeight: 1.25 }}>
                      {item.text}
                    </p>
                    <p className="font-['IBM_Plex_Mono'] text-[12px] text-[rgba(0,0,0,0.5)]">
                      {item.author}
                    </p>
                  </div>
                ) : (
                  <div style={{ aspectRatio: `1 / ${heroRatio}` }} className="w-full">
                    <LazyImage
                      src={bgImage}
                      alt={"title" in item ? item.title : ""}
                      className="w-full h-full"
                    />
                  </div>
                )}
              </motion.div>
            </div>

            {/* added confirmation */}
            <motion.div
              key={members.length}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0 } }}
              transition={T.micro}
              className="flex gap-[4px] items-center"
            >
              <Check size={12} color="#FFE959" />
              <span className="font-['Host_Grotesk'] text-[12px] text-white">
                Added to ({members.length}) Collection{members.length === 1 ? "" : "s"}
              </span>
            </motion.div>

            {/* pills */}
            <motion.div
              variants={fadeUp}
              custom={2}
              initial="hidden"
              animate="show"
              exit="exit"
              className="flex flex-wrap gap-[8px] items-center justify-center w-full"
            >
              {members.map((c) => (
                <Pill
                  key={c.id}
                  layoutId={`pill-${item.id}-${c.id}`}
                  active
                  label={c.name}
                  onClick={() => toggleItemInCollection(item.id, c.id)}
                />
              ))}
              {visibleSuggestions.map((c) => (
                <Pill
                  key={c.id}
                  layoutId={`pill-${item.id}-${c.id}`}
                  active={false}
                  label={c.name}
                  onClick={() => toggleItemInCollection(item.id, c.id)}
                />
              ))}
              {hiddenCount > 0 && (
                <motion.button
                  layout
                  type="button"
                  onClick={() => setShowAll(true)}
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING}
                  className="flex items-center justify-center px-[18px] py-[14px] rounded-full border border-white/70 bg-white/10"
                  aria-label="Show more collections"
                >
                  <MoreHorizontal size={18} color="white" />
                </motion.button>
              )}
            </motion.div>

            {/* create new */}
            <motion.div
              variants={fadeUp}
              custom={3}
              initial="hidden"
              animate="show"
              exit="exit"
              className="w-full pt-[20px] border-t border-white/30 flex justify-center"
            >
              <motion.button
                type="button"
                onClick={() => pushOverlay({ type: "newCollection", attachItemId: item.id })}
                whileTap={{ scale: 0.96 }}
                transition={SPRING}
                className="flex gap-[10px] items-center px-[15px] py-[15px]"
              >
                <Plus size={22} color="white" strokeWidth={1.6} />
                <span className="font-['Platypi'] text-[20px] text-white tracking-[-0.6px]" style={{ lineHeight: 1.2 }}>
                  Create a new collection
                </span>
              </motion.button>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Header({ item }: { item: ContentItem }) {
  const type =
    item.kind === "artwork"
      ? item.typeTitle
      : item.kind === "quote"
      ? "Quote"
      : "Publication";
  const title =
    item.kind === "artwork"
      ? item.title
      : item.kind === "quote"
      ? item.text
      : item.title;
  const sub =
    item.kind === "artwork"
      ? item.artist
      : item.kind === "quote"
      ? item.author
      : item.pageCount != null
      ? `${item.pageCount} pages`
      : "";

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      exit="exit"
      className="flex flex-col gap-[18px] items-center text-center text-white w-full px-[10px]"
    >
      <p className="font-['IBM_Plex_Mono'] text-[12px] opacity-50">{type}</p>
      <p
        className="font-['Platypi'] text-[30px] tracking-[-0.9px]"
        style={{ lineHeight: 1.2 }}
      >
        {title}
      </p>
      <p className="font-['IBM_Plex_Mono'] text-[12px]">{sub}</p>
    </motion.div>
  );
}

function Pill({
  label,
  active,
  onClick,
  layoutId,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  layoutId: string;
}) {
  return (
    <motion.button
      layout
      layoutId={layoutId}
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      transition={SPRING}
      className={`flex gap-[8px] items-center justify-center pl-[15px] pr-[20px] py-[14px] rounded-full ${
        active
          ? "bg-white"
          : "bg-white/10 border border-white/70"
      }`}
    >
      <motion.span layout className="flex items-center">
        {active ? (
          <Check size={18} color="black" strokeWidth={2} />
        ) : (
          <Plus size={18} color="white" strokeWidth={1.6} />
        )}
      </motion.span>
      <motion.span
        layout
        className={`font-['Platypi'] text-[18px] tracking-[-0.6px] whitespace-nowrap ${
          active ? "text-black" : "text-white"
        }`}
        style={{ lineHeight: 1.2 }}
      >
        {label}
      </motion.span>
    </motion.button>
  );
}
