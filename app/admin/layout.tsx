import { redirect } from "next/navigation";
import { auth } from "@/lib/services";
import { isStaff } from "@/lib/services/auth";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await auth.getSession();
  if (!session || !isStaff(session.role)) redirect("/staff/login");

  // Grouped 248 px sidebar on desk; section chips on phones.
  return <>{children}</>;
}
