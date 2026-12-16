import type { ReactNode } from 'react';
import { articlePath, categories, categoryLabels, copy, displayDate, site } from './config.js';
import type { Category, Locale } from './config.js';
import type { Mode } from './content.js';
import type { Article } from './markdown.js';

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
  children: ReactNode;
};

function jsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function Page({
  mode, assets, title, description, canonical, article, alternate, locale = site.locale,
  indexing = true, children,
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
      <title>{metaTitle}</title>
      <meta name="description" content={metaDescription} />
      <link rel="stylesheet" href={assets.css} />
      <script src={assets.js} />
      {publicPage ? <>
        <link rel="canonical" href={canonical} />
        {alternate && <link rel="alternate" hrefLang={alternate.language}
          href={alternate.canonical || new URL(articlePath(alternate.slug), site.origin).href} />}
        {alternate && <link rel="alternate" hrefLang={locale} href={canonical} />}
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
          <a className="masthead-name" href="/">{site.name}</a>
          <div className="masthead-utilities">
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
    {article.category && <span>{categoryLabels[locale][article.category]}</span>}
    {article.demo && <span className="demo-marker">{labels.demo}</span>}
    {article.draft && <span className="demo-marker">{labels.draft}</span>}
  </>;
}

export function IndexPage({ articles, mode, category }: { articles: Article[]; mode: Mode; category?: Category }) {
  const locale = site.locale;
  const labels = copy[locale];
  const populated = categories.filter(key => articles.some(article => article.category === key));
  const showFilters = articles.length >= 3 && populated.length >= 2;
  const selected = category ? articles.filter(article => article.category === category) : articles;
  const featured = category ? undefined : selected[0];

  return <main id="main" tabIndex={-1} className="index-page">
    <div className="index-heading">
      <h1>{category ? categoryLabels[locale][category] : site.name}</h1>
      <p>{site.author}</p>
    </div>
    {mode === 'preview' && <p className="preview-notice">{labels.demoNotice}</p>}
    {featured && <section className="featured" aria-labelledby="featured-label">
      <div className="featured-meta">
        <h2 id="featured-label" className="eyebrow">{labels.latest}</h2>
        <PostDate date={featured.published} />
        <EntryLabel article={featured} locale={locale} />
      </div>
      <div className="featured-entry" lang={featured.language}>
        <h3><a href={articlePath(featured.slug)}>{featured.title}</a></h3>
        <p>{featured.description}</p>
        <span className="featured-link" aria-hidden="true">→</span>
      </div>
    </section>}
    <section className="archive" aria-labelledby="archive-title">
      <div className="archive-heading">
        <h2 id="archive-title">{labels.archive}</h2>
        {showFilters && <nav className="filters" aria-label={labels.filter}>
          <a href={category ? '/' : '#archive-title'} aria-current={!category ? 'page' : undefined}>{labels.all}</a>
          {populated.map(key => <a key={key} href={`/categorias/${key}/`}
            aria-current={key === category ? 'page' : undefined}>{categoryLabels[locale][key]}</a>)}
        </nav>}
      </div>
      {selected.length ? <ol className="entries">
        {selected.map(article => <li className="entry" key={article.slug}>
          <div className="entry-meta"><PostDate date={article.published} /><EntryLabel article={article} locale={locale} /></div>
          <div className="entry-copy" lang={article.language}>
            <h3><a href={articlePath(article.slug)}>{article.title}</a></h3>
            <p>{article.description}</p>
          </div>
          <span className="entry-arrow" aria-hidden="true">→</span>
        </li>)}
      </ol> : <p className="empty">{labels.empty}</p>}
    </section>
  </main>;
}

export function ArticlePage({ article, newer, older, alternate, mode }: {
  article: Article; newer?: Article; older?: Article; alternate?: Article; mode: Mode;
}) {
  const locale = article.language;
  const labels = copy[locale];
  const headings = article.headings.filter(heading => heading.depth <= 3);
  const showToc = headings.length > 0 && (article.toc ?? (headings.length >= 4 && article.minutes >= 5));
  const shareUrl = mode === 'production' ? new URL(articlePath(article.slug), site.origin).href : '';

  return <main id="main" tabIndex={-1} className="reading-page">
    <article>
      <header className="reading-header">
        <div className="reading-kicker"><a href="/">{labels.archive}</a><EntryLabel article={article} locale={locale} /></div>
        <h1>{article.title}</h1>
        {article.subtitle && <p className="subtitle">{article.subtitle}</p>}
        <div className="byline">
          <span>{article.author}</span>
          <PostDate date={article.published} locale={locale} />
          <span>{article.minutes} {labels.read}</span>
          {article.updated && <span>{labels.updated} <PostDate date={article.updated} locale={locale} /></span>}
          {alternate && <a href={articlePath(alternate.slug)} lang={alternate.language} hrefLang={alternate.language}>
            {alternate.language === 'en' ? 'English' : 'Português'}
          </a>}
        </div>
      </header>
      {article.cover && <figure className="cover"><img {...article.cover} /></figure>}
      <div className={`reading-grid${showToc ? ' with-toc' : ''}`}>
        {showToc && <nav className="toc" aria-label={labels.toc}>
          <h2 className="eyebrow">{labels.toc}</h2>
          <ul>{headings.map(heading => <li key={heading.id} data-level={heading.depth}>
            <a href={`#${heading.id}`}>{heading.label}</a>
          </li>)}</ul>
        </nav>}
        <div className="reading-copy">
          <div className="prose" dangerouslySetInnerHTML={{ __html: article.html }} />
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
      {[{ article: newer, label: labels.newer }, { article: older, label: labels.older }].map(({ article: neighbor, label }) =>
        neighbor && <a key={neighbor.slug} href={articlePath(neighbor.slug)}>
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
