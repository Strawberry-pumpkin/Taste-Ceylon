/**
 * Recipes the person has saved (the heart on dish cards and the recipe page), by recipe slug.
 * Async so the Supabase version (table public.saved_recipes) and the on-device version are
 * interchangeable.
 */
export interface SavedRecipes {
  /** Saved slugs, oldest first. */
  list(): Promise<string[]>;
  add(slug: string): Promise<void>;
  remove(slug: string): Promise<void>;
  /** Called after any change (this tab, another tab, or signing in or out). Returns an unsubscribe function. */
  subscribe(onChange: () => void): () => void;
}
