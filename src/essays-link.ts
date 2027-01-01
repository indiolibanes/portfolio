// The old hostname is still present in some Pages build environments.
// Never send visitors to the former parked homepage; preserve custom preview origins.
const configured = import.meta.env.PUBLIC_ESSAYS_URL || 'https://parallaxis.indiolibanes.dev/';
const origin = new URL(configured);
if (origin.hostname === 'essays.indiolibanes.dev') {
  origin.hostname = 'parallaxis.indiolibanes.dev';
  origin.protocol = 'https:';
}
export const essaysHref = origin.href;
