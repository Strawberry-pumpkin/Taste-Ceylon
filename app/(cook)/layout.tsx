import { redirect } from "next/navigation";
import { auth } from "@/lib/services";

export default async function CookLayout({ children }: LayoutProps<"/">) {
  const session = await auth.getSession();
  if (!session) redirect("/login?next=/studio");
  if (session.role !== "cook") redirect("/");

  // Cook screens have no TabBar.
  return <>{children}</>;
}
