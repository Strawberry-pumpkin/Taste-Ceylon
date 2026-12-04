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
  const staffName = session?.name ?? "Staff";
  const urgentCount = cases.filter((c) => c.priority === "urgent").length;
  const caseTypeCounts = cases.reduce<Record<string, number>>((acc, item) => {
    acc[item.type] = (acc[item.type] ?? 0) + 1;
    return acc;
  }, {});

  const now = new Date();
  const hour = now.getHours();
  const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const dateLabel = now.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <AdminShell
      current="home"
      counts={counts}
      staffName={staffName}
      staffRole={session?.role ?? "admin"}
    >
      <HomeSection
        greeting={`${timeGreeting}, ${staffName.split(/\s+/)[0]}`}
        dateLabel={dateLabel}
        counts={counts}
        urgentCount={urgentCount}
        caseTypeCounts={caseTypeCounts}
        topCaseId={topCase?.id ?? null}
        topCaseSummary={topCase?.summary ?? null}
        recentActions={recentActions}
      />
    </AdminShell>
  );
}
