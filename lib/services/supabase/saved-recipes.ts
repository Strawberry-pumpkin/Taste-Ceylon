import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { clearDeviceSavedRecipes, mockSavedRecipes } from "../mock/saved-recipes";
import type { SavedRecipes } from "../saved-recipes";
import { currentUserId, supabase } from "./session";

// Saved recipes in Supabase (table public.saved_recipes; see
// supabase/migrations/20261201000002_classes_bookings_saved.sql). Browser only.
// Signed in: saved to the person's account, so Profile shows the same list.
// Signed out: kept on this device, and copied to the account when they sign in.

const TABLE = "saved_recipes";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Hearts tapped while signed out move to the account, then leave the device. */
async function moveDeviceSavesToAccount(userId: string) {
  const slugs = await mockSavedRecipes.list();
  if (slugs.length === 0) return;
  const { error } = await supabase()
    .from(TABLE)
    .upsert(
      slugs.map((recipe_slug) => ({ user_id: userId, recipe_slug })),
      { onConflict: "user_id,recipe_slug", ignoreDuplicates: true },
    );
  if (error) throw error;
  clearDeviceSavedRecipes();
}

export const supabaseSavedRecipes: SavedRecipes = {
  async list() {
    const userId = await currentUserId();
    if (!userId) return mockSavedRecipes.list();

    const { data, error } = await supabase()
      .from(TABLE)
      .select("recipe_slug")
      .eq("user_id", userId)
      .order("saved_at", { ascending: true });
    if (error) throw error;
    return ((data ?? []) as { recipe_slug: string }[]).map((r) => r.recipe_slug);
  },

  async add(slug: string) {
    const userId = await currentUserId();
    if (!userId) return mockSavedRecipes.add(slug);

    const { error } = await supabase()
      .from(TABLE)
      .upsert(
        { user_id: userId, recipe_slug: slug },
        { onConflict: "user_id,recipe_slug", ignoreDuplicates: true },
      );
    if (error) throw error;
    notify();
  },

  async remove(slug: string) {
    const userId = await currentUserId();
    if (!userId) return mockSavedRecipes.remove(slug);

    const { error } = await supabase()
      .from(TABLE)
      .delete()
      .eq("user_id", userId)
      .eq("recipe_slug", slug);
    if (error) throw error;
    notify();
  },

  subscribe(onChange: () => void) {
    const db = supabase();
    listeners.add(onChange);
    // Signed-out saves live on this device; hear those changes too.
    const unsubscribeLocal = mockSavedRecipes.subscribe(onChange);
    let stopped = false;

    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      const userId = session?.user.id ?? null;
      // Supabase asks that other Supabase calls are not awaited inside this callback.
      setTimeout(() => {
        if (stopped) return;
        if (event === "SIGNED_IN" && userId) {
          moveDeviceSavesToAccount(userId)
            .catch((error: unknown) => {
              console.error("[savedRecipes] could not move device saves to the account", error);
            })
            .finally(() => {
              if (!stopped) onChange();
            });
        } else {
          onChange();
        }
      }, 0);
    });

    return () => {
      stopped = true;
      listeners.delete(onChange);
      unsubscribeLocal();
      subscription.unsubscribe();
    };
  },
};
