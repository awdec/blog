import type { MarkdownHeading } from 'astro';

export interface TocItem {
  depth: number;
  slug: string;
  text: string;
  children: TocItem[];
}

export function buildToc(headings: MarkdownHeading[]): TocItem[] {
  const roots: TocItem[] = [];
  for (const heading of headings) {
    if (heading.depth !== 2 && heading.depth !== 3) continue;
    const item: TocItem = {
      depth: heading.depth,
      slug: heading.slug,
      text: heading.text,
      children: [],
    };
    if (heading.depth === 3 && roots.length > 0) {
      roots[roots.length - 1].children.push(item);
    } else {
      roots.push(item);
    }
  }
  return roots;
}
