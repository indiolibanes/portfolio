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
