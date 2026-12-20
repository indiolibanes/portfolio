import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { categories, locales, site } from './config.js';
import type { Category, Locale } from './config.js';

export type Mode = 'production' | 'preview' | 'drafts';

export type Metadata = {
  title: string;
  slug: string;
  description: string;
  author: string;
  published: string;
  updated?: string;
  category?: Category;
  tags: string[];
  cover?: { src: string; alt: string; width: number; height: number; credit?: string; source?: string };
  draft: boolean;
  language: Locale;
  canonical?: string;
  subtitle?: string;
  toc?: boolean;
  translation?: string;
};

export type Source = Metadata & { body: string; file: string; demo: boolean };

const required = ['title', 'slug', 'description', 'author', 'published', 'tags', 'draft', 'language'];
const optional = ['updated', 'category', 'cover', 'canonical', 'subtitle', 'toc', 'translation'];
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const assetPattern = /^\/media\/[a-z0-9]+(?:[-_][a-z0-9]+)*\.(?:avif|webp|png|jpe?g|gif)$/;

function string(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new Error(`${field} must be non-empty single-line text`);
  }
  return value.trim();
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a YAML mapping');
  return value as Record<string, unknown>;
}

function boolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`${field} must be a boolean`);
  return value;
}

function validDate(value: unknown, field: string) {
  const text = string(value, field);
  const date = new Date(text);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== text) {
    throw new Error(`${field} must be a valid YYYY-MM-DD date`);
  }
  return text;
}

export function mediaName(source: string) {
  if (!assetPattern.test(source)) throw new Error('Images must point to a supported local file under /media/');
  return source.slice('/media/'.length);
}

function validateCover(value: unknown) {
  const data = record(value);
  const keys = Object.keys(data).sort().join(',');
  if (keys !== 'alt,height,src,width' && keys !== 'alt,credit,height,source,src,width') {
    throw new Error('cover must contain src, alt, width and height, with optional credit and source together');
  }
  const src = string(data.src, 'cover.src');
  mediaName(src);
  const { width, height } = data;
  if (typeof width !== 'number' || typeof height !== 'number' ||
      !Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
    throw new Error('Cover dimensions must be positive integers');
  }
  const image = { src, alt: string(data.alt, 'cover.alt'), width, height };
  if (data.credit === undefined) return image;
  const source = new URL(string(data.source, 'cover.source'));
  if (source.protocol !== 'https:' || source.username || source.password) {
    throw new Error('cover.source must be an absolute HTTPS URL without credentials');
  }
  return { ...image, credit: string(data.credit, 'cover.credit'), source: source.href };
}

export function parseSource(file: string, raw: string, demo = false): Source {
  try {
    const document = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
    if (!document?.[2].trim()) throw new Error('Expected YAML front matter followed by Markdown');
    const data = record(parse(document[1], { maxAliasCount: 0 }));
    const unknown = Object.keys(data).filter(key => !required.includes(key) && !optional.includes(key));
    const missing = required.filter(key => !Object.hasOwn(data, key));
    if (unknown.length || missing.length) throw new Error(`Unknown fields [${unknown}], missing fields [${missing}]`);

    const slug = string(data.slug, 'slug');
    if (!slugPattern.test(slug) || file !== `${slug}.md`) throw new Error('slug must match the lowercase kebab-case filename');
    if (slug.startsWith('demo-') !== demo) throw new Error('The demo- prefix is reserved for fixtures');
    const author = string(data.author, 'author');
    if (demo && author === site.author) throw new Error('Demonstrations require a synthetic byline');
    const language = string(data.language, 'language') as Locale;
    if (!locales.includes(language)) throw new Error('language must be pt-BR or en');
    const category = data.category == null ? undefined : string(data.category, 'category') as Category;
    if (category && !categories.includes(category)) throw new Error('Unknown category');
    if (!Array.isArray(data.tags)) throw new Error('tags must be a list');
    const tags = data.tags.map(tag => string(tag, 'tag'));
    if (new Set(tags).size !== tags.length) throw new Error('tags must be unique');
    const published = validDate(data.published, 'published');
    const updated = data.updated === undefined ? undefined : validDate(data.updated, 'updated');
    if (updated && updated < published) throw new Error('updated precedes published');

    let canonical: string | undefined;
    if (data.canonical !== undefined) {
      const url = new URL(string(data.canonical, 'canonical'));
      if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.search) {
        throw new Error('canonical must be an absolute HTTPS URL without credentials, query or fragment');
      }
      canonical = url.href;
    }

    return {
      file, demo, slug, author, language, category, tags, published, updated, canonical,
      title: string(data.title, 'title'), description: string(data.description, 'description'),
      draft: boolean(data.draft, 'draft'), body: document[2],
      subtitle: data.subtitle === undefined ? undefined : string(data.subtitle, 'subtitle'),
      toc: data.toc === undefined ? undefined : boolean(data.toc, 'toc'),
      cover: data.cover === undefined ? undefined : validateCover(data.cover),
      translation: data.translation === undefined ? undefined : string(data.translation, 'translation'),
    };
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
}

async function readSources(directory: string, demo: boolean) {
  const entries = await readdir(directory, { withFileTypes: true });
  return Promise.all(entries.filter(file => file.name.endsWith('.md')).map(async file => {
    if (!file.isFile()) throw new Error(`${file.name}: expected a regular Markdown file`);
    return parseSource(file.name, await readFile(join(directory, file.name), 'utf8'), demo);
  }));
}

export async function loadSources(root: string, mode: Mode) {
  const sources = await readSources(join(root, 'content'), false);
  if (mode !== 'production') sources.push(...await readSources(join(root, 'fixtures'), true));
  const indexed = new Map(sources.map(source => [source.slug, source]));
  if (indexed.size !== sources.length) throw new Error('Duplicate publication slug');
  for (const source of sources) {
    if (!source.translation) continue;
    const translation = indexed.get(source.translation);
    if (!translation || source.language === translation.language || source.demo !== translation.demo ||
        translation.translation !== source.slug) {
      throw new Error(`${source.file}: translation must point to a reciprocal publication in the other language`);
    }
  }
  return sources.sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));
}
