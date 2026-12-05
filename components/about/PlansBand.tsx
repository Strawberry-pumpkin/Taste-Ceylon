import Link from "next/link";
import { PlanCards } from "@/components/plans/PlanCards";
import { getMessages } from "@/lib/i18n/server";
import { SectionIntro } from "./SectionIntro";

/** About: Free and Plus side by side, with a link to /plans. Static (no session). */
export async function PlansBand() {
  const t = (await getMessages()).about.plans;
  return (
    <section aria-labelledby="plans-title" className="mx-auto w-full max-w-content py-12 desk:py-20">
      <SectionIntro
        id="plans-title"
        title={t.title}
        intro={t.intro}
      />
      <div data-reveal className="mt-8 px-gutter">
        <PlanCards idPrefix="about-plan" />
        <Link
          href="/plans"
          className="mt-6 inline-flex h-13 items-center rounded-btn bg-leaf px-7 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep active:bg-leaf-deep"
        >
          {t.compare}
        </Link>
      </div>
    </section>
  );
}
