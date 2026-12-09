import { Fragment, type ReactNode } from "react";

type Renderer = ReactNode | ((children: ReactNode) => ReactNode);

/**
 * Turns a dictionary string with simple tags into React nodes, so translations can move bold
 * words, links and icons around inside a sentence:
 *
 *   rich("Choose <b>Add</b>, then <share/>", { b: (c) => <strong>{c}</strong>, share: <Icon /> })
 *
 * Tags don't nest. Unknown tags render their text only.
 */
export function rich(template: string, tags: Record<string, Renderer>): ReactNode {
  const parts: ReactNode[] = [];
  const pattern = /<(\w+)\/>|<(\w+)>(.*?)<\/\2>/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(template))) {
    if (match.index > last) parts.push(template.slice(last, match.index));
    const name = match[1] ?? match[2];
    const inner = match[3] ?? null;
    const render = tags[name];
    const node = typeof render === "function" ? render(inner) : (render ?? inner);
    parts.push(<Fragment key={parts.length}>{node}</Fragment>);
    last = pattern.lastIndex;
  }
  if (last < template.length) parts.push(template.slice(last));
  return parts;
}
