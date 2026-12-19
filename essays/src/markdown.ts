import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import { visit } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import type { Element, Root } from 'hast';
import type { Root as MarkdownRoot } from 'mdast';
import { copy } from './config.js';
import { mediaName } from './content.js';
import type { Source } from './content.js';

type Heading = { depth: number; id: string; label: string };

export async function renderMarkdown(source: Source) {
  const headings: Heading[] = [];
  const assets = new Set<string>();
  const ids = new Set<string>();
  const labels = copy[source.language];
  let words = 0;
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(() => (tree: MarkdownRoot) => {
      visit(tree, 'text', node => { words += node.value.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length ?? 0; });
    })
    .use(remarkRehype, {
      clobberPrefix: 'note-',
      footnoteLabel: labels.notes,
      footnoteBackContent: () => '←',
      footnoteBackLabel: (index: number) => `${labels.backToNote} ${index + 1}`,
    })
    .use(rehypeSanitize, { ...defaultSchema, clobberPrefix: '' })
    .use(() => (tree: Root) => {
      visit(tree, 'element', node => {
        if (/^h[1-6]$/.test(node.tagName) && node.properties.id !== 'footnote-label') {
          const depth = Math.max(2, Number(node.tagName.slice(-1)));
          const label = toString(node).trim();
          const base = 'sec-' + (label.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section');
          let id = base;
          for (let number = 2; ids.has(id); number++) id = `${base}-${number}`;
          ids.add(id);
          node.tagName = `h${depth}`;
          node.properties.id = id;
          headings.push({ depth, id, label });
        }
        if (node.tagName === 'img') {
          const { src, alt } = node.properties;
          if (typeof src !== 'string' || typeof alt !== 'string' || !alt.trim()) {
            throw new Error('Images require a local source and descriptive alt text');
          }
          assets.add(mediaName(src));
          node.properties.loading = 'lazy';
          node.properties.decoding = 'async';
        }
      });
    })
    .use(() => (tree: Root) => {
      // A first paragraph set entirely in italics is a notice (a spoiler warning, say). The
      // paragraph that opens the essay proper becomes the lede, which carries the drop cap.
      const blocks = tree.children.filter((node): node is Element => node.type === 'element');
      const paragraph = (node?: Element) => node?.tagName === 'p';
      const notice = (node: Element) => {
        const parts = node.children.filter(child => child.type !== 'text' || child.value.trim());
        return parts.length === 1 && parts[0].type === 'element' && parts[0].tagName === 'em';
      };
      let opening = blocks[0];
      if (paragraph(opening) && notice(opening)) {
        opening.properties.className = ['notice'];
        opening = blocks[1];
      }
      if (paragraph(opening)) opening.properties.className = ['lede'];
    })
    .use(rehypeKatex, { output: 'mathml', trust: false, strict: 'error', maxExpand: 1000, maxSize: 20 })
    .use(rehypeStringify);

  try {
    const result = await processor.process(source.body);
    if (result.messages.length) throw new Error(result.messages.map(message => message.reason).join('; '));
    return { html: String(result), headings, assets, minutes: Math.max(1, Math.ceil(words / 220)) };
  } catch (error) {
    throw new Error(`${source.file}: ${(error as Error).message}`, { cause: error });
  }
}

export type Article = Source & Awaited<ReturnType<typeof renderMarkdown>>;
