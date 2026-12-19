// The essays site has its own host. Until PUBLIC_ESSAYS_URL confirms it in the build, links keep
// pointing at the existing collection, as essays/DEPLOYMENT.md describes.
export const ESSAYS_ORIGIN = 'https://essays.indiolibanes.dev/';
export const essaysHref = import.meta.env.PUBLIC_ESSAYS_URL === ESSAYS_ORIGIN ? ESSAYS_ORIGIN : 'https://horologiarius.com/';
