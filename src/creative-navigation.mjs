// The creative journey is deliberately separate from Documentation and Volume.
// `anchors` also records links published before the journey was paginated.
export const CREATIVE_SECTIONS = Object.freeze([
  { id: 'sobre', label: 'Sobre', path: '/', anchors: ['sobre'] },
  { id: 'lab', label: 'Laboratório', path: '/criativo/lab/', anchors: ['lab', 'voo-prismatico', 'rhea', 'reflexao'] },
  { id: 'percurso', label: 'Percurso', path: '/criativo/percurso/', anchors: ['percurso', 'astrofisica'] },
  { id: 'metodo', label: 'Método', path: '/criativo/metodo/', anchors: ['metodo'] },
  { id: 'bastidores', label: 'Bastidores', path: '/criativo/bastidores/', anchors: ['bastidores', 'projetos'] },
  { id: 'musica', label: 'Música', path: '/criativo/musica/', anchors: ['musica'] },
  { id: 'contato', label: 'Contato', path: '/criativo/contato/', anchors: ['contato'] },
]);

export function creativeSectionForAnchor(hash) {
  const anchor = hash.replace(/^#/, '');
  return CREATIVE_SECTIONS.find((section) => section.anchors.includes(anchor));
}

export function creativeAnchorHref(hash) {
  const anchor = hash.replace(/^#/, '');
  const section = creativeSectionForAnchor(anchor);
  return section ? `${section.path}#${anchor}` : undefined;
}

export function creativeNeighbours(id) {
  const index = CREATIVE_SECTIONS.findIndex((section) => section.id === id);
  if (index < 0) return undefined;
  return { previous: CREATIVE_SECTIONS[index - 1], next: CREATIVE_SECTIONS[index + 1] };
}
