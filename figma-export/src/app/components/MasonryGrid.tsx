import { motion } from "motion/react";
import { useMemo } from "react";
import type { ContentItem } from "./data/content";
import { ContentCard, estimateHeight } from "./cards/cards";
import { fadeUp } from "./motion/tokens";
import { useStore } from "./store";

const COL_WIDTH = 175; // approximate column width for height estimation

/**
 * Two-column masonry. Both columns fill top-down together via a
 * shortest-column placement using each card's KNOWN height, so frames
 * render immediately and neither side ever feels empty.
 */
export function MasonryGrid({ items }: { items: ContentItem[] }) {
  const { pushOverlay } = useStore();

  const [colA, colB] = useMemo(() => {
    const a: ContentItem[] = [];
    const b: ContentItem[] = [];
    let ha = 0;
    let hb = 0;
    for (const item of items) {
      const h = estimateHeight(item, COL_WIDTH);
      if (ha <= hb) {
        a.push(item);
        ha += h + 12;
      } else {
        b.push(item);
        hb += h + 12;
      }
    }
    return [a, b];
  }, [items]);

  const renderCol = (col: ContentItem[], offset: number) => (
    <div className="flex-1 min-w-0 flex flex-col gap-[12px]">
      {col.map((item, i) => (
        <motion.div
          key={item.id}
          custom={offset + i}
          variants={fadeUp}
          initial="hidden"
          animate="show"
        >
          <ContentCard
            item={item}
            onOpen={() => pushOverlay({ type: "itemDetail", itemId: item.id })}
          />
        </motion.div>
      ))}
    </div>
  );

  return (
    <div className="flex gap-[12px] items-start px-[20px] w-full">
      {renderCol(colA, 0)}
      {renderCol(colB, 1)}
    </div>
  );
}
