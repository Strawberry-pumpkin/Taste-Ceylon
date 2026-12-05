import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookIcon } from "@/components/layout/icons";
import { PolicyNav } from "@/components/legal/PolicyNav";
import {
  getPolicy,
  POLICY_SLUGS,
  type Block,
  type Inline,
  type Policy,
  type Rich,
} from "@/content/policies";
import { getLang, getMessages } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

// The page around a policy is translated; the policy text itself is English only.
// TODO(product): legal text needs a lawyer-reviewed translation per language before it can be
// shown in other languages. Until then, other languages see a note that the English text applies.

type Params = PageProps<"/[lang]/legal/[slug]">["params"];

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/[lang]/legal/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const policy = getPolicy(slug);
  if (!policy) return {};
  const t = (await getMessages()).legal.policies[policy.slug];
  return { title: t.title, description: t.summary };
}

export default function PolicyPage(props: PageProps<"/[lang]/legal/[slug]">) {
  return (
    <main className="mx-auto w-full min-w-0 max-w-content flex-1 px-gutter pb-12 pt-6 desk:pb-14">
      <Suspense fallback={null}>
        <PolicyDetail params={props.params} />
      </Suspense>
    </main>
  );
}

async function PolicyDetail({ params }: { params: Params }) {
  const { slug } = await params;
  const policy = getPolicy(slug);
  if (!policy) notFound();
  const t = (await getMessages()).legal;

  return (
    <>
      <h1 className="text-h1 desk:text-h1-desk">{t.policies[policy.slug].title}</h1>
      <div className="mt-5 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 desk:mt-8 desk:grid-cols-[var(--legal-nav-w)_minmax(0,1fr)] desk:items-start desk:gap-12">
        <PolicyNav current={policy.slug} />
        <PolicyArticle policy={policy} />
      </div>
    </>
  );
}

async function PolicyArticle({ policy }: { policy: Policy }) {
  const [lang, messages] = await Promise.all([getLang(), getMessages()]);
  const t = messages.legal;
  const updated = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(policy.updated.iso),
  );
  return (
    <article className="min-w-0 max-w-legal text-base leading-prose">
      <p className="text-sm text-mute">{t.policies[policy.slug].summary}</p>
      <p className="mt-1 text-cap text-mute">
        {rich(t.lastUpdated, {
          date: <time dateTime={policy.updated.iso}>{updated}</time>,
        })}
      </p>

      {policy.isSample ? (
        <div
          role="note"
          className="mt-4 flex items-start gap-2.5 rounded-r1 border border-note-line bg-note px-3.5 py-3 text-sm text-note-ink"
        >
          <BookIcon className="mt-0.5 size-4.5 shrink-0" />
          <span>{t.sampleNote}</span>
        </div>
      ) : null}

      {lang !== "en" ? (
        <p role="note" className="mt-4 rounded-r1 border border-line bg-card px-3.5 py-3 text-sm text-ink">
          {t.englishOnly}
        </p>
      ) : null}

      {/* English only for now (see the TODO at the top). */}
      <div lang="en" dir="ltr">
      {policy.sections.map((section) => (
        <section key={section.id} data-reveal aria-labelledby={section.id}>
          <h2 id={section.id} className="mb-2 mt-7 scroll-mt-6 text-h2 desk:scroll-mt-28">
            {section.heading}
          </h2>
          {section.body.map((block, i) => (
            <BlockView key={i} block={block} />
          ))}
        </section>
      ))}
      </div>

      <p className="mt-8 text-sm text-mute">
        {rich(t.questions, {
          email: (
            <a href={`mailto:${policy.contactEmail}`} className={linkClass}>
              {policy.contactEmail}
            </a>
          ),
        })}
      </p>
    </article>
  );
}

const linkClass =
  "break-words font-semibold text-leaf underline underline-offset-2 hover:no-underline";

function BlockView({ block }: { block: Block }) {
  if (typeof block === "object" && "list" in block) {
    return (
      <ul className="mt-3 list-disc space-y-1.5 ps-5 marker:text-mute first:mt-0">
        {block.list.map((item, i) => (
          <li key={i}>
            <RichText value={item} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <p className="mt-3 first:mt-0">
      <RichText value={block} />
    </p>
  );
}

function RichText({ value }: { value: Rich }) {
  if (typeof value === "string") return value;
  return value.map((part, i) => <InlineView key={i} part={part} />);
}

function InlineView({ part }: { part: Inline }) {
  if (typeof part === "string") return part;
  return part.href.startsWith("/") ? (
    <Link href={part.href} className={linkClass}>
      {part.text}
    </Link>
  ) : (
    <a href={part.href} className={linkClass}>
      {part.text}
    </a>
  );
}
