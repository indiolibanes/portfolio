import type { ReactNode } from 'react';
import { articlePath, categories, categoryLabels, copy, displayDate, homePath, languageNames, site } from './config.js';
import type { Category, Locale } from './config.js';
import type { Mode } from './content.js';
import type { Article } from './markdown.js';
import { ParallaxMark } from './parallax.js';
import { Sigil } from './sigils.js';

export type Assets = { css: string; js: string };
type PageProps = {
  mode: Mode;
  assets: Assets;
  locale?: Locale;
  title?: string;
  description?: string;
  canonical?: string;
  article?: Article;
  alternate?: Article;
  indexing?: boolean;
  // The same page in the other language, for pages that are not articles.
  translation?: Locale;
  children: ReactNode;
};

function jsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

const pad = (value: number) => String(value).padStart(2, '0');

// Essays are numbered in publication order. A translation shares the number of its original.
export function numbering(articles: Article[]) {
  const numbers = new Map<string, number>();
  const ordered = [...articles].sort((a, b) => a.published.localeCompare(b.published) || a.slug.localeCompare(b.slug));
  let next = 1;
  for (const article of ordered) {
    if (numbers.has(article.slug)) continue;
    numbers.set(article.slug, next);
    if (article.translation) numbers.set(article.translation, next);
    next++;
  }
  return numbers;
}

