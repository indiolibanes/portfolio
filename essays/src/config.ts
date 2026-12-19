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

// A language is always named in itself, whatever language the page is written in.
export const languageNames: Record<Locale, string> = { 'pt-BR': 'Português', en: 'English' };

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
    lede: 'Escrevo ensaios para tentar entender a vida no mundo moderno.',
    ledeNote: 'Volto sempre à linguagem, à filosofia e aos símbolos que dão sentido às histórias.',
    author: 'Autor', published: 'Publicado', length: 'Leitura', language: 'Idioma',
    switchHint: 'Dois cliques em uma área vazia da página também alternam o idioma.',
    back: 'Voltar ao índice',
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
    lede: 'I write essays to make sense of modern life.',
    ledeNote: 'I’m drawn to language, philosophy and the symbols that give stories meaning.',
    author: 'Author', published: 'Published', length: 'Reading time', language: 'Language',
    switchHint: 'Double-clicking an empty area of the page also switches the language.',
    back: 'Back to the index',
  },
} satisfies Record<Locale, Record<string, string>>;

export function articlePath(slug: string) {
  if (slug === 'entre-a-sombra-e-a-formula-wuthering-waves-3-6') return '/3-6-review/';
  if (slug === 'review-3-6-en') return '/3-6-review-en/';
  return `/textos/${slug}/`;
}

export function displayDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'));
}
