import { ClassRowCard } from "@/components/ClassRowCard";
import { PageShell } from "@/components/layout/PageShell";
import { CLASSES } from "@/content/classes";
import { getMessages } from "@/lib/i18n/server";

export default async function LiveClassesPage() {
  const t = await getMessages();
  return (
    <PageShell title={t.pages.liveClasses}>
      <div className="space-y-6 pb-[calc(var(--tabbar-space)+var(--s4))] desk:pb-12">
        <p className="text-base text-mute">{t.pages.liveClassesIntro}</p>
        <ul className="grid gap-4 desk:grid-cols-2">
          {CLASSES.map((c) => (
            <li key={c.id} className="min-w-0">
              <ClassRowCard liveClass={c} />
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
