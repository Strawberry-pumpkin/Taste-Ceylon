import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { CasesSection } from "@/components/admin/CasesSection";
import { ContentSection } from "@/components/admin/ContentSection";
import { CooksSection } from "@/components/admin/CooksSection";
import { LiveSection } from "@/components/admin/LiveSection";
import { LogSection } from "@/components/admin/LogSection";
import { PeopleSection } from "@/components/admin/PeopleSection";
import { RefundsSection } from "@/components/admin/RefundsSection";
import {
  getAdminActions,
  getAdminCookCases,
  getAdminCounts,
  getAdminLiveClasses,
  getAdminPendingClasses,
  getAdminPendingCooks,
  getAdminPendingRefunds,
  searchAdminPeople,
} from "@/lib/admin/queries";
import { auth } from "@/lib/services";

const SECTIONS = {
  cases: "Cases",
  cooks: "New cooks",
  content: "Classes and recipes",
  refunds: "Refunds",
  live: "Live now",
  people: "People",
  log: "Log",
} as const;

type SectionKey = keyof typeof SECTIONS;

function isSection(value: string): value is SectionKey {
  return value in SECTIONS;
}

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }));
}

export default function AdminSectionPage(props: PageProps<"/[lang]/admin/[section]">) {
  return (
    <Suspense fallback={null}>
      <AdminSectionContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function AdminSectionContent({
  params,
  searchParams,
}: {
  params: PageProps<"/[lang]/admin/[section]">["params"];
  searchParams: PageProps<"/[lang]/admin/[section]">["searchParams"];
}) {
  const [{ section }, query, session, counts] = await Promise.all([
    params,
    searchParams,
    auth.getSession(),
    getAdminCounts(),
  ]);

  if (!isSection(section)) notFound();

  const staffName = session?.name ?? "Staff";
  const staffRole = session?.role ?? "admin";

  return (
    <AdminShell current={section} counts={counts} staffName={staffName} staffRole={staffRole}>
      {section === "cases" ? (
        <CasesLoader initialCaseId={typeof query.case === "string" ? query.case : undefined} />
      ) : null}
      {section === "cooks" ? <CooksLoader /> : null}
      {section === "content" ? <ContentLoader /> : null}
      {section === "refunds" ? <RefundsLoader /> : null}
      {section === "live" ? <LiveLoader /> : null}
      {section === "people" ? (
        <PeopleLoader initialQuery={typeof query.q === "string" ? query.q : ""} />
      ) : null}
      {section === "log" ? <LogLoader /> : null}
    </AdminShell>
  );
}

async function CasesLoader({ initialCaseId }: { initialCaseId?: string }) {
  const cookGroups = await getAdminCookCases();
  return <CasesSection cookGroups={cookGroups} initialCaseId={initialCaseId} />;
}

async function CooksLoader() {
  const cooks = await getAdminPendingCooks();
  return <CooksSection cooks={cooks} />;
}

async function ContentLoader() {
  const classes = await getAdminPendingClasses();
  return <ContentSection classes={classes} />;
}

async function RefundsLoader() {
  const refunds = await getAdminPendingRefunds();
  return <RefundsSection refunds={refunds} />;
}

async function LiveLoader() {
  const liveClasses = await getAdminLiveClasses();
  return <LiveSection liveClasses={liveClasses} />;
}

async function PeopleLoader({ initialQuery }: { initialQuery: string }) {
  const people = await searchAdminPeople(initialQuery);
  return <PeopleSection people={people} initialQuery={initialQuery} />;
}

async function LogLoader() {
  const actions = await getAdminActions(50, 1);
  return <LogSection actions={actions} />;
}