export function Page({
  mode, assets, title, description, canonical, article, alternate, locale = site.locale,
  indexing = true, translation, children,
}: PageProps) {
  const labels = copy[locale];
  const publicPage = mode === 'production' && indexing;
  const metaTitle = title ? `${title} · ${site.name}` : `${site.name} — ${site.author}`;
  const metaDescription = description || labels.description;
  const cover = article?.cover;
  const image = cover && new URL(cover.src, site.origin).href;
  const structured = article && canonical ? {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: article.title,
    description: metaDescription, url: canonical, mainEntityOfPage: canonical,
    inLanguage: article.language, datePublished: article.published, dateModified: article.updated,
    author: {
      '@type': 'Person', name: article.author,
      ...(article.author === site.author ? { url: site.portfolio } : {}),
    },
    articleSection: article.category && categoryLabels[locale][article.category],
    keywords: article.tags.length ? article.tags : undefined,
    image,
  } : {
    '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.origin,
    description: metaDescription, inLanguage: locale,
    author: { '@type': 'Person', name: site.author, url: site.portfolio },
  };

  return <html lang={locale}>
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="color-scheme" content="light dark" />
      <meta name="theme-color" content="#f7edda" media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content="#0d1a16" media="(prefers-color-scheme: dark)" />
      <title>{metaTitle}</title>
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <meta name="description" content={metaDescription} />
      <link rel="stylesheet" href={assets.css} />
      <script src={assets.js} />
      {publicPage ? <>
        <link rel="canonical" href={canonical} />
        {alternate && <link rel="alternate" hrefLang={alternate.language}
          href={alternate.canonical || new URL(articlePath(alternate.slug), site.origin).href} />}
        {alternate && <link rel="alternate" hrefLang={locale} href={canonical} />}
        {translation && <link rel="alternate" hrefLang={translation} href={new URL(homePath(translation), site.origin).href} />}
        {translation && <link rel="alternate" hrefLang={locale} href={canonical} />}
        <link rel="alternate" type="application/rss+xml" title={site.name} href="/rss.xml" />
        <meta property="og:type" content={article ? 'article' : 'website'} />
        <meta property="og:site_name" content={site.name} />
        <meta property="og:title" content={title || metaTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:url" content={canonical} />
        <meta property="og:locale" content={locale === 'en' ? 'en_US' : 'pt_BR'} />
        {alternate && <meta property="og:locale:alternate" content={locale === 'en' ? 'pt_BR' : 'en_US'} />}
        {image && <meta property="og:image" content={image} />}
        {cover && <>
          <meta property="og:image:alt" content={cover.alt} />
          <meta property="og:image:width" content={String(cover.width)} />
          <meta property="og:image:height" content={String(cover.height)} />
        </>}
        {article && <>
          <meta name="author" content={article.author} />
          <meta property="article:published_time" content={article.published} />
          {article.updated && <meta property="article:modified_time" content={article.updated} />}
          {article.category && <meta property="article:section" content={categoryLabels[locale][article.category]} />}
          {article.tags.map(tag => <meta key={tag} property="article:tag" content={tag} />)}
        </>}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      </> : <meta name="robots" content="noindex, nofollow, noarchive" />}
    </head>
    <body>
      <a className="skip-link" href="#main">{labels.skip}</a>
      <div className="shell">
        <header className="masthead">
          <a className="masthead-name" href={homePath(locale)}><ParallaxMark className="parallax-small" />{site.name}</a>
          <div className="masthead-utilities">
            {translation && <a data-translation href={homePath(translation)} lang={translation} hrefLang={translation}
              title={labels.switchHint}>{languageNames[translation]}</a>}
            <a href={site.portfolio}>{labels.portfolio} <span className="external-arrow" aria-hidden="true"></span></a>
            <label className="theme" data-theme-control hidden>
              <span>{labels.theme}</span>
              <select data-theme-select defaultValue="system">
                <option value="system">{labels.system}</option>
                <option value="light">{labels.light}</option>
                <option value="dark">{labels.dark}</option>
              </select>
            </label>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <span>{site.author}</span>
          <nav aria-label={labels.index}>
            {mode === 'production' && <a href="/rss.xml">RSS</a>}
            <a href={site.portfolio}>{labels.portfolio} <span className="external-arrow" aria-hidden="true"></span></a>
          </nav>
        </footer>
      </div>
    </body>
  </html>;
}


function PostDate({ date, locale = site.locale }: { date: string; locale?: Locale }) {
  return <time dateTime={date}>{displayDate(date, locale)}</time>;
}

function EntryLabel({ article, locale }: { article: Article; locale: Locale }) {
  const labels = copy[locale];
  return <>
    {article.category && <span className="entry-category">{categoryLabels[locale][article.category]}</span>}
    {article.demo && <span className="demo-marker">{labels.demo}</span>}
    {article.draft && <span className="demo-marker">{labels.draft}</span>}
  </>;
}

// A work is one essay in all its languages. The index lists works, so a translation never
// appears as a second essay. The language of the index leads when it exists.
function works(articles: Article[], locale: Locale) {
  const seen = new Set<string>();
  return articles.flatMap(article => {
    if (seen.has(article.slug)) return [];
    const other = articles.find(candidate => candidate.slug === article.translation);
    const [main, alternate] = other && other.language === locale ? [other, article] : [article, other];
    seen.add(main.slug);
    if (alternate) seen.add(alternate.slug);
    return [{ main, alternate }];
  });
}

function AlsoIn({ article }: { article?: Article }) {
  if (!article) return null;
  return <p className="also">
    <span className="lang-tag" aria-hidden="true">{article.language.toUpperCase()}</span>
    <a href={articlePath(article.slug)} lang={article.language} hrefLang={article.language}>{article.title}</a>
  </p>;
}

export function IndexPage({ articles, mode, category, locale = site.locale }: {
  articles: Article[]; mode: Mode; category?: Category; locale?: Locale;
}) {
  const labels = copy[locale];
  const numbers = numbering(articles);
  const populated = categories.filter(key => articles.some(article => article.category === key));
  // Category pages exist in the site's own language only.
  const showFilters = locale === site.locale && articles.length >= 3 && populated.length >= 2;
  const all = works(articles, locale);
  const selected = category ? all.filter(work => work.main.category === category) : all;
  const featured = category ? undefined : selected[0];
  // The featured essay is not repeated below; with nothing else to list, the index steps aside.
  const listed = featured ? selected.slice(1) : selected;
  const number = (article: Article) => pad(numbers.get(article.slug) ?? 0);

  return <main id="main" tabIndex={-1} className="index-page">
    <div className="index-heading">
      {!category && <ParallaxMark className="parallax-hero" />}
      <p className="kicker"><span className="kicker-mark" aria-hidden="true"></span>{category ? labels.archive : labels.subject}</p>
      <h1 className={category ? undefined : 'wordmark'}>{category ? categoryLabels[locale][category] : site.name}</h1>
      {category ? <span data-category={category}><Sigil category={category} className="sigil-hero" /></span> : <>
        <p className="lede-main">{labels.lede}</p>
        <p className="lede-note">{labels.ledeNote}</p>
        <p className="definition"><dfn>{labels.term}</dfn>{labels.definition}</p>
      </>}
    </div>
    {mode === 'preview' && <p className="preview-notice">{labels.demoNotice}</p>}
    {featured && <section className="featured" data-category={featured.main.category} aria-labelledby="featured-label">
      <div className="section-rule">
        <h2 id="featured-label" className="eyebrow">{labels.latest}</h2>
      </div>
      <div className="featured-card">
        {featured.main.cover
          ? <img className="featured-art" src={featured.main.cover.src} alt={featured.main.cover.alt}
              width={featured.main.cover.width} height={featured.main.cover.height} fetchPriority="high" />
          : <div className="featured-sigil" aria-hidden="true">
              <Sigil category={featured.main.category} className="sigil-feature" />
            </div>}
        <div className="featured-meta">
          <span aria-hidden="true">{number(featured.main)}</span>
          <EntryLabel article={featured.main} locale={locale} />
          <PostDate date={featured.main.published} locale={locale} />
          <span>{featured.main.minutes} {labels.read}</span>
        </div>
        <div className="featured-entry" lang={featured.main.language}>
          <h3><a href={articlePath(featured.main.slug)}>{featured.main.title}</a></h3>
          <p>{featured.main.description}</p>
        </div>
        <AlsoIn article={featured.alternate} />
      </div>
    </section>}
    {(listed.length > 0 || showFilters || !featured) && <section className="archive" aria-labelledby="archive-title">
      <div className="section-rule">
        <h2 id="archive-title">{labels.more}</h2>
      </div>
      {showFilters && <nav className="filters" aria-label={labels.filter}>
        <a href={category ? '/' : '#archive-title'} aria-current={!category ? 'page' : undefined}>{labels.all}</a>
        {populated.map(key => <a key={key} data-category={key} href={`/categorias/${key}/`}
          aria-current={key === category ? 'page' : undefined}><Sigil category={key} />{categoryLabels[locale][key]}</a>)}
      </nav>}
      {listed.length ? <ol className="entries">
        {listed.map(({ main: article, alternate }) => <li className="entry" data-category={article.category} key={article.slug}>
          <div className="entry-meta">
            <div className="entry-id" aria-hidden="true">
              <span className="entry-number">{number(article)}</span>
              <Sigil category={article.category} className="sigil-entry" />
            </div>
            <PostDate date={article.published} locale={locale} />
            <EntryLabel article={article} locale={locale} />
            {article.language !== locale && <span className="lang-tag" lang={article.language}>{article.language.toUpperCase()}</span>}
          </div>
          <div className="entry-copy">
            <div lang={article.language}>
              <h3><a href={articlePath(article.slug)}>{article.title}</a></h3>
              <p>{article.description}</p>
            </div>
            <AlsoIn article={alternate} />
          </div>
          <span className="entry-arrow" aria-hidden="true">→</span>
        </li>)}
      </ol> : !featured && <p className="empty">{labels.empty}</p>}
    </section>}
  </main>;
}

export function ArticlePage({ article, newer, older, alternate, mode, number }: {
  article: Article; newer?: Article; older?: Article; alternate?: Article; mode: Mode; number: number;
}) {
  const locale = article.language;
  const labels = copy[locale];
  const headings = article.headings.filter(heading => heading.depth <= 3);
  const showToc = headings.length > 0 && (article.toc ?? (headings.length >= 4 && article.minutes >= 5));
  const shareUrl = mode === 'production' ? new URL(articlePath(article.slug), site.origin).href : '';
  // Portuguese is always listed first, so the pair keeps one order on both pages.
  const versions = (alternate ? [article, alternate] : [article]).sort((a, b) => +(a.language === 'en') - +(b.language === 'en'));

  return <main id="main" tabIndex={-1} className="reading-page" data-category={article.category}>
    <article>
      <nav className="crumb" aria-label={labels.back}><a href={homePath(locale)}>{labels.archive}</a></nav>
      <header className="reading-header">
        <div className="ornament" aria-hidden="true">
          <span className="ornament-rule"></span>
          <Sigil category={article.category} className="sigil-title" />
          <span className="ornament-rule"></span>
        </div>
        <p className="reading-kicker">
          <span className="kicker">
            <span className="kicker-mark" aria-hidden="true"></span>
            <span className="kicker-index">{pad(number)}</span>
            {article.category && <span>{categoryLabels[locale][article.category]}</span>}
          </span>
          {article.demo && <span className="demo-marker">{labels.demo}</span>}
          {article.draft && <span className="demo-marker">{labels.draft}</span>}
        </p>
        <h1>{article.title}</h1>
        {article.subtitle && <p className="subtitle">{article.subtitle}</p>}
        <dl className="ficha">
          <div><dt>{labels.author}</dt><dd>{article.author}</dd></div>
          <div>
            <dt>{labels.published}</dt>
            <dd>
              <PostDate date={article.published} locale={locale} />
              {article.updated && <small>{labels.updated} <PostDate date={article.updated} locale={locale} /></small>}
            </dd>
          </div>
          <div><dt>{labels.length}</dt><dd>{article.minutes} {labels.read}</dd></div>
          <div>
            <dt>{labels.language}</dt>
            <dd className="ficha-language">
              {versions.flatMap((version, position) => {
                const item = version.slug === article.slug
                  ? <span key={version.slug} lang={version.language} aria-current="true">{languageNames[version.language]}</span>
                  : <a key={version.slug} data-translation href={articlePath(version.slug)} lang={version.language}
                    hrefLang={version.language} title={labels.switchHint}>{languageNames[version.language]}</a>;
                return position ? [<i key={`sep-${position}`} aria-hidden="true">/</i>, item] : [item];
              })}
            </dd>
          </div>
        </dl>
      </header>
      {article.cover && <figure className="cover-figure">
        <img className="cover" src={article.cover.src} alt={article.cover.alt}
          width={article.cover.width} height={article.cover.height} fetchPriority="high" />
        {article.cover.credit && <figcaption className="cover-credit">
          <a href={article.cover.source}>{article.cover.credit}</a>
        </figcaption>}
      </figure>}
      <div className={`reading-grid${showToc ? ' with-toc' : ''}`}>
        {showToc && <nav className="toc" aria-label={labels.toc}>
          <h2 className="eyebrow">{labels.toc}</h2>
          <ul>{headings.map(heading => <li key={heading.id} data-level={heading.depth}>
            <a href={`#${heading.id}`}>{heading.label}</a>
          </li>)}</ul>
        </nav>}
        <div className="reading-copy">
          <div className="prose" dangerouslySetInnerHTML={{ __html: article.html }} />
          <div className="fleuron" aria-hidden="true"><span></span><i></i><span></span></div>
          <div className="share" data-share hidden>
            <button type="button" data-copy={shareUrl} data-copied={labels.copied} data-copy-error={labels.copyError}>
              {labels.share}
            </button>
            <span role="status" data-copy-status></span>
            <input aria-label={labels.share} data-copy-fallback readOnly hidden />
          </div>
        </div>
      </div>
    </article>
    {(newer || older) && <nav className="article-nav" aria-label={labels.navigation}>
      {[{ article: newer, label: labels.newer, side: 'newer' }, { article: older, label: labels.older, side: 'older' }].map(({ article: neighbor, label, side }) =>
        neighbor && <a key={neighbor.slug} data-side={side} href={articlePath(neighbor.slug)}>
          <span className="eyebrow">{label}</span><span lang={neighbor.language}>{neighbor.title}</span>
        </a>
      )}
    </nav>}
  </main>;
}

export function MissingPage() {
  const labels = copy[site.locale];
  return <main id="main" tabIndex={-1} className="missing"><h1>{labels.missing}</h1><a href="/">{labels.home}</a></main>;
}
