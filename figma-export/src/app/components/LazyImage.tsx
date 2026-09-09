import { useEffect, useRef, useState } from "react";
import { ImageWithFallback } from "./figma/ImageWithFallback";

/**
 * Only requests the image once its frame nears the viewport
 * (keeps AIC / IIIF requests low). Shows a shimmer skeleton until loaded.
 * The frame is sized by the caller (aspect ratio) so layout is stable.
 */
export function LazyImage({
  src,
  alt,
  className = "",
  imgClassName = "object-cover w-full h-full",
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      {!loaded && <div className="absolute inset-0 trove-skeleton" />}
      {visible && (
        <ImageWithFallback
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`${imgClassName} transition-opacity duration-500 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
