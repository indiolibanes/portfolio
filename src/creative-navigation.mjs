// Order, static routes and legacy fragments for γ. Documentação and Volume
// share a continuous page without the Creative-only music section.
export const CREATIVE_SECTIONS = Object.freeze([
  { id: 'sobre', label: 'Sobre', path: '/creative/about/', description: 'Conheça Kauê Alencar, sua trajetória entre tecnologia, linguagem e estética e o trabalho que desenvolve com Sophia e RHEA.' },
  { id: 'lab', label: 'Laboratório', path: '/creative/lab/', description: 'Explore Sophia in Somnium, Olympus e Reflexão, projetos em que escrita, design e tecnologia se encontram.', scenes: true },
  { id: 'percurso', label: 'Percurso', path: '/creative/journey/', description: 'Da automação ao design de experiências, com formação, trajetória profissional e o estudo de caso Astrophysics Application.', scenes: true },
  { id: 'metodo', label: 'Método', path: '/creative/method/', description: 'Da ideia à estrutura: escrita, curadoria, prototipagem e revisão no processo criativo de Kauê Alencar.', scenes: true },
  { id: 'bastidores', label: 'Bastidores', path: '/creative/backstage/', description: 'Veja o código, o histórico e as decisões de design e publicação por trás do portfólio de Kauê Alencar.', scenes: true },
  { id: 'musica', label: 'Música', path: '/creative/music/', description: 'Ouça e explore as playlists favoritas de Kauê Alencar no Apple Music e encontre o perfil no Last.fm.' },
  { id: 'contato', label: 'Contato', path: '/creative/contact/', description: 'Encontre Kauê Alencar por e-mail, WhatsApp e LinkedIn para oportunidades profissionais e colaborações criativas.', scenes: true },
]);

export const DOCUMENTATION_SECTIONS = CREATIVE_SECTIONS;

export const CREATIVE_HOME = {
  id: 'inicio',
  label: 'Início',
  path: '/creative/',
  description: 'Kauê Alencar, Creative Technologist, Scriptwriter & Information Architect: interfaces, motion, narrativa interativa e QA, com documentação e gestão da informação.',
  scenes: false,
};
export const DOCUMENTATION_PATH = '/documentation/';
const homeAliases = ['/modo-criativo', '/modo-experimental'];

export const CREATIVE_PROJECT_ANCHORS = {
  'voo-prismatico': ['voo-prismatico', 'immersive-banner-title'],
  rhea: ['rhea', 'rhea-title'],
  praxis: ['praxis', 'praxis-title'],
  reflexao: ['reflexao', 'essay-title'],
  astrofisica: ['astrofisica'],
};

export const DOCUMENTATION_PROJECT_ANCHORS = {
  'rhea-acervo': ['rhea-acervo', 'rhea-acervo-title'],
  curadoria: ['curadoria', 'knowledge-title'],
  traducao: ['traducao', 'translation-title'],
  arquitetura: ['arquitetura', 'architecture-title'],
  documentacao: ['documentacao', 'documentation-title', 'documentation-title-new-tab'],
  // Same project as the creative `praxis`, told as a documentation case: distinct ids keep both pages' anchors unique.
  'praxis-fluxo': ['praxis-fluxo', 'praxis-fluxo-title'],
};

const sectionAnchors = {
  sobre: ['about-title'],
  lab: ['lab-title', ...CREATIVE_PROJECT_ANCHORS['voo-prismatico'], ...CREATIVE_PROJECT_ANCHORS.rhea, ...CREATIVE_PROJECT_ANCHORS.praxis, ...CREATIVE_PROJECT_ANCHORS.reflexao, 'ensaios', 'essays-banner-title'],
  percurso: ['background-title', ...CREATIVE_PROJECT_ANCHORS.astrofisica],
  metodo: ['method-title', 'method-projector-light', 'method-projection-face', 'method-screen-paper', 'method-flow-arrow', 'fl-rough'],
  bastidores: ['projetos', 'projects-title', 'curiosities-teaser-title'],
  musica: ['music-title'],
  contato: ['closing-title'],
};

export const CREATIVE_ANCHOR_PATHS = Object.fromEntries(CREATIVE_SECTIONS.flatMap(({ id, path }) =>
  [id, ...sectionAnchors[id]].map((anchor) => [anchor, path]),
));

export function creativePageForPath(pathname) {
  const path = pathname.replace(/\/$/, '');
  if (path === '/creative' || homeAliases.includes(path)) return CREATIVE_HOME;
  return CREATIVE_SECTIONS.find((section) => section.path === path + '/');
}

