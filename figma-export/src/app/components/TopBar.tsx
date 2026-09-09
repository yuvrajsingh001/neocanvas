import { motion } from "motion/react";
import { ArrowLeft, X } from "lucide-react";
import { Logo } from "./Logo";
import { T } from "./motion/tokens";

type Props = {
  variant?: "light" | "dark";
  /** Center mark: the Logo (tabs + collection pages) or a close X (item detail). */
  center?: "logo" | "close";
  /** Optional left-aligned back arrow (collection pages). */
  back?: boolean;
  onBack?: () => void;
  onClose?: () => void;
};

/**
 * Shared top chrome:
 * - Main tabs: centered Logo.
 * - Collection pages: centered Logo + left back arrow.
 * - Item Detail (artwork/quote/publication): centered close X.
 */
export function TopBar({
  variant = "light",
  center = "logo",
  back = false,
  onBack,
  onClose,
}: Props) {
  const color = variant === "dark" ? "white" : "black";
  return (
    <div className="relative flex items-center h-[64px] px-[20px] pt-[20px] shrink-0">
      {back && (
        <motion.button
          type="button"
          onClick={onBack}
          whileTap={{ scale: 0.9 }}
          transition={T.micro}
          aria-label="Go back"
          className="relative z-10"
        >
          <ArrowLeft size={22} color={color} strokeWidth={1.5} />
        </motion.button>
      )}

      <div className="absolute left-1/2 -translate-x-1/2 top-[16px]">
        {center === "close" ? (
          <motion.button
            type="button"
            onClick={onClose}
            whileTap={{ scale: 0.9 }}
            transition={T.micro}
            aria-label="Close and go back"
          >
            <X size={26} color={color} strokeWidth={1.5} />
          </motion.button>
        ) : (
          <Logo size={28} fill={color} />
        )}
      </div>
    </div>
  );
}
