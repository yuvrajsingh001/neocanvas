import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { TopBar } from "../TopBar";
import { LazyImage } from "../LazyImage";
import { SPRING, T } from "../motion/tokens";
import { useStore } from "../store";

// Step the title size down as it gets longer so it always fits the header
// area (and wraps) instead of clipping / running off-screen.
function nameFontSize(len: number) {
  if (len <= 14) return 40;
  if (len <= 22) return 32;
  if (len <= 34) return 26;
  return 22;
}

export function NewCollectionScreen({ attachItemId }: { attachItemId?: string }) {
  const { getItem, createCollection, popOverlay, pushOverlay } = useStore();
  const [name, setName] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(t);
  }, []);

  const fontSize = nameFontSize(name.length);

  // Auto-grow the textarea to fit its content (so wrapped lines are visible
  // and descenders aren't clipped).
  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }, [name, fontSize]);

  const item = attachItemId ? getItem(attachItemId) : undefined;
  const canSave = name.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
    const id = createCollection(name, attachItemId);
    if (attachItemId) {
      popOverlay();
      pushOverlay({ type: "newCollectionMade", collectionId: id });
    } else {
      popOverlay();
    }
  };

  const previewImg =
    item?.kind === "artwork"
      ? item.imageUrl
      : item?.kind === "publication"
      ? item.coverUrl
      : "";
  const previewTitle =
    item?.kind === "quote" ? item.text : item && "title" in item ? item.title : "";
  const previewSub =
    item?.kind === "artwork"
      ? item.artist
      : item?.kind === "quote"
      ? item.author
      : "";

  return (
    <div className="relative h-full w-full bg-[#f4f4f4] rounded-t-[24px] flex flex-col overflow-hidden">
      {/* handle bar */}
      <div className="flex justify-center pt-[10px] shrink-0">
        <div className="w-[40px] h-[4px] rounded-full bg-black/15" />
      </div>

      <TopBar variant="light" back onBack={popOverlay} />

      <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col items-center pb-[120px]">
        {/* name entry */}
        <div className="flex-1 flex flex-col items-center justify-center gap-[20px] px-[40px] py-[40px] w-full min-h-[200px]">
          <p className="font-['IBM_Plex_Mono'] text-[12px] text-[#999] text-center">
            New collection
          </p>
          <div className="relative flex items-center justify-center w-full">
            <textarea
              ref={inputRef}
              value={name}
              onChange={(e) => setName(e.target.value.replace(/\n/g, ""))}
              rows={1}
              placeholder="Collection name"
              className="w-full resize-none overflow-hidden bg-transparent text-center outline-none font-['Platypi'] tracking-[-1px] caret-black text-black placeholder:text-black/30"
              style={{ fontSize, lineHeight: 1.25, paddingBottom: 4 }}
              aria-label="Collection name"
            />
          </div>
        </div>

        {/* attached item preview */}
        {item && (
          <div className="flex flex-col items-center gap-[30px] px-[20px] py-[20px] w-full">
            <div className="w-[156px] h-px bg-black/10 relative flex items-center justify-center">
              <span className="absolute bg-[#f4f4f4] px-[10px]">
                <span className="block size-[18px] rotate-45 opacity-30 border-r border-b border-black" />
              </span>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING}
              className="flex flex-col items-center gap-[15px]"
            >
              {item.kind === "quote" ? (
                <div className="w-[104px] min-h-[132px] bg-white rounded-[20px] flex flex-col gap-[8px] items-center justify-center p-[12px] text-center">
                  <p className="font-['Platypi'] text-[11px] text-black" style={{ lineHeight: 1.2 }}>
                    {item.text.slice(0, 60)}
                  </p>
                </div>
              ) : (
                <div className="w-[104px] h-[132px] rounded-[20px] overflow-hidden">
                  <LazyImage src={previewImg} alt={previewTitle} className="w-full h-full" />
                </div>
              )}
              <div className="flex flex-col items-center gap-[2px] text-center font-['IBM_Plex_Mono'] text-[12px] text-black opacity-50" style={{ lineHeight: 1.3 }}>
                <p>{previewTitle.slice(0, 40)}</p>
                {previewSub && <p>{previewSub}</p>}
              </div>
            </motion.div>
          </div>
        )}

        {/* save button */}
        <div className="px-[20px] py-[30px] w-full flex justify-center">
          <motion.button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            whileTap={canSave ? { scale: 0.96 } : undefined}
            animate={{
              backgroundColor: canSave ? "#000000" : "rgba(0,0,0,0.15)",
              color: canSave ? "#ffffff" : "rgba(0,0,0,0.4)",
            }}
            transition={T.base}
            className="flex items-center justify-center px-[24px] py-[18px] rounded-[30px]"
          >
            <span className="font-['Platypi'] text-[16px] tracking-[-0.48px]" style={{ lineHeight: 1.2 }}>
              {item ? "Save to new collection" : "Save"}
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
