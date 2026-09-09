import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { TopBar } from "../TopBar";
import { LazyImage } from "../LazyImage";
import { AnimatedCount } from "../AnimatedCount";
import { fadeUp, SPRING, T } from "../motion/tokens";
import { useStore } from "../store";
import type { Collection } from "../data/content";

export function CollectionsScreen() {
  const { collections, pushOverlay } = useStore();

  return (
    <div className="relative h-full w-full bg-[#f4f4f4] flex flex-col overflow-hidden">
      <TopBar variant="light" />

      <div className="flex-1 overflow-y-auto no-scrollbar pb-[120px] px-[20px]">
        <div className="flex flex-col gap-[21px] items-center justify-center py-[40px]">
          <div className="flex flex-col gap-[22px] items-center">
            <h1
              className="font-['Platypi'] text-[50px] text-black tracking-[-1.5px]"
              style={{ lineHeight: 1.2, fontWeight: 300 }}
            >
              Collections
            </h1>
            <p className="font-['IBM_Plex_Mono'] text-[12px] text-[#999]">
              {collections.length} collections
            </p>
          </div>
          <motion.button
            type="button"
            onClick={() => pushOverlay({ type: "newCollection" })}
            whileTap={{ scale: 0.92 }}
            transition={SPRING}
            aria-label="New collection"
            className="size-[41px] rounded-full bg-black flex items-center justify-center"
          >
            <Plus size={20} color="white" strokeWidth={2} />
          </motion.button>
        </div>

        <div className="flex flex-col gap-[16px] items-center pt-[8px]">
          {collections.map((c, i) => (
            <motion.div
              key={c.id}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              animate="show"
              className="w-full"
            >
              <CollectionCard
                collection={c}
                onOpen={() =>
                  pushOverlay({ type: "collectionDetail", collectionId: c.id })
                }
              />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CollectionCard({
  collection,
  onOpen,
}: {
  collection: Collection;
  onOpen: () => void;
}) {
  const { itemsInCollection } = useStore();
  const previews = itemsInCollection(collection.id)
    .filter((i) => i.kind === "artwork")
    .slice(0, 4);

  return (
    <motion.button
      type="button"
      onClick={onOpen}
      whileTap={{ scale: 0.97 }}
      transition={SPRING}
      className="w-full bg-white rounded-[12px] overflow-hidden block"
    >
      <div className="flex flex-col gap-[16px] items-center justify-end px-[24px] pt-[28px] pb-[10px]">
        <p
          className="font-['Platypi'] font-light text-[20px] text-black tracking-[-0.6px] text-center"
          style={{ lineHeight: 1.2 }}
        >
          {collection.name}
        </p>
        <p className="font-['IBM_Plex_Mono'] text-[10px] text-[#999]">
          <AnimatedCount value={collection.itemIds.length} /> items
        </p>
      </div>
      <div className="flex gap-[8px] items-center p-[8px] h-[107px]">
        {previews.length > 0
          ? previews.map((p) => (
              <div key={p.id} className="flex-1 h-full rounded-[6px] overflow-hidden">
                <LazyImage
                  src={"imageUrl" in p ? p.imageUrl : ""}
                  alt={collection.name}
                  className="w-full h-full"
                />
              </div>
            ))
          : Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 h-full rounded-[6px] trove-skeleton"
              />
            ))}
      </div>
    </motion.button>
  );
}
