import { useMemo, useState } from "react";
import { TopBar } from "../TopBar";
import { MasonryGrid } from "../MasonryGrid";
import { FilterBar } from "../FilterBar";
import { useStore } from "../store";

type HomeFilter = "all" | "artwork" | "quote" | "publication";

const OPTIONS: { id: HomeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "artwork", label: "Artworks" },
  { id: "quote", label: "Quotes" },
  { id: "publication", label: "Publications" },
];

export function HomeScreen() {
  const { feed, status } = useStore();
  const [filter, setFilter] = useState<HomeFilter>("all");

  const items = useMemo(
    () => (filter === "all" ? feed : feed.filter((i) => i.kind === filter)),
    [feed, filter]
  );

  return (
    <div className="relative h-full w-full bg-[#f4f4f4] flex flex-col overflow-hidden">
      <TopBar variant="light" />

      <div className="flex-1 overflow-y-auto no-scrollbar pb-[120px]">
        <div className="flex flex-col items-center pt-[10px] pb-[24px]">
          <div className="flex items-baseline gap-[10px]">
            <span
              className="font-['Platypi'] text-[20px] text-black tracking-[-0.6px]"
              style={{ lineHeight: 1.1 }}
            >
              My Trove
            </span>
            <span className="font-['IBM_Plex_Mono'] text-[12px] text-[#999]">
              [{feed.length}]
            </span>
          </div>
        </div>

        <div className="px-[20px] pb-[20px]">
          <FilterBar
            options={OPTIONS}
            value={filter}
            onChange={setFilter}
            layoutId="homeFilterInk"
          />
        </div>

        {status === "loading" ? (
          <SkeletonGrid />
        ) : (
          <MasonryGrid items={items} />
        )}
      </div>
    </div>
  );
}

function SkeletonGrid() {
  const heights = [220, 150, 180, 240, 160, 200, 175, 210];
  return (
    <div className="flex gap-[12px] items-start px-[20px] w-full">
      {[0, 1].map((col) => (
        <div key={col} className="flex-1 flex flex-col gap-[12px]">
          {heights
            .filter((_, i) => i % 2 === col)
            .map((h, i) => (
              <div
                key={i}
                className="trove-skeleton rounded-[6px] w-full"
                style={{ height: h }}
              />
            ))}
        </div>
      ))}
    </div>
  );
}
