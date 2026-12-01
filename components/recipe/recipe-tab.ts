"use client";

import { useSyncExternalStore } from "react";

// The Recipe screen's selected tab lives in the URL hash (#ingredients, #method, #classes) so a
// refresh or shared link keeps it, and "Learn it live" (left column) can open the Classes tab.

export const RECIPE_TABS = ["ingredients", "method", "classes"] as const;
export type RecipeTab = (typeof RECIPE_TABS)[number];

export const RECIPE_TABS_ID = "recipe-tabs";
const EVENT = "rasa:recipe-tab";

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener(EVENT, cb);
  };
}

const getHash = () => window.location.hash;

export function useRecipeTab(): RecipeTab {
  const hash = useSyncExternalStore(subscribe, getHash, () => "");
  return RECIPE_TABS.find((t) => hash === `#${t}`) ?? "ingredients";
}

/** Select a tab without adding a history entry (keeps Next's router state). */
export function setRecipeTab(tab: RecipeTab) {
  window.history.replaceState(window.history.state, "", `#${tab}`);
  window.dispatchEvent(new Event(EVENT));
}