export function isDocumentationPath(pathname) {
  return pathname === DOCUMENTATION_PATH || pathname + '/' === DOCUMENTATION_PATH;
}

export function creativeAnchorHref(anchor) {
  const id = anchor.replace(/^#/, '');
  return Object.hasOwn(CREATIVE_ANCHOR_PATHS, id) ? CREATIVE_ANCHOR_PATHS[id] + '#' + id : undefined;
}

export function creativeNeighbours(id) {
  if (id === CREATIVE_HOME.id) return { next: CREATIVE_SECTIONS[0] };
  const index = CREATIVE_SECTIONS.findIndex((section) => section.id === id);
  if (index < 0) return undefined;
  return { previous: CREATIVE_SECTIONS[index - 1] ?? CREATIVE_HOME, next: CREATIVE_SECTIONS[index + 1] };
}

const creativeProjectIds = Object.values(CREATIVE_PROJECT_ANCHORS).flat();
const documentationProjectIds = Object.values(DOCUMENTATION_PROJECT_ANCHORS).flat();

export const creativeProjectPaths = Object.fromEntries(
  creativeProjectIds.map((anchor) => [anchor, CREATIVE_ANCHOR_PATHS[anchor]]),
);

export const documentationProjectPaths = Object.fromEntries(
  documentationProjectIds.map((anchor) => [anchor, DOCUMENTATION_PATH]),
);

// Shared anchors keep their fragment when switching modes. Creative-only
// anchors are mapped to the corresponding section on the continuous page.
export const documentationModeAnchors = {
  ...Object.fromEntries(DOCUMENTATION_SECTIONS.flatMap(({ id, path }) =>
    Object.entries(CREATIVE_ANCHOR_PATHS).filter(([, target]) => target === path)
      .map(([anchor]) => [anchor, creativeProjectIds.includes(anchor) || anchor === 'about-title' ? id : anchor]),
  )),
  top: 'top',
  conteudo: 'conteudo',
  'hero-title': 'hero-title',
};

export function portfolioLanding(pathname) {
  const creative = creativePageForPath(pathname);
  const documentation = isDocumentationPath(pathname);
  return {
    creative: Boolean(creative),
    documentation,
    section: creative && creative !== CREATIVE_HOME ? creative.id : null,
    hasScenes: Boolean(creative?.scenes) || documentation,
  };
}

// Studio has its own section ids so root legacy fragments keep their original redirects.
const studioContexts = {
  top: {},
  criacao: { creative:'lab' },
  informacao: { creative:'lab', documentation:'lab' },
  intersecao: { creative:'lab' },
  'rhea-shared': { creative:'rhea', documentation:'rhea-acervo' },
  'praxis-shared': { creative:'praxis', documentation:'praxis-fluxo' },
  processo: { creative:'metodo' },
  trajetoria: { creative:'percurso' },
  contato: { creative:'contato' },
};

export const studioModeLinks = Object.fromEntries(Object.entries(studioContexts)
  .map(([id, { creative, documentation }]) => {
    const docAnchor = documentation ?? documentationModeAnchors[creative];
    return [id, {
      creative: creative ? creativeAnchorHref(creative) : CREATIVE_HOME.path,
      documentation: DOCUMENTATION_PATH + (docAnchor ? '#' + docAnchor : ''),
    }];
  }));

export const studioReturnAnchors = {
  ...Object.fromEntries(Object.entries(CREATIVE_ANCHOR_PATHS).map(([anchor, path]) => [
    anchor, {
      '/creative/lab/':'criacao', '/creative/journey/':'trajetoria',
      '/creative/method/':'processo', '/creative/backstage/':'criacao', '/creative/contact/':'contato',
    }[path] ?? 'top',
  ])),
  ...Object.fromEntries(documentationProjectIds.map(anchor => [anchor, 'informacao'])),
  ...Object.fromEntries(CREATIVE_PROJECT_ANCHORS.rhea.map(anchor => [anchor, 'rhea-shared'])),
  ...Object.fromEntries(CREATIVE_PROJECT_ANCHORS.praxis.map(anchor => [anchor, 'praxis-shared'])),
  ...Object.fromEntries(DOCUMENTATION_PROJECT_ANCHORS['rhea-acervo'].map(anchor => [anchor, 'rhea-shared'])),
  ...Object.fromEntries(DOCUMENTATION_PROJECT_ANCHORS['praxis-fluxo'].map(anchor => [anchor, 'praxis-shared'])),
  astrofisica:'criacao',
  top:'top',
};
