import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { TopBar } from "../TopBar";
import { MasonryGrid } from "../MasonryGrid";
import { AnimatedCount } from "../AnimatedCount";
import { SPRING, T } from "../motion/tokens";
import { useStore } from "../store";

export function CollectionDetailScreen({ collectionId }: { collectionId: string }) {
  const { getCollection, itemsInCollection, popOverlay, setTab } = useStore();
  const collection = getCollection(collectionId);
  const items = itemsInCollection(collectionId);

  if (!collection) return null;

  const counts = {
    images: items.filter((i) => i.kind === "artwork").length,
    quotes: items.filter((i) => i.kind === "quote").length,
    documents: items.filter((i) => i.kind === "publication").length,
  };

  return (
    <div className="relative h-full w-full bg-[#f4f4f4] flex flex-col overflow-hidden">
      <TopBar variant="light" back onBack={popOverlay} />

      <div className="flex-1 overflow-y-auto no-scrollbar pb-[120px]">
        {/* Header — comes in first */}
        <motion.div
          className="px-[20px] flex flex-col gap-[40px] py-[40px]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transition: { ...T.base, delay: 0.1 } }}
        >
          <div className="flex flex-col gap-[20px]">
            <p className="font-['IBM_Plex_Mono'] text-[12px] text-[#999]">
              Collection
            </p>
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

          <div className="flex gap-[21px] items-center">
            <Legend color="#a261da" n={counts.images} label="Images" />
            <Legend color="#3d83ed" n={counts.quotes} label="Quotes" />
            <Legend color="#cada61" n={counts.documents} label="Documents" />
          </div>
        </motion.div>

        {/* Add button + content — staggered in after the header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0, transition: { ...T.base, delay: 0.24 } }}
        >
          <div className="px-[20px] flex flex-col items-center py-[30px] border-t border-[rgba(0,0,0,0.1)]">
            <motion.button
              type="button"
              onClick={() => setTab("home")}
              whileTap={{ scale: 0.95 }}
              transition={SPRING}
              className="bg-[#1c1c1c] flex gap-[6px] items-center pl-[12px] pr-[19px] py-[10px] rounded-[50px]"
            >
              <Plus size={18} color="white" strokeWidth={2} />
              <span
                className="font-['Platypi'] text-[14px] text-white tracking-[-0.42px]"
                style={{ lineHeight: 1.2 }}
              >
                Add to collection
              </span>
            </motion.button>
          </div>

          <MasonryGrid items={items} />
        </motion.div>
      </div>
    </div>
  );
}

function Legend({ color, n, label }: { color: string; n: number; label: string }) {
  return (
    <div className="flex gap-[6px] items-center">
      <span className="size-[9px]" style={{ background: color }} />
      <span className="font-['IBM_Plex_Mono'] text-[10px] text-black">
        <AnimatedCount value={n} />
      </span>
      <span className="font-['IBM_Plex_Mono'] text-[10px] text-black">{label}</span>
    </div>
  );
}
