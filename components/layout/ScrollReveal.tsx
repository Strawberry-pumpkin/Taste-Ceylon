"use client";

import { useEffect } from "react";

/**
 * Site-wide scroll reveal. Mark markup with:
 *   data-reveal         the element fades and rises in as it scrolls into view
 *   data-reveal-group   each direct child does, staggered when several enter together
 *
 * Rules (see "Motion" in CLAUDE.md):
 * - Only content still below the fold is ever hidden. Anything on screen when it is found
 *   stays as it is, so there is no flicker, and without JavaScript everything simply shows.
 * - Plays once. Transform and opacity only. Nothing at all under prefers-reduced-motion.
 * - Picks up elements added later (client navigation, Suspense streaming, filtered lists).
 * - Uses the Web Animations API, never DOM attributes or classes: React may not have
 *   hydrated an element yet, and changing its attributes would cause a hydration mismatch.
 *   Timing comes from the --dur-reveal, --reveal-distance, --reveal-stagger and --ease tokens.
 */
const TARGETS = "[data-reveal], [data-reveal-group] > *";

function readTokens() {
  const css = getComputedStyle(document.documentElement);
  const ms = (name: string, fallback: number) => {
    const v = css.getPropertyValue(name).trim();
    const n = Number.parseFloat(v);
    return Number.isFinite(n) ? (v.endsWith("ms") ? n : n * 1000) : fallback;
  };
  return {
    duration: ms("--dur-reveal", 700),
    stagger: ms("--reveal-stagger", 70),
    distance: css.getPropertyValue("--reveal-distance").trim() || "24px",
    easing: css.getPropertyValue("--ease").trim() || "ease-out",
  };
}

export function ScrollReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tokens = readTokens();
    const seen = new WeakSet<Element>();
    const waiting = new Map<Element, Animation>();

    const io = new IntersectionObserver(
      (entries) => {
        // Elements entering together reveal in document order, one stagger step apart.
        const entering = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        entering.forEach((el, i) => {
          io.unobserve(el);
          const anim = waiting.get(el);
          waiting.delete(el);
          if (!anim) return;
          anim.effect?.updateTiming({ delay: i * tokens.stagger });
          anim.play();
        });
      },
      // Start a little after the top edge clears the bottom of the screen.
      { rootMargin: "0px 0px -8% 0px" },
    );

    const scan = (root: ParentNode) => {
      if (reduce.matches) return;
      root.querySelectorAll(TARGETS).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // Already on screen (or above it): leave it alone.
        if (el.getBoundingClientRect().top < window.innerHeight) return;
        // Paused at its first frame (hidden, lowered) until it scrolls into view.
        // fill "backwards" holds that frame through any stagger delay; once finished the
        // animation no longer applies, so the element is left exactly as it was.
        const anim = el.animate(
          [
            { opacity: 0, transform: `translateY(${tokens.distance})` },
            { opacity: 1, transform: "none" },
          ],
          { duration: tokens.duration, easing: tokens.easing, fill: "backwards" },
        );
        anim.pause();
        waiting.set(el, anim);
        io.observe(el);
      });
    };

    scan(document);
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (n instanceof Element) scan(n.parentElement ?? n);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Turning reduced motion on mid-visit shows anything still waiting.
    const onReduce = () => {
      if (!reduce.matches) return;
      waiting.forEach((anim, el) => {
        anim.cancel();
        io.unobserve(el);
      });
      waiting.clear();
    };
    reduce.addEventListener("change", onReduce);

    return () => {
      io.disconnect();
      mo.disconnect();
      reduce.removeEventListener("change", onReduce);
      waiting.forEach((anim) => anim.cancel());
      waiting.clear();
    };
  }, []);

  return null;
}
