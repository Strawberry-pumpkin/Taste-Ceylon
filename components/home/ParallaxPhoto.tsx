"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

type ParallaxPhotoProps = {
  src: string;
  alt: string;
  sizes: string;
  /** Tailwind object-position classes, e.g. to keep the food in frame on phones. */
  className?: string;
};

/**
 * Hero photo that scrolls at `--hero-parallax` (0.35×) speed relative to its section.
 * Transform only; off under prefers-reduced-motion. The photo is taller than the section
 * so the downward shift never reveals an edge while the section is on screen.
 */
export function ParallaxPhoto({
  src,
  alt,
  sizes,
  className,
}: ParallaxPhotoProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const section = el?.parentElement;
    if (!el || !section) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const factor =
      Number.parseFloat(
        getComputedStyle(el).getPropertyValue("--hero-parallax"),
      ) || 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      if (reduce.matches) {
        el.style.transform = "";
        return;
      }
      // Skip work once the section is off screen.
      if (section.getBoundingClientRect().bottom <= 0) return;
      // The hero sits at the top of the page, so page scroll = how far it has moved.
      el.style.transform = `translate3d(0, ${Math.max(0, window.scrollY) * factor}px, 0)`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reduce.addEventListener("change", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduce.removeEventListener("change", onScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden={alt === "" ? true : undefined}
      className="absolute inset-x-0 bottom-0 -z-20 h-[135%] will-change-transform"
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading="eager"
        fetchPriority="high"
        className={`object-cover ${className ?? ""}`}
      />
    </div>
  );
}
