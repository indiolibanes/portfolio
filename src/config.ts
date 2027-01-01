import { CREATIVE_HOME, DOCUMENTATION_PATH, creativePageForPath } from './creative-navigation.mjs';

export const STUDIO_PATH = '/studio/';

export const SITE = {
  title: 'Kauê Alencar | Creative Technologist, Scriptwriter & Information Architect',
  description:
    'Portfólio de Kauê Alencar: desenvolvimento criativo, QA, interfaces e narrativa interativa, ao lado de documentação e gestão da informação.',
  url: 'https://indiolibanes.dev',
  ogImage: '/og-portfolio.jpg?v=20270101-astronaut',
  ogImageAlt: 'Cartão de Kauê Alencar com o logo do hipercubo, a Sophia tridimensional de astronauta num foguete perto de Saturno e os textos Creative Technologist, Scriptwriter & Information Architect, Technology · Language · Aesthetics.',
};

export const RSS = {
  path: '/rss.xml',
  title: 'Portfólio de Kauê Alencar — RSS',
};

export const PUBLIC_PAGES = {
  creative: {
    path: CREATIVE_HOME.path,
    title: SITE.title,
    description: CREATIVE_HOME.description,
  },
  documentation: {
    path: DOCUMENTATION_PATH,
    title: 'Documentação & Gestão da Informação | Kauê Alencar',
    description: 'Escrita técnica, documentação, arquitetura da informação, pesquisa e organização do conhecimento.',
  },
  curiosidades: {
    path: '/curiosities/',
    title: 'Curiosidades — Portfólio de Kauê Alencar',
    description: 'Pequenas curiosidades que não cabem em um currículo, mas ajudam a entender o tom deste portfólio: música, jogos, línguas, escrita e método.',
  },
  sophia: {
    path: '/sophia/',
    title: 'Sophia — Portfólio de Kauê Alencar',
    description: 'Sophia, uma pequena raposa associada à curiosidade, à sabedoria e aos espaços ainda incompletos deste portfólio.',
  },
  nir: {
    path: '/studio/nir/',
    title: 'Tecnologia NIR | Kauê Alencar',
    description: 'Como situar a estimativa do número kappa no processo kraft e explicar os limites de um protótipo didático.',
  },
  editorial: {
    path: '/studio/sistema-editorial/',
    title: 'Sistema editorial | Kauê Alencar',
    description: 'Como relacionar assunto, função e estado editorial para reencontrar notas, leituras e projetos no Obsidian.',
  },
  publishing: {
    path: '/studio/fluxo-de-publicacao/',
    title: 'Fluxo de publicação | Kauê Alencar',
    description: 'Da nota no Obsidian à publicação do portfólio, com revisão, histórico em Git, geração em Astro e recuperação.',
  },
  rhea: {
    path: '/olympus/',
    title: 'Olympus: organize your private digital libraries',
    description: 'Olympus is an open-source, self-hosted workspace to organize private, custom digital libraries across Google Drive, MEGA and Telegram, with optional AI assistant connections.',
  },
  praxis: {
    path: '/praxis/',
    title: 'Praxis: the tedious part is on me, the decisions stay yours',
    description: 'Praxis is an open-source assistant that takes over job applications, forms, paperwork, file conversions and professional email, and leaves only the decisions to you.',
  },
};

// Sophia photo-shoot loop for the creative profile card (see docs/profile-scenes.md).
// flashAt is the second of the loop where the shutter glints; the CSS flash fires then.
export const PROFILE_SCENE_VIDEO: null | { webm: string; mp4: string; poster: string; flashAt: number } = {
  webm: '/assets/profile-scenes/sophia-night-loop.webm',
  mp4: '/assets/profile-scenes/sophia-night-loop.mp4',
  poster: '/assets/profile-scenes/sophia-night-poster.webp',
  flashAt: 2.62,
};

// Recruiter entry points shown on the home: one door per kind of role.
export const PROFILE_TRACKS = [
  {
    id: 'documentation',
    eyebrow: 'α · Perfil documental',
    title: 'Documentação & gestão da informação',
    solves: 'Para vagas de documentação técnica, arquitetura da informação e gestão do conhecimento: transformo conhecimento disperso em algo que se encontra, se entende e se mantém.',
    skills: ['Escrita técnica', 'Arquitetura da informação', 'Curadoria e tradução', 'Wireframes e Figma'],
    cta: 'Ver o perfil documental',
    path: DOCUMENTATION_PATH,
  },
  {
    id: 'creative',
    eyebrow: 'γ · Perfil criativo',
    title: 'Desenvolvimento criativo & QA',
    solves: 'Para vagas de front-end criativo, motion, design de interação e QA: construo interfaces narrativas e as testo até que se comportem como prometem.',
    skills: ['Interfaces e motion', 'Three.js com IA', 'Narrativa interativa', 'QA e testes automatizados', 'Acessibilidade e performance', 'Wireframes e Figma'],
    cta: 'Ver o perfil criativo',
    path: '/creative/about/',
  },
] as const;

export function isCreativePath(pathname: string) {
  return Boolean(creativePageForPath(pathname));
}

export const PORTFOLIO_PROJECTS = [
  { id: 'curadoria', track: 'documentation', index: '01', label: 'Tecnologia NIR' },
  { id: 'traducao', track: 'documentation', index: '02', label: 'Tradução' },
  { id: 'arquitetura', track: 'documentation', index: '03', label: 'Arquitetura' },
  { id: 'documentacao', track: 'documentation', index: '04', label: 'Documentação' },
  { id: 'praxis-fluxo', track: 'documentation', index: '05', label: 'Praxis' },
  { id: 'rhea-acervo', track: 'documentation', index: '06', label: 'Olympus' },
  { id: 'voo-prismatico', track: 'creative', index: '✦', label: 'Sophia in Somnium' },
  { id: 'rhea', track: 'creative', index: '01', label: 'Olympus' },
  { id: 'praxis', track: 'creative', index: '02', label: 'Praxis' },
  { id: 'reflexao', track: 'creative', index: '03', label: 'Reflexão' },
  { id: 'astrofisica', track: 'creative', index: '04', label: 'Astrophysics Application' },
] as const;

export const PROFILE = {
  name: 'Kauê Alencar',
  shortName: 'Kauê',
  tagline: 'Escrita · Documentação · Experimentos interativos',
  linkedin: 'https://www.linkedin.com/in/alencarkaue/',
  whatsapp: 'https://wa.me/5555991389390',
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
