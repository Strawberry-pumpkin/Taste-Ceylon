import { ClassRowCard } from "@/components/ClassRowCard";
import { PageShell } from "@/components/layout/PageShell";
import { CLASSES } from "@/content/classes";

export default function LiveClassesPage() {
  return (
    <PageShell title="Live classes">
      <div className="space-y-6 pb-[calc(var(--tabbar-space)+var(--s4))] desk:pb-12">
        <p className="text-base text-mute">
          Cook live with Sri Lankan home cooks, with real-time captions in your language.
        </p>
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
