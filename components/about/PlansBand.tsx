import Link from "next/link";
import { PlanCards } from "@/components/plans/PlanCards";
import { GUEST_SCANS_PER_DAY } from "@/lib/pricing";
import { SectionIntro } from "./SectionIntro";

// TODO(i18n): strings go through the i18n layer once it exists.

/** About: Free and Plus side by side, with a link to /plans. Static (no session). */
export function PlansBand() {
  return (
    <section aria-labelledby="plans-title" className="mx-auto w-full max-w-content py-12 desk:py-20">
      <SectionIntro
        id="plans-title"
        title="Free to start, Plus when you cook a lot"
        intro={`Try the scanner without an account (${GUEST_SCANS_PER_DAY} scans a day), then sign up for free.`}
      />
      <div data-reveal className="mt-8 px-gutter">
        <PlanCards idPrefix="about-plan" />
        <Link
          href="/plans"
          className="mt-6 inline-flex h-13 items-center rounded-btn bg-leaf px-7 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep active:bg-leaf-deep"
        >
          Compare plans
        </Link>
      </div>
    </section>
  );
}
