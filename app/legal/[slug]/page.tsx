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

// TODO(i18n): page strings and policy text go through the i18n layer once it exists.

type Params = PageProps<"/legal/[slug]">["params"];

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const policy = getPolicy(slug);
  return policy ? { title: `${policy.title} | Rasa`, description: policy.summary } : {};
}

export default function PolicyPage(props: PageProps<"/legal/[slug]">) {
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

  return (
    <>
      <h1 className="text-h1 desk:text-h1-desk">{policy.title}</h1>
      <div className="mt-5 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 desk:mt-8 desk:grid-cols-[var(--legal-nav-w)_minmax(0,1fr)] desk:items-start desk:gap-12">
        <PolicyNav current={policy.slug} />
        <PolicyArticle policy={policy} />
      </div>
    </>
  );
}

function PolicyArticle({ policy }: { policy: Policy }) {
  return (
    <article className="min-w-0 max-w-legal text-base leading-prose">
      <p className="text-sm text-mute">{policy.summary}</p>
      <p className="mt-1 text-cap text-mute">
        Last updated <time dateTime={policy.updated.iso}>{policy.updated.label}</time>
      </p>

      {policy.isSample ? (
        <div
          role="note"
          className="mt-4 flex items-start gap-2.5 rounded-r1 border border-note-line bg-note px-3.5 py-3 text-sm text-note-ink"
        >
          <BookIcon className="mt-0.5 size-4.5 shrink-0" />
          <span>Sample policy written for this prototype. Have a qualified lawyer review it before launch.</span>
        </div>
      ) : null}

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

      <p className="mt-8 text-sm text-mute">
        Questions about this policy? Write to{" "}
        <a href={`mailto:${policy.contactEmail}`} className={linkClass}>
          {policy.contactEmail}
        </a>
        .
      </p>
    </article>
  );
}

const linkClass =
  "break-words font-semibold text-leaf underline underline-offset-2 hover:no-underline";

function BlockView({ block }: { block: Block }) {
  if (typeof block === "object" && "list" in block) {
    return (
      <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-mute first:mt-0">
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
