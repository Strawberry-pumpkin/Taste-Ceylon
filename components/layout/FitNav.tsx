"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";

/** How many steps the nav may take to make its links fit, in order. */
const STEPS = 3;

/**
 * The desktop nav pill. Link labels vary a lot in length between languages (Tamil and German run
 * far longer than English), so instead of fixed breakpoints it measures itself and frees space
 * step by step until the link row (`data-nav-row`) fits:
 *   data-fit1: hide "Teach on Rasa" (also in the footer and the menu)
 *   data-fit2: language chip shows its code ("TA") instead of the name
 *   data-fit3: "Scan a dish" shows its icon only
 * Children style themselves with `group-data-fit1/nav:` etc. If it still doesn't fit, the link
 * row scrolls sideways; nothing ever overlaps.
 */
export function FitNav({ className, children, ...props }: ComponentProps<"nav">) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const nav = ref.current;
    const row = nav?.querySelector<HTMLElement>("[data-nav-row]");
    if (!nav || !row) return;

    const fit = () => {
      for (let step = 1; step <= STEPS; step++) nav.removeAttribute(`data-fit${step}`);
      for (let step = 1; step <= STEPS; step++) {
        if (row.scrollWidth <= row.clientWidth + 1) break;
        nav.setAttribute(`data-fit${step}`, "");
      }
    };

    fit();
    // Web fonts (Tamil, Sinhala) can load after the first measurement and change widths.
    void document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  return (
    <nav ref={ref} className={`group/nav ${className ?? ""}`} {...props}>
      {children}
    </nav>
  );
}
