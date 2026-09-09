import { motion } from "motion/react";
import { useStore, type Tab } from "./store";
import { SPRING, T } from "./motion/tokens";

/* Icon paths lifted verbatim from the Figma nav design (Frame2147262580). */
const ICONS: Record<Tab, { viewBox: string; d: string; size: number }> = {
  // House — viewBox cropped to the glyph bounds so it renders at full size
  home: {
    viewBox: "16.7398 16.7398 16.5204 16.5204",
    d: "M16.7398 33.2602V22.255L25 16.7398L33.2602 22.255V33.2602H27.2631V26.3913H22.737V33.2602H16.7398Z",
    size: 16,
  },
  // Bookmark / saved collections — viewBox cropped to the glyph bounds
  collections: {
    viewBox: "16.7398 16.7398 16.5204 16.5204",
    d: "M16.7399 33.2602V16.7398H23.4669V33.2602H16.7399ZM26.533 23.467V16.7398H33.2601V23.467H26.533ZM26.533 33.2602V26.5331H33.2601V33.2602H26.533Z",
    size: 16,
  },
  // Magnifying glass
  search: {
    viewBox: "0 0 16.5203 16.5203",
    d: "M7.23149 0C11.2253 0 14.463 3.23765 14.463 7.23149C14.463 8.79313 13.9652 10.2371 13.1236 11.4192L16.5203 14.8161L14.8161 16.5203L11.4192 13.1236C10.2371 13.9652 8.79313 14.463 7.23149 14.463C3.23765 14.463 0 11.2253 0 7.23149C0 3.23765 3.23765 0 7.23149 0ZM7.23149 2.41049C4.56892 2.41049 2.41049 4.56892 2.41049 7.23149C2.41049 9.894 4.56892 12.0525 7.23149 12.0525C9.894 12.0525 12.0525 9.894 12.0525 7.23149C12.0525 4.56892 9.894 2.41049 7.23149 2.41049Z",
    size: 16,
  },
};

function NavIcon({ tab }: { tab: Tab }) {
  const { viewBox, d, size } = ICONS[tab];
  return (
    <svg width={size} height={size} viewBox={viewBox} fill="none">
      <path d={d} fill="white" />
    </svg>
  );
}

const ITEMS: { tab: Tab; label: string }[] = [
  { tab: "home", label: "Home" },
  { tab: "collections", label: "Collections" },
  { tab: "search", label: "Search" },
];

export function BottomNav({
  variant = "light",
  visible = true,
}: {
  variant?: "light" | "dark";
  visible?: boolean;
}) {
  const { activeTab, setTab } = useStore();

  return (
    <div className="absolute bottom-0 left-0 w-full flex justify-center pb-[34px] px-[10px] pointer-events-none z-40">
      <motion.div
        animate={{ y: visible ? 0 : 140, opacity: visible ? 1 : 0 }}
        transition={SPRING}
        style={{
          background:
            variant === "dark" ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.3)",
          backdropFilter: "blur(16px)",
          boxShadow: "0px 4px 21px rgba(0,0,0,0.25)",
        }}
        className="flex gap-[24px] items-center p-[8px] rounded-full pointer-events-auto"
      >
        {ITEMS.map(({ tab, label }) => {
          const active = activeTab === tab;
          return (
            <motion.button
              key={tab}
              type="button"
              onClick={() => setTab(tab)}
              whileTap={{ scale: 0.9 }}
              transition={T.micro}
              aria-label={label}
              aria-pressed={active}
              className="relative flex items-center justify-center size-[50px] rounded-full"
            >
              {active && (
                <motion.span
                  layoutId="navPill"
                  transition={SPRING}
                  className="absolute inset-0 rounded-full bg-black"
                />
              )}
              <span className="relative z-10">
                <NavIcon tab={tab} />
              </span>
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
}
