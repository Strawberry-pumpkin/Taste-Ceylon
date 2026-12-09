import { revalidatePath } from "next/cache";
import { UI_LANGS } from "./config";

/**
 * revalidatePath for a public URL ("/profile"). Pages are rendered once per interface language
 * under the hidden app/[lang] segment ("/fr/profile"), so each copy is revalidated.
 */
export function revalidatePage(path: string) {
  for (const lang of UI_LANGS) revalidatePath(path === "/" ? `/${lang}` : `/${lang}${path}`);
}
