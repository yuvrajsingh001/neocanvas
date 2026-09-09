import { useEffect, useMemo, useRef, useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import { TopBar } from "../TopBar";
import { MasonryGrid } from "../MasonryGrid";
import { FilterBar } from "../FilterBar";
import { useStore } from "../store";
import type { ContentItem } from "../data/content";

type SearchFilter = "all" | "artwork" | "quote" | "publication";

const OPTIONS: { id: SearchFilter; label: string }[] = [
  { id: "all", label: "All saves" },
  { id: "artwork", label: "Artworks" },
  { id: "quote", label: "Quotes" },
  { id: "publication", label: "Publications" },
];

function matches(item: ContentItem, q: string) {
  const s = q.toLowerCase();
  if (item.kind === "artwork")
    return (
      item.title.toLowerCase().includes(s) ||
      item.artist.toLowerCase().includes(s) ||
      item.typeTitle.toLowerCase().includes(s)
    );
  if (item.kind === "quote")
    return item.text.toLowerCase().includes(s) || item.author.toLowerCase().includes(s);
  return item.title.toLowerCase().includes(s);
}

export function SearchScreen() {
  const { collections, items } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(t);
  }, []);

  // saved items = anything in at least one collection
  const saved = useMemo(() => {
    const ids = new Set<string>();
    collections.forEach((c) => c.itemIds.forEach((id) => ids.add(id)));
    return Array.from(ids)
      .map((id) => items[id])
      .filter(Boolean) as ContentItem[];
  }, [collections, items]);

  const results = useMemo(() => {
    let r = saved;
    if (filter !== "all") r = r.filter((i) => i.kind === filter);
    if (query.trim()) r = r.filter((i) => matches(i, query.trim()));
    return r;
  }, [saved, filter, query]);

  return (
    <div className="relative h-full w-full bg-[#f4f4f4] flex flex-col overflow-hidden">
      <TopBar variant="light" />

      <div className="flex-1 overflow-y-auto no-scrollbar pb-[120px]">
        {/* search bar */}
        <div className="px-[20px] pt-[10px] pb-[20px]">
          <div className="flex items-center gap-[10px] bg-white rounded-[14px] px-[16px] py-[14px]">
            <SearchIcon size={18} color="rgba(0,0,0,0.4)" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className={`flex-1 bg-transparent outline-none font-['IBM_Plex_Mono'] text-[14px] caret-black placeholder:text-black/30 ${
                query ? "text-black" : "text-black/30"
              }`}
              aria-label="Search saves"
            />
          </div>
        </div>

        {/* filters */}
        <div className="px-[20px] pb-[24px]">
          <FilterBar
            options={OPTIONS}
            value={filter}
            onChange={setFilter}
            layoutId="searchFilterInk"
          />
        </div>

        {/* representations label */}
        <div className="px-[20px] pb-[14px] flex items-baseline gap-[8px]">
          <span className="font-['Platypi'] text-[20px] text-black tracking-[-0.6px]" style={{ lineHeight: 1.1 }}>
            Representations
          </span>
          <span className="font-['IBM_Plex_Mono'] text-[12px] text-[#999]">
            [{results.length}]
          </span>
        </div>

        {results.length > 0 ? (
          <MasonryGrid items={results} />
        ) : (
          <p className="text-center font-['IBM_Plex_Mono'] text-[12px] text-[#999] px-[20px] py-[40px]">
            No matching saves yet.
          </p>
        )}
      </div>
    </div>
  );
}
