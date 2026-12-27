# Essays deployment plan

## Read-only infrastructure audit

On 16 December 2026, the account's Cloudflare configuration and public endpoints were inspected. No Cloudflare writes were made.

| Surface | Observed |
| --- | --- |
| Portfolio URL | `https://indiolibanes.dev/` sends a 302 to `/studio/`, which returned 200. Astro declares `https://indiolibanes.dev` as the canonical origin. |
| Portfolio Pages | Project `portfolio`, hosted at `kaue.pages.dev` and attached to `indiolibanes.dev`, connected to the portfolio repo on `main`. Repo root, `npm run build`, output `dist`. Production deploys and all branch previews were enabled. GitHub's portfolio workflow separately checks and builds the repo. |
| Related hosts | `room.indiolibanes.dev` is attached to the `indiolibanes-room` Worker. `praxis.indiolibanes.dev` points to the `praxis-workspace` Pages project. The Observatory is served within the portfolio. Horologiarius uses a separate zone. |
| Essays hostname | `essays.indiolibanes.dev` has a proxied CNAME to `indiolibanes-essays.dev`. HTTPS answered with Cloudflare HTTP 530. The account's Pages inventory and custom Worker domains had no Essays attachment. Confirm ownership and intended use of that existing record before replacing it. |
| Zone TLS | Full TLS mode, minimum TLS 1.0 and zone-wide Always Use HTTPS off. The portfolio responses included CSP and other headers from its existing build. Any HTTPS rule for Essays should be limited to that hostname. Zone-wide changes fall outside this launch. |

## Architecture

An independent Git-integrated Pages project can build the `essays/` package from the existing repository using Pages' monorepo support. The lockfile, HTML, client script, fonts, headers and release output are self-contained. The existing Pages pipeline stays at the repository root, with its own output and deploy configuration. Shared runtime components or deployment targets would couple editorial releases to the portfolio. The integration is a single existing Studio link with a staged switch.

Workers Static Assets is also suitable and Cloudflare recommends Workers Builds for new Git-connected projects. Pages was chosen for this release to reuse the account's established deployment model and its native static routes, custom 404 and headers. The output is compatible with a future Workers Static Assets move. Match directory-permalink normalization and 404 behavior if changing providers.

| New Pages project setting | Value |
| --- | --- |
| Git repository | `indiolibanes/portfolio` |
| Suggested project name | `indiolibanes-essays`, subject to availability |
| Root directory | `essays` |
| Build command | `npm run build` |
| Build output directory | `dist` relative to the application root |
| Node | 24 from the root and app `.node-version` files |
| Production branch | `main`, enable publication only at the approved launch |
| Build watch paths | Include `essays/*` with Pages' documented recursive wildcard matching. Confirm nested Markdown changes trigger and unrelated portfolio-only edits do not trigger Essays. |
| Browser previews | Use the local review build. If a managed hostname is needed later, protect the preview with Cloudflare Access before sharing and use a dedicated synthetic-only review output. Git branches on the production project should run the production build and never contain private drafts. |

### Exact variables

The Essays application requires **zero** Cloudflare environment variables and **zero** secrets. `SITE_URL`, `PORTFOLIO_URL`, `SITE_NAME`, `AUTHOR_NAME` and `DEFAULT_LOCALE` are fixed in `src/config.ts`. Pages can obtain Node 24 from `.node-version`; `NODE_VERSION=24` is only a fallback for a dashboard/runtime override.

The portfolio Pages project uses the public build variable **`PUBLIC_ESSAYS_URL=https://essays.indiolibanes.dev/`**. If omitted, the Creative Lab banner and the Studio link use that same URL.

## Authorized launch sequence

1. Verify the PR and the intended first production commit. Record the existing DNS target and prior portfolio deployment. Connect the independent Pages project in the verified account and use the build settings above. Point the host only after the approved production build and project are ready.
2. Review the existing Essays DNS record with the owner. In the new Pages project, add `essays.indiolibanes.dev` under Custom domains. Reconcile the existing proxied CNAME with the exact assigned `<project>.pages.dev` target in Cloudflare. Avoid duplicate records and keep other hostnames outside the change. Wait until the custom domain and edge certificate are active.
3. Check the HTTP-to-HTTPS path and scope any missing redirect to `essays.indiolibanes.dev`. If the `pages.dev` production origin should redirect, target only the exact assigned hostname and carry the path and query to the custom origin. Preview aliases need their own access policy.
4. Check the home response, a real article if present, a missing URL, HTTP and HTTPS behavior, sitemap and RSS MIME types, canonical and Open Graph URLs, and the expected preview exclusions. Check an explicit `/index.html` path and its clean route. Pages provides normalization for directory index URLs and serves the generated custom 404. The build ships site headers with a same-origin CSP for scripts, styles, fonts and images, no external script requests, immutable browser caching for hashed assets, and browser revalidation for document URLs. Check the deployed headers and cache behavior before using the portfolio link.
5. Verify that the Creative Lab banner and Studio link reach the live editorial index after the portfolio build. If a rollback is needed, restore the prior portfolio deployment and restore the approved DNS target if the launch changed it.

Official references: [Pages monorepos](https://developers.cloudflare.com/pages/configuration/monorepos/), [build watch paths](https://developers.cloudflare.com/pages/configuration/build-watch-paths/), [build image](https://developers.cloudflare.com/pages/configuration/build-image/), [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [headers](https://developers.cloudflare.com/pages/configuration/headers/), [serving and caching](https://developers.cloudflare.com/pages/configuration/serving-pages/), [preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/).

## Move to parallaxis.indiolibanes.dev

Do these in Cloudflare **before** merging the change of address, so no published link breaks.

1. In the Essays Pages project, add `parallaxis.indiolibanes.dev` under Custom domains and wait until it is active.
2. In the portfolio Pages project, if `PUBLIC_ESSAYS_URL` is set, change it to `https://parallaxis.indiolibanes.dev/`.
3. Merge, and check the home page, an article, the RSS feed and the sitemap on the new host.
4. No zone rule is needed. Keep `essays.indiolibanes.dev` attached to the same Pages project: `functions/_middleware.js` shows a parked page (`src/parked/`, built by `scripts/build-parked.mjs`) on its home and sends every other path to the new host with a 301.

RSS item identifiers change with the address, so feed readers may show existing essays as new once.
