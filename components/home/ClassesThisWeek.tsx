import { ClassRowCard } from "@/components/ClassRowCard";
import { getThisWeeksClasses } from "@/content/classes";
import { getMessages } from "@/lib/i18n/server";
import { SectionHeader } from "./SectionHeader";

/** Phones: stacked cards. Desk: 3 columns. */
export async function ClassesThisWeek() {
  const t = (await getMessages()).home;
  const classes = getThisWeeksClasses();

  return (
    <section
      aria-labelledby="classes-week-title"
      className="mt-10 desk:mt-14 desk:px-4"
    >
      <div className="mx-auto max-w-content">
        <SectionHeader
          id="classes-week-title"
          title={t.classesThisWeek}
          seeAllHref="/classes"
          seeAll={t.seeAll}
          seeAllLabel={t.seeAllClasses}
        />
        <ul data-reveal-group className="mt-3 grid gap-3 px-gutter desk:mt-4 desk:grid-cols-3 desk:gap-4 desk:px-0">
          {classes.map((c) => (
            <li key={c.id} className="min-w-0">
              <ClassRowCard liveClass={c} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
