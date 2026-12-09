"use client";

import Link from "next/link";
import { VideoIcon } from "@/components/layout/icons";
import { useMessages } from "@/lib/i18n/client";
import { RECIPE_TABS_ID, setRecipeTab } from "./recipe-tab";

const BUTTON =
  "flex h-13 w-full items-center justify-center gap-2 rounded-btn bg-cinnamon px-5 text-base font-semibold text-on-dark";

/**
 * "Learn it live with a chef" (accent: a join action). Phones: sticky above the TabBar on a
 * sand fade. Desk: sits under the recipe intro. Opens the Classes tab, or the Classes page
 * when no class teaches this dish yet.
 */
export function LearnLiveButton({ hasClasses }: { hasClasses: boolean }) {
  const t = useMessages().recipe;
  function openClasses() {
    setRecipeTab("classes");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(RECIPE_TABS_ID)
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    document.getElementById("recipe-tab-classes")?.focus({ preventScroll: true });
  }

  return (
    <div className="fixed inset-x-0 bottom-(--tabbar-space) z-30 bg-(image:--cta-fade) px-gutter pt-6 pb-3 desk:static desk:z-auto desk:mt-8 desk:bg-none desk:p-0">
      {hasClasses ? (
        <button type="button" onClick={openClasses} className={BUTTON}>
          <VideoIcon className="size-5" />
          {t.learnLive}
        </button>
      ) : (
        <Link href="/classes" className={BUTTON}>
          <VideoIcon className="size-5" />
          {t.findClass}
        </Link>
      )}
    </div>
  );
}
