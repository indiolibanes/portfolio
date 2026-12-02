export const SITE = {
  title: 'Kauê Alencar | Creative Technologist & Scriptwriter',
  description:
    'Portfólio criativo de Kauê Alencar: roteiros, narrativas, interfaces, inteligência artificial e experiências digitais interativas.',
  url: 'https://indiolibanes.dev',
  ogImage: '/og-portfolio.jpg?v=20261121-domain',
  ogImageAlt: 'Sophia, raposa cósmica de óculos redondos e pata erguida junto ao rosto, em cartão azul-noite estrelado de Kauê Alencar: Escrita, sistemas e mundos possíveis; documentação, interfaces e experiências interativas.',
};

export const RSS = {
  path: '/rss.xml',
  title: 'Portfólio de Kauê Alencar — RSS',
};

export const PUBLIC_PAGES = {
  creative: {
    path: '/',
    title: SITE.title,
    description: 'Kauê Alencar, Creative Technologist & Scriptwriter: roteiros, pesquisa editorial, interfaces e experiências digitais com inteligência artificial.',
  },
  documentation: {
    path: '/modo-documentacao/',
    title: 'Modo Documental | Kauê Alencar',
    description: 'Escrita técnica, documentação, arquitetura da informação, pesquisa e organização do conhecimento.',
  },
  curiosidades: {
    path: '/curiosidades/',
    title: 'Curiosidades — Portfólio de Kauê Alencar',
    description: 'Pequenas curiosidades que não cabem em um currículo, mas ajudam a entender o tom deste portfólio: música, jogos, línguas, escrita e método.',
  },
  sophia: {
    path: '/sophia/',
    title: 'Sophia — Portfólio de Kauê Alencar',
    description: 'Sophia, uma pequena raposa associada à curiosidade, à sabedoria e aos espaços ainda incompletos deste portfólio.',
  },
  rhea: {
    path: '/rhea/',
    title: 'RHEA: Google Drive for MCP assistants, within one folder',
    description: 'RHEA is an open-source, self-hosted workspace that connects Google Drive to MCP-compatible assistants through one dedicated folder, with revocable grants and reviewed changes.',
  },
};

export function isCreativePath(pathname: string) {
  return pathname === '/' || pathname.replace(/\/$/, '') === '/modo-criativo';
}

export function isDocumentationPath(pathname: string) {
  const { path } = PUBLIC_PAGES.documentation;
  return pathname === path || pathname + '/' === path;
}

export const PORTFOLIO_PROJECTS = [
  { id: 'curadoria', track: 'documentation', index: '01', label: 'Tecnologia NIR' },
  { id: 'traducao', track: 'documentation', index: '02', label: 'Tradução' },
  { id: 'arquitetura', track: 'documentation', index: '03', label: 'Arquitetura' },
  { id: 'documentacao', track: 'documentation', index: '04', label: 'Documentação' },
  { id: 'voo-prismatico', track: 'creative', index: '✦', label: 'Voo Prismático' },
  { id: 'rhea', track: 'creative', index: '01', label: 'RHEA' },
  { id: 'reflexao', track: 'creative', index: '02', label: 'Reflexão' },
  { id: 'astrofisica', track: 'creative', index: '03', label: 'Astrophysics Application' },
] as const;

export const projectLandingPaths = Object.fromEntries(
  PORTFOLIO_PROJECTS.map(({ id, track }) => [id, track === 'creative' ? PUBLIC_PAGES.creative.path : PUBLIC_PAGES.documentation.path]),
);

export const PROFILE = {
  name: 'Kauê Alencar',
  shortName: 'Kauê',
  tagline: 'Escrita · Documentação · Experimentos interativos',
  linkedin: 'https://www.linkedin.com/in/alencarkaue/',
  whatsapp: 'https://wa.me/5547989105443',
  email: 'contact@indiolibanes.dev',
  resumePdf: '/curriculo-kaue-alencar.pdf'
};


export const SOCIALS = {
  handle: '@indiolibanes',
  github: 'https://github.com/indiolibanes',
  portfolioRepo: 'https://github.com/indiolibanes/portfolio',
  githubAvatar: '/assets/github-avatar.webp',
  lastfm: 'https://last.fm/user/kauealencar123',
  lastfmHandle: '@kauealencar123',

  // Preencha quando quiser expor os perfis públicos diretamente.
  appleMusic: 'https://music.apple.com/profile/indiolibanes',
  spotify: '',
};

export const MUSIC = {
  // O Last.fm fornece “agora tocando” / “ouvido recentemente”.
  // Adicione URLs públicas de playlists do Apple Music para exibir os players.
  publicPlaylists: [
    { name: "Plato's Likely Favorites Songs", url: 'https://music.apple.com/br/playlist/platos-likely-favorites-songs/pl.u-mJy88R0Cy0LmR1?ls' },
    { name: 'Reaching Horizons', url: 'https://music.apple.com/br/playlist/reaching-horizons/pl.u-JPAZZbqFE8NM15?ls' },
    { name: 'Beyond the Imagination', url: 'https://music.apple.com/br/playlist/beyond-the-imagination/pl.u-mJy88DRIy0LmR1?ls' },
    { name: 'Flow of Time', url: 'https://music.apple.com/br/playlist/flow-of-time/pl.u-mJy88g8sy0LmR1?ls' },
    { name: 'Open Letter to Superman', url: 'https://music.apple.com/br/playlist/open-letter-to-superman/pl.u-V9D77katENGKLJ?ls' },
    { name: 'Love Only Love', url: 'https://music.apple.com/br/playlist/love-only-love/pl.u-JPAZZ99IE8NM15?ls' },
  ] as Array<{
    name: string;
    url: string;
    artwork?: string;
    note?: string;
  }>,
};
