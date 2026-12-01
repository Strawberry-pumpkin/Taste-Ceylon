import { ClassRowCard } from "@/components/ClassRowCard";
import { getThisWeeksClasses } from "@/content/classes";
import { SectionHeader } from "./SectionHeader";

// TODO(i18n): strings go through the i18n layer once it exists.

/** Phones: stacked cards. Desk: 3 columns. */
export function ClassesThisWeek() {
  const classes = getThisWeeksClasses();

  return (
    <section
      aria-labelledby="classes-week-title"
      className="mt-10 desk:mt-14 desk:px-4"
    >
      <div className="mx-auto max-w-content">
        <SectionHeader
          id="classes-week-title"
          title="Live classes this week"
          seeAllHref="/classes"
          seeAllLabel="live classes"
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
