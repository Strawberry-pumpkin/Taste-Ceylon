import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { HomeSection } from "@/components/admin/HomeSection";
import {
  getAdminActions,
  getAdminCounts,
  getAdminOpenCases,
} from "@/lib/admin/queries";
import { auth } from "@/lib/services";

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminHomeContent />
    </Suspense>
  );
}

async function AdminHomeContent() {
  const [session, counts, cases, recentActions] = await Promise.all([
    auth.getSession(),
    getAdminCounts(),
    getAdminOpenCases(),
    getAdminActions(5, 1),
  ]);

  const topCase = cases[0] ?? null;

  return (
    <AdminShell
      current="home"
      counts={counts}
      staffName={session?.name ?? "Staff"}
      staffRole={session?.role ?? "admin"}
    >
      <HomeSection
        counts={counts}
        topCaseId={topCase?.id ?? null}
        topCaseSummary={topCase?.summary ?? null}
        recentActions={recentActions}
      />
    </AdminShell>
  );
}
