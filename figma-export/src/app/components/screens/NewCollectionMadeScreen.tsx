import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { TopBar } from "../TopBar";
import { LazyImage } from "../LazyImage";
import { AnimatedCount } from "../AnimatedCount";
import { SPRING, fadeUp, T } from "../motion/tokens";
import { useStore } from "../store";

export function NewCollectionMadeScreen({ collectionId }: { collectionId: string }) {
  const { getCollection, itemsInCollection, popOverlay, setTab } = useStore();
  const collection = getCollection(collectionId);
  const items = itemsInCollection(collectionId);
  if (!collection) return null;

  const images = items.filter((i) => i.kind === "artwork").length;

  return (
    <div className="relative h-full w-full bg-[#f4f4f4] flex flex-col overflow-hidden">
      <TopBar variant="light" back onBack={popOverlay} />

      {/* Hold the screen blank for a beat, then fade the content in — so it
          never overlaps/clashes with the outgoing New Collection sheet. */}
      <motion.div
        className="flex-1 overflow-y-auto no-scrollbar pb-[120px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { ...T.base, delay: 0.22 } }}
      >
        <div className="px-[20px] flex flex-col gap-[40px] py-[40px]">
          <div className="flex flex-col gap-[20px]">
            <p className="font-['IBM_Plex_Mono'] text-[12px] text-[#999]">Collection</p>
            <div className="flex gap-[4px] items-start text-black">
              <p
                className="flex-1 font-['Platypi'] text-[30px] tracking-[-0.9px]"
                style={{ lineHeight: 1.2, fontWeight: 300 }}
              >
                {collection.name}
              </p>
              <p className="font-['IBM_Plex_Mono'] text-[12px] whitespace-nowrap">
                [<AnimatedCount value={collection.itemIds.length} />]
              </p>
            </div>
          </div>
          <div className="flex gap-[6px] items-center">
            <span className="size-[9px] bg-[#a261da]" />
            <span className="font-['IBM_Plex_Mono'] text-[12px] text-black">
              <AnimatedCount value={images} />
            </span>
            <span className="font-['IBM_Plex_Mono'] text-[12px] text-black">Images</span>
          </div>
        </div>

        <div className="px-[20px] flex flex-col items-center py-[30px] border-t border-[rgba(0,0,0,0.1)]">
          <motion.button
            type="button"
            onClick={() => setTab("home")}
            whileTap={{ scale: 0.95 }}
            transition={SPRING}
            className="bg-[#1c1c1c] flex gap-[8px] items-center pl-[12px] pr-[19px] py-[10px] rounded-[50px]"
          >
            <Plus size={20} color="white" strokeWidth={2} />
            <span className="font-['Platypi'] text-[16px] text-white tracking-[-0.48px]" style={{ lineHeight: 1.2 }}>
              Add to collection
            </span>
          </motion.button>
        </div>

        {/* item(s) + an empty "add" slot, matching the design */}
        <div className="flex gap-[12px] items-start px-[20px]">
          <div className="flex-1 flex flex-col gap-[12px]">
            {items
              .filter((_, i) => i % 2 === 0)
              .map((item, i) => (
                <ItemThumb key={item.id} index={i} item={item} />
              ))}
          </div>
          <div className="flex-1 flex flex-col gap-[12px]">
            {items
              .filter((_, i) => i % 2 === 1)
              .map((item, i) => (
                <ItemThumb key={item.id} index={i} item={item} />
              ))}
            <motion.button
              type="button"
              onClick={() => setTab("home")}
              whileTap={{ scale: 0.97 }}
              transition={SPRING}
              className="w-full min-h-[180px] rounded-[6px] bg-white flex items-center justify-center"
              aria-label="Add more"
            >
              <span className="size-[36px] rounded-full bg-black/10 flex items-center justify-center">
                <Plus size={18} color="black" strokeWidth={2} />
              </span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function ItemThumb({
  item,
  index,
}: {
  item: ReturnType<typeof useStore>["feed"][number];
  index: number;
}) {
  const src =
    item.kind === "artwork" ? item.imageUrl : item.kind === "publication" ? item.coverUrl : "";
  return (
    <motion.div custom={index} variants={fadeUp} initial="hidden" animate="show">
      {item.kind === "quote" ? (
        <div className="w-full bg-white rounded-[6px] p-[18px] text-center">
          <p className="font-['Platypi'] text-[13px] text-black" style={{ lineHeight: 1.2 }}>
            {item.text}
          </p>
          <p className="font-['IBM_Plex_Mono'] text-[10px] text-black/40 mt-[12px]">{item.author}</p>
        </div>
      ) : (
        <div className="w-full rounded-[6px] overflow-hidden">
          <LazyImage src={src} alt="" className="w-full" imgClassName="object-cover w-full" />
        </div>
      )}
    </motion.div>
  );
}
