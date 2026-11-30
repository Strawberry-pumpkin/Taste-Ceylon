import { redirect } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { auth } from "@/lib/services";

export default async function ProfilePage() {
  const session = await auth.getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent("/profile")}`);

  return <PageShell title="Profile" />;
}
