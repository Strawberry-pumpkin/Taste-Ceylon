import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";

// Sections from the Admin screen in CLAUDE.md. Home is /admin itself.
const SECTIONS = {
  cases: "Cases",
  cooks: "New cooks",
  content: "Classes and recipes",
  refunds: "Refunds",
  live: "Live now",
  people: "People",
  log: "Log",
} as const;

function isSection(value: string): value is keyof typeof SECTIONS {
  return value in SECTIONS;
}

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }));
}

export default function AdminSectionPage(props: PageProps<"/admin/[section]">) {
  return (
    <Suspense fallback={null}>
      <AdminSection params={props.params} />
    </Suspense>
  );
}

async function AdminSection({ params }: { params: PageProps<"/admin/[section]">["params"] }) {
  const { section } = await params;
  if (!isSection(section)) notFound();

  return <PageShell title={SECTIONS[section]} />;
}
