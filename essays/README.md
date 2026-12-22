# Essays

Editorial site for Kauê Alencar. React and TypeScript generate static HTML from Git-versioned Markdown. A small browser script handles theme preference and link copying. Articles, category links, and the archive work with JavaScript disabled.

## Local review

From `essays/`, use Node 24 and run:

```sh
npm ci
npm run typecheck
npm test
npm run build:preview
npm run preview
```

Open the loopback address printed by the server. The review output uses clearly marked synthetic entries from `fixtures/` alongside eligible articles. It omits drafts and discovery feeds, emits noindex and no-store headers, and writes to `preview-dist/`.

For an editorial draft, run `npm run build:drafts` and `npm run preview:drafts`. This distinct, loopback-only site includes drafts and synthetic content in `draft-dist/`. Keep real drafts on a local checkout or in a private authoring repository. GitHub contents, commit history and uploaded preview archives are separate disclosure surfaces. Never upload either review directory as a production artifact.

## Publishing a text

1. Create `content/<slug>.md`. Use the same lowercase kebab-case slug in the filename and front matter. Every saved update keeps the original slug and its `/textos/<slug>/` permalink. Titles, categories, and dates can change independently. An exceptional slug migration requires an explicit permanent redirect before retiring the old path.
2. Enter front matter and the article below it. Start Markdown sections at level 2, use Markdown links and reference lists, and use fenced code, GFM tables, footnotes, and KaTeX delimiters as needed. Headings receive unique fragment IDs. Use meaningful link text and descriptive image alternatives.
3. For images, add a local AVIF, WebP, PNG, JPEG, or GIF to `media/`. Reference it as `/media/file-name.ext`. Use flat, lowercase, hyphenated filenames. Only assets referenced by an emitted article enter that build. Use new filenames for updated media where existing URLs may be cached.
4. Review the draft locally. Set `draft: false` when ready, run checks, and submit the Markdown and its media through the normal PR. Build-time validation checks all metadata, including draft metadata. Publishing dates use the stated calendar day in UTC. They control the index sort but do not schedule publication.

Front matter example using placeholder values:

```yaml
---
title: "Article title"
slug: article-title
description: "A short, accurate description."
author: "Kauê Alencar"
published: 2026-12-16
updated: 2026-12-16
category: technology
tags: [example]
draft: true
language: pt-BR
subtitle: "Optional subtitle"
toc: true
cover:
  src: /media/article-cover.webp
  alt: "Describe the information conveyed by the image."
  width: 1200
  height: 630
---
```

Required fields are `title`, `slug`, `description`, `author`, `published`, `tags` (which may be `[]`), `draft`, and `language`. Optional fields are `updated`, `category`, `cover`, `subtitle`, `toc`, `translation`, and `canonical`. Omit the category for an uncategorized article. The six IDs are `technology`, `ai`, `culture`, `philosophy`, `aesthetics`, and `reflections`. Filters appear with at least three entries and two populated categories.

Use `language: en` for English. Set `translation` to the other article's slug in both files. When both are visible, this adds a language link and reciprocal `hreflang` declarations. Unrelated articles need no translation entry. For republished work with an external canonical original, set `canonical` to that HTTPS URL. The Essay retains its permalink and feed entry while the sitemap lists only canonical local articles. Cover images supply the optional social image and its alternative text.

The production command `npm run build` writes `dist/`, including HTML, RSS, sitemap, robots, headers, and fingerprinted assets. An empty site is valid and has an empty RSS channel. No editorial variables, service credentials, CMS or database are required.

## Editorial template

The look is one template, not per-essay styling. It borrows the portfolio's Studio mode (warm paper, brick and gold, an aubergine night theme) and is built from a few rules:

- **Category sign and accent.** Each category has one colour and one geometric sign (`src/sigils.tsx`, accents in `src/style.css`). A page takes both from its category, so a new essay needs no styling. An uncategorised essay gets the brick accent and a plain diamond. Colour is never the only cue: the category name always sits beside the sign.
- **Numbering.** Essays are numbered in publication order and shown as `◇ 01 / Culture`. A translation shares the number of its original.
- **Index.** One centred axis. The newest essay shows its cover whole (or its category sign when it has none). Each essay is listed once: a translation appears as a second-language link under it, and the featured essay is not repeated below.
- **Header.** Centred and symmetrical: sign between two rules, kicker, title, subtitle and a four-cell sheet (author, date, reading time, language). The language cell links to the translation. The cover follows the sheet, whole and at full strength, never behind text.
- **Opening.** A first paragraph set entirely in italics becomes a notice (a spoiler warning, for example). The next paragraph is the lede and takes the drop cap. Nothing in the Markdown changes for this.
- **Body.** Newsreader at about 66 characters a line and 1.72 line height. Paragraphs run on with a first-line indent, like a printed essay; a heading, list or quote restarts flush left. Level-two headings are numbered `01`, `02`, … and match the table of contents. `**bold**` takes the portfolio's marker highlight; `---` becomes a diamond rule.
- **Fonts.** Fraunces for display, Newsreader for text, Inter for small interface text and IBM Plex Mono for labels, all open-licensed and self-hosted (licences in `font-licenses.txt`).
- **Language gesture.** A page with a translation switches to it on a double click or double tap, as the portfolio does. A mouse double click only counts on empty ground, never on text, so selecting a word still works; a double tap counts on any inert area. The visible language link stays the primary route and the page works without JavaScript.
- **Motion.** The category sign is drawn once when a page opens, rows lift on hover and pages cross-fade. All of it is off under `prefers-reduced-motion`.

`fixtures/demo-modelo.md` shows every element in the review build (`npm run build:preview`).

## Verification

```sh
npm run typecheck
npm test
npm run build
npm run build:preview
npx playwright install chromium
npm run test:browser
```

Use `CHROMIUM_PATH` for an already available Chromium executable and `ESSAYS_EVIDENCE_DIR` to retain screenshots and lab metrics. The default runner uses Playwright's Chromium. The browser checks cover keyboard navigation, filter routes, language links, notes, responsive layout, CSP delivery, theme persistence, clipboard behavior and automated accessibility. The KaTeX override keeps both Markdown math dependencies on the patched release for [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7). See the [Cloudflare launch plan](./DEPLOYMENT.md) for infrastructure and launch checks.

## Future editorial tooling

A Private editor can be an authenticated Markdown authoring interface with private drafts, a preview using the same validator, and an explicit promotion step that opens a GitHub pull request for approved text. That preserves the Git publication model. It would need an authorization design for draft reads and writes, malicious Markdown and image validation, and a narrowly scoped GitHub integration. A CMS, scheduled publishing and public search can wait until the catalogue needs them.
