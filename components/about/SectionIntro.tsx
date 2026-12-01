type SectionIntroProps = {
  id: string;
  title: string;
  intro: string;
};

/** About section heading: large title (h1 scale, h2 element) and a one-line intro. */
export function SectionIntro({ id, title, intro }: SectionIntroProps) {
  return (
    <div data-reveal className="px-gutter">
      <h2 id={id} className="text-h1 text-ink desk:text-h1-desk">
        {title}
      </h2>
      <p className="mt-2 max-w-(--hero-copy-max) text-base text-mute">{intro}</p>
    </div>
  );
}
