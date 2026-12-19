export const locales = ['pt-BR', 'en'] as const;
export type Locale = typeof locales[number];

export const categories = ['technology', 'ai', 'culture', 'philosophy', 'aesthetics', 'reflections'] as const;
export type Category = typeof categories[number];

export const site = {
  name: 'Essays',
  author: 'Kauê Alencar',
  portfolio: 'https://indiolibanes.dev/studio/',
  origin: 'https://essays.indiolibanes.dev',
  locale: 'pt-BR' as const,
};

export const categoryLabels: Record<Locale, Record<Category, string>> = {
  'pt-BR': {
    technology: 'Tecnologia', ai: 'Inteligência artificial', culture: 'Cultura',
    philosophy: 'Filosofia', aesthetics: 'Estética', reflections: 'Reflexões',
  },
  en: {
    technology: 'Technology', ai: 'Artificial intelligence', culture: 'Culture',
    philosophy: 'Philosophy', aesthetics: 'Aesthetics', reflections: 'Reflections',
  },
};

export const copy = {
  'pt-BR': {
    description: 'Ensaios e análises de Kauê Alencar sobre tecnologia, cultura, filosofia e estética.',
    portfolio: 'Portfólio', skip: 'Ir para o conteúdo', theme: 'Tema', light: 'Claro', dark: 'Escuro',
    system: 'Sistema', latest: 'Mais recente', archive: 'Índice', date: 'Data', entry: 'Publicação',
    filter: 'Categorias', all: 'Todas', empty: 'Nenhuma publicação por enquanto.',
    index: 'Índice de publicações', demo: 'Demonstração', demoNotice: 'Prévia editorial com publicações de demonstração.',
    draft: 'Rascunho', read: 'min de leitura', updated: 'Atualizado em', toc: 'Neste texto',
    share: 'Copiar link', copied: 'Link copiado.', copyError: 'Copie o endereço exibido abaixo.',
    navigation: 'Entre publicações', newer: 'Mais recente', older: 'Mais antiga',
    missing: 'Página não encontrada', home: 'Voltar ao índice', notes: 'Notas',
    backToNote: 'Voltar à referência da nota',
  },
  en: {
    description: 'Essays and short analyses by Kauê Alencar on technology, culture, philosophy and aesthetics.',
    portfolio: 'Portfolio', skip: 'Skip to content', theme: 'Theme', light: 'Light', dark: 'Dark',
    system: 'System', latest: 'Latest', archive: 'Index', date: 'Date', entry: 'Publication',
    filter: 'Categories', all: 'All', empty: 'No publications yet.',
    index: 'Publication index', demo: 'Demonstration', demoNotice: 'Editorial preview with demonstration publications.',
    draft: 'Draft', read: 'min read', updated: 'Updated on', toc: 'In this article',
    share: 'Copy link', copied: 'Link copied.', copyError: 'Copy the address shown below.',
    navigation: 'Between publications', newer: 'Newer article', older: 'Older article',
    missing: 'Page not found', home: 'Back to the index', notes: 'Notes',
    backToNote: 'Return to the footnote reference',
  },
} satisfies Record<Locale, Record<string, string>>;

export function articlePath(slug: string) {
  if (slug === 'entre-a-sombra-e-a-formula-wuthering-waves-3-6') return '/review-3-6/';
  if (slug === 'review-3-6-en') return '/review-3-6-en/';
  return `/textos/${slug}/`;
}

export function displayDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'));
}
