<div align="center">

# Kauê Alencar — Portfólio

**Escrita · documentação · arquitetura da informação · experimentação digital**

[indiolibanes.dev](https://indiolibanes.dev) &nbsp;·&nbsp; Astro 7 &nbsp;·&nbsp; Three.js &nbsp;·&nbsp; Cloudflare Pages &nbsp;·&nbsp; pt-BR

</div>

---

Portfólio pessoal e laboratório de interfaces editoriais. O projeto combina conteúdo estático, três modos de leitura, cenas 2D em canvas, playlists do Apple Music, experiências 3D isoladas e páginas próprias para os projetos **RHEA** e **Praxis** — sem transformar a página principal em uma SPA.

A prioridade técnica é manter **leitura, acessibilidade, degradação graciosa e custo de execução previsível** mesmo quando o site incorpora movimento e WebGL.

## Estado atual

- produção: branch `main`, publicada pelo Cloudflare Pages;
- build: Astro estático, Node.js 22.12+ (versão fixada em `.node-version`);
- experiências 3D públicas: **Hsin · The Moon Fox V2.0.1** e **Shorekeeper · laboratório de inspeção 3D** (entrega autenticada com alternativa de importação local);
- personagem autoral do portfólio: **Sophia**, presente em `/sophia/`, na 404 e em protótipos isolados;
- projetos de código aberto com página própria: **Olympus** (`/olympus/`, antes RHEA) e **Praxis** (`/praxis/`), ambos fora dos modos de leitura e em inglês, com troca para português por toque duplo;
- **Praxis** também aparece como cartão no Laboratório do modo Criativo e como caso no modo Documentação;
- Música: seis playlists do Apple Music e link para o perfil no Last.fm;
- QA: resultados gerados não são versionados em `main`; evidências volumosas devem permanecer como artifacts de CI.

## Rotas principais

| Rota | Papel |
| --- | --- |
| `/` → `/studio/` | Estúdio, entrada principal |
| `/creative/` | boas-vindas e entrada do modo Criativo (γ) |
| `/creative/{about,lab,journey,method,backstage,music,contact}/` | sete páginas criativas na ordem editorial |
| `/curiosities/` | notas e curiosidades do autor |
| `/sophia/` | registro narrativo da Sophia |
| `/olympus/` | página do projeto Olympus (`/rhea/` redireciona para cá), identidade própria em inglês (troca para português por toque duplo) |
| `/praxis/` | página do projeto Praxis, em inglês primeiro, com a mesma troca de idioma |
| `/experiments/` | Hsin V2.0.1 no terraço lunar 3D; `noindex` |
| `/experimentos/sk/` | laboratório Shorekeeper; entrega autenticada e importação local |
| `/experiments/combat/` · `/experimentos/duo/` | laboratórios de QA da Hsin (combate) e do palco compartilhado com a Shorekeeper; `noindex` |
| `/rss.xml` | feed das páginas editoriais e de projetos |
| `/documentation/` | versão documental (α), com escrita técnica e organização da informação |
| `/documentation/?mode=editorial` | modo Volume (β), sobre a mesma página documental |
| `/immersive/` | experiência WebGL2 da Sophia, fora do índice |
| `/404` | página de erro com Sophia e Tetris |

Os aliases históricos (`/modo-criativo/`, `/modo-experimental/` e `/experimentos/modo-imersivo/`) e as URLs antigas da Hsin são redirecionamentos 301 em `public/_redirects`.

O mapa em `src/creative-navigation.mjs` define a ordem criativa, os destinos anterior/próximo e os fragmentos antigos. Os aliases `/modo-criativo/` e `/modo-experimental/` passam pela página criativa, que encaminha o fragmento para a seção ou o projeto correspondente. Com JavaScript desativado, o fragmento mostra um link direto para o mesmo destino.

## Estúdio e modos de leitura

O Estúdio apresenta as duas áreas de atuação e oferece acesso a três modos de leitura.

A página é numerada como o modo criativo e separa o que é de cada prática:

| Seção | Âncora | Conteúdo |
| --- | --- | --- |
| 01 Criação | `#criacao` | só projetos criativos: Voo Prismático, Astrophysics Application, bastidores do portfólio |
| 02 Informação | `#informacao` | só projetos documentais: Tecnologia NIR, sistema editorial, fluxo de publicação, tradução |
| 03 Interseção | `#intersecao` | Olympus e Praxis, lidos por uma lente (Criação ou Informação), cada lente com o seu estudo de caso |
| 04 Método | `#processo` | as quatro etapas, da concepção à documentação, e a nota sobre autoria e IA |
| 05 Percurso | `#trajetoria` | trajetória resumida |

As âncoras do Estúdio não podem repetir as do modo criativo (`#metodo`, `#percurso`…), porque o script do cabeçalho redireciona esses fragmentos antigos; `scripts/check-seo.mjs` verifica isso. Todo texto visível precisa de versão em inglês (`data-locale-en` ou `src/data/portfolio-en.json`); `scripts/check-studio-language.mjs` roda no build e aponta o que faltar.

| Modo | Característica |
| --- | --- |
| **γ · Criativo** | papel quente, cor, ilustrações, cenas e movimento |
| **α · Documentação** | escrita técnica e organização da informação, com visual documental |
| **β · Volume** | profundidade minimalista e movimento discreto |

A preferência é persistida no navegador. Movimento decorativo respeita `prefers-reduced-motion`, visibilidade da página e modos que pedem uma apresentação mais quieta.

## Projetos por modo

Cada projeto aparece onde o seu papel faz sentido. A numeração vem de `PORTFOLIO_PROJECTS` em `src/config.ts`; as âncoras e os destinos legados, de `src/creative-navigation.mjs`.

| Projeto | Criativo (γ) | Documentação (α) e Volume (β) | Página própria |
| --- | --- | --- | --- |
| Voo Prismático | Laboratório (✦) | — | `/immersive/` |
| Olympus | Laboratório 01 | — | `/olympus/` |
| **Praxis** | Laboratório 02 | Laboratório 05 (caso de organização da informação) | `/praxis/` |
| Reflexão | Laboratório 03 | — | — |
| Astrophysics Application | Percurso (estudo de caso) | Percurso | — |
| Tecnologia NIR · Tradução · Arquitetura · Documentação | — | Laboratório 01 a 04 | — |

Regras que a estrutura impõe:

- **Praxis está nos dois modos, com textos diferentes.** No Criativo, é o assistente que prepara e rascunha enquanto a decisão e o envio ficam com a pessoa. Na Documentação, é um caso de organização da informação: candidaturas como registros, cópia imutável do que foi enviado, histórico de status e respostas versionadas.
- Os dois cartões usam ids distintos (`praxis` e `praxis-fluxo`) para que as âncoras de cada página continuem únicas e o roteador criativo nunca reivindique a âncora da Documentação.
- Cada cartão leva à página do projeto e ao repositório; nenhum descreve recurso que a página do projeto não liste.
- **Fundos animados do Laboratório (Criativo).** RHEA e Praxis têm cena própria em `public/scripts/scenes.js` (`data-scene="rhea"` e `data-scene="praxis"`). Nenhuma leva `data-project-scene`, então Documentação e Editorial as mantêm desligadas; o cartão da Praxis na Documentação (`praxis-fluxo`) não tem cena. As cenas são funções puras do tempo, então o quadro estático de `prefers-reduced-motion` e a animação são a mesma cena, e elas só rodam enquanto o cartão está na tela.
  - **RHEA:** três fontes neutras mandam arquivos ao núcleo (o rosto de lâmpadas); cada chegada acende uma onda na grade, que é a catalogação. Assistentes orbitam fora da pasta dedicada e só o pedido que passa pelo portão MCP chega ao núcleo; os demais batem numa fronteira que só aparece no impacto.
  - **Praxis:** cartões de vaga cruzam uma linha de leitura; os que combinam viram rascunho e são absorvidos pelo selo, acendendo "prepara" e "revisa". O terceiro ponto, "envia", nunca acende sozinho: só reage a ponteiro ou foco sobre o cartão. É uma reação visual, e a cena não envia nada.
  - **As duas, em camadas comuns.** Ao fundo, a radiação cósmica de fundo em micro-ondas (CMB): um mapa de anisotropia de temperatura (ondas acústicas estacionárias que respiram, um granulado que evolui devagar e anéis de oscilação acústica) na paleta de cada cartão. Por cima, palavras que se condensam de subpartículas até o estado sólido pleno e se dissolvem de novo (RHEA, Drive, MCP, sua pasta; PRAXIS, prepara, você revisa, você envia), nos dois idiomas conforme o idioma da página. Ambas são funções fechadas do tempo, sem estado acumulado: o quadro estático de `prefers-reduced-motion` mostra a palavra já sólida. `tests/rhea-praxis-layers.test.mjs` guarda a ligação e a fase do quadro estático.
- **Tradução dos cartões.** O toque duplo no fundo do Criativo alterna PT/EN para a página inteira, com as letras dissolvendo em partículas. Todo texto dos cartões RHEA e Praxis precisa de entrada em `src/data/portfolio-en.json`; `tests/lab-project-language.test.mjs` falha se faltar alguma.
- **Marcas vivas.** `PraxisMark.astro` e `rhea/IrisMark.astro` são SVG inline (a arte estática continua em `public/praxis/`). O anel da Praxis gira, a estrela respira e gira um quarto de volta de tempos em tempos, e o brilho pequeno cintila. A Íris abre e fecha as lâminas como um obturador. A Íris também aparece, bem discreta, no céu do cartão da RHEA e no banner de `/rhea/`. O movimento (`praxis-mark.css`, `iris-mark.css`) só roda sem preferência de movimento reduzido, fora do Sério e da Documentação e quando a página não o desligou (`html[data-motion='off']`).
- Ao adicionar um projeto: incluir em `PORTFOLIO_PROJECTS`, declarar as âncoras em `creative-navigation.mjs`, criar o cartão em `PortfolioLab.astro` e atualizar `scripts/check-ux-contract.mjs` (cartão e contagem de status) e `tests/creative-navigation.test.mjs`.

## Olympus e Praxis

São projetos de código aberto de Kauê Alencar com páginas independentes. Elas **não** usam o `BaseLayout`: modos de leitura, cursor e sprites do portfólio ficam de fora. Cada uma tem identidade própria, é escrita em inglês e troca para português por toque (ou clique) duplo, com um botão `PT` de nome acessível (`rhea-lang.mjs`).

| | Olympus | Praxis |
| --- | --- | --- |
| Rota | `/olympus/` | `/praxis/` |
| Em uma frase | espaço de trabalho auto-hospedado para bibliotecas digitais: Google Drive, MEGA, Íris, Telegram, Scrinium e assistentes MCP com permissões revogáveis | assistente que assume candidaturas, formulários, burocracia, conversões de arquivo e e-mail profissional e deixa só as decisões com a pessoa |
| Repositório | [indiolibanes/Olympus](https://github.com/indiolibanes/Olympus) · licença MIT | [indiolibanes/Praxis](https://github.com/indiolibanes/Praxis) · licença AGPL-3.0 |
| Arquivos aqui | `src/pages/olympus/`, `src/components/rhea/` (rosto e Íris), `public/olympus/`, `public/rhea/` | `src/pages/praxis/`, `src/components/PraxisMark.astro`, `src/styles/praxis-page.css`, `public/praxis/` |
| No portfólio | Laboratório (Criativo) e menção no Método | Laboratório (Criativo e Documentação) |

As duas páginas são indexáveis (constam no sitemap e no RSS), têm Open Graph próprio e entram em `check:seo` com `lang="en"`. O estado real de cada projeto, o que está em uso, disponível ou planejado, é mantido nos repositórios; a página do portfólio só descreve o que o projeto já lista.

## Música e Hsin

A seção Música reúne seis playlists do Apple Music, com players em carregamento sob demanda e links diretos, além do perfil no Last.fm.

A rota `/experiments/` usa Three.js diretamente. A V2.0.1 inclui terraço de pedra, água, arquitetura distante, lanternas, lua dourada, flores periféricas, framing responsivo e atuação autônoma da personagem.

O runtime limita custo de renderização e pausa quando apropriado. O antigo palco intermediário e o laboratório local de upload de GLB foram removidos; `/experiments/` é agora a experiência canônica da Hsin.

### Pavilhão musical e atuação

O pavilhão tridimensional combina arquitetura chinesa com propulsores de hidrogênio e acompanha o enquadramento da câmera. O player oficial continua em HTML para manter controles legíveis e acessíveis.

A escolha entre YouTube, Spotify e silêncio é explícita. As APIs oficiais observam o estado do player; selecionar um provedor sem confirmar reprodução não inicia dança. A coreografia experimental depende de reprodução YouTube confirmada. Spotify permanece como opção de escuta; não se declara sincronização exata com batidas de uma gravação. Os diretores e dados de coreografia são mantidos separadamente do rig e do modelo.

A lua permanece fixa no mundo. Limites de renderização, pausa e movimento reduzido estão no runtime; sua existência não comprova desempenho em hardware real. Revisão artística, players externos e Android exigem QA específico.

**Créditos:** © 2026 **KURO GAMES** · Wuthering Waves. Composição: Jin Dazhou; voz: Jaime Arin; letras: SmileL e Kat Kennedy; arranjo: He Shan. Portfólio independente, não afiliado à KURO GAMES. Os créditos e links oficiais permanecem na interface.


## Sophia

Sophia é a mascote/personagem autoral do portfólio.

O site mantém dois modelos 3D porque possuem funções diferentes:

- `public/experimental/sophia-alpha.glb` — protótipo rigado usado no retrato 3D progressivo da 404;
- `public/experimental/sophia-7b-e1-latest.glb` — modelo usado no lounge 3D da 404.

A 404 sempre possui fallback 2D. WebGL, redução de movimento, economia de dados ou falha de carregamento não impedem o acesso às ações de recuperação nem ao Tetris.

O parecer textual da antiga fase 6H foi preservado de forma compacta em `docs/archive/sophia6h/`; screenshots, cópias de `dist/` e outros resultados gerados não permanecem mais na árvore principal.

## Stack

- **Astro 7** — geração estática;
- **TypeScript / JavaScript** — interações e runtimes;
- **CSS puro** — modos, layout, cenas e tipografia;
- **Three.js** — Hsin, Shorekeeper e cenas 3D progressivas da Sophia;
- **Canvas 2D** — cenas decorativas e Tetris;
- **Sharp** — OG, quadros estáticos e recortes derivados;
- **@astrojs/rss** — feed `rss.xml`;
- **Cloudflare Pages** — hospedagem e deploy;
- **Cloudflare Pages Functions** — proxy do Last.fm;
- **Node.js 22.12+**.

React Three Fiber, Drei e React Three Rapier não fazem parte do runtime atual e foram removidos das dependências.

## Estrutura

```text
src/
  components/       componentes Astro e interações de interface (rhea/ guarda a face animada da RHEA)
  data/             manifests e dados derivados da Hsin
  layouts/          layouts gerais e layouts isolados das experiências
  pages/            rotas públicas e experimentais; /experiments é Hsin; rhea/ e praxis/ são as páginas de projeto
  scripts/          runtimes de cliente, Hsin e Sophia
  styles/           tokens, modos, seções e experiências (praxis-page.css, praxis-card.css, rhea-card.css)

public/
  assets/characters/  acervo visual público separado por Hsin, Shorekeeper, Phrolova e Sophia
  assets/models/hsin/  modelo/poses Hsin usados por URLs antigas do runtime (manter compatibilidade)
  assets/animations/hsin/  coreografias públicas da Hsin (manter compatibilidade)
  assets/scenes/hsin/  texturas do terraço lunar (manter compatibilidade)
  assets/about/   derivados gerados no build, inclusive motivos da Shorekeeper
  assets/        outras imagens e texturas publicados
  rhea/  praxis/    marca, ícone e OG de cada página de projeto
  _redirects        aliases e URLs legadas (301)
  experimental/     modelos 3D da Sophia ainda consumidos pelo runtime legado (migração separada)
  scripts/          scripts estáticos de página
  _headers          cache e cabeçalhos do Pages

assets/
  about/            fontes de geração do Sobre
  fonts/            fontes locais e licenças
  phrolova/         material de referência preservado
  og-portfolio.png  matriz histórica da OG

functions/
  api/music/         proxy Last.fm e capas
  api/shorekeeper/   entrega privada autenticada
  _lib/             validação de acesso/manifesto

scripts/            geração, validação e ferramentas de autoria
tests/              regressões (Hsin, Shorekeeper, Sophia), navegação criativa, tokens de design e contratos da seção Música
docs/               decisões, auditorias e documentação técnica
.github/workflows/  build, regressões Hsin e sincronização manual de assets
```

## Desenvolvimento

Use o lockfile:

```bash
npm ci
npm run dev
```

`dev` gera os assets derivados necessários antes de iniciar o Astro.

Build de produção:

```bash
npm run build
npm run preview
```

O build executa:

1. limpeza do diretório de saída `dist/`;
2. geração da imagem Open Graph, stills de movimento e recortes do Sobre;
3. `astro build`;
4. verificação do OG e do SEO do `dist/` (rotas públicas, canonical, JSON-LD, RSS e `noindex`);
5. verificação de higiene: rejeição de arquivos privados ou temporários no output.

## Verificações

O conjunto recomendado é:

```bash
npm run check
```

Ele agrega:

```text
check:seo               fontes de SEO: sitemap, robots, cabeçalhos, canonical e idioma por rota
check:design            tokens de design e arquivos que devem usá-los
check:ux                contrato estático de UX (inclui os cartões RHEA e Praxis) e navegação criativa
check:api               proxy Last.fm com fetch/cache simulados
check:tetris            regras do Tetris da 404
check:music-state       estados do widget de música
check:music-transition  contrato da transição Música → Hsin
check:hsin              rota canônica, terraço lunar e framing V2.0.1
check:sophia            modelos Sophia atualmente publicados
check:performance       isolamento do runtime Canvas por rota
check:shorekeeper-r2    contrato de autenticação e entrega privada
```

Verificações isoladas:

```bash
npm run check:og            # imagem Open Graph
npm run check:shorekeeper-r2   # entrega privada da Shorekeeper
npm run publish:shorekeeper    # publicador local do manifesto privado; roda só na máquina do autor (--help lista as opções)
```

Os testes automatizados não substituem revisão visual em navegador, interação por toque, leitor de tela ou inspeção artística dos modelos 3D.

## Pipeline

### `portfolio-build.yml`

É o gate de `main`. Executado em pull requests e em pushes para `main`:

1. `npm ci`;
2. `npm run check`;
3. `npm run build`;
4. verificação pós-build das texturas do terraço lunar.

### Workflows de domínio

Os demais workflows cobrem trabalho especializado. Rodam por caminho alterado, por branch de experimento ou sob demanda, e nenhum deles publica o site.

| Workflow | Quando roda | O que faz |
| --- | --- | --- |
| `hsin-facial-b1-qa.yml` | PRs que tocam atuação/rig e branches `experiment/hsin-*` | regressões de face, braços, gestos, diretor de movimento, GLB e build |
| `hsin-visual-qa.yml` | manual | QA visual da Hsin com WebGL por software; cenário e vistas por parâmetro |
| `hsin-combat-r201.yml` · `hsin-combat-r21.yml` · `hsin-dance-r3.yml` | manual e branches `experiment/hsin-*` | bake, portões de anatomia e quadros de QA do combate e da dança lunar |
| `shorekeeper-f16.yml` · `shorekeeper-r3.yml` | PRs que tocam a Shorekeeper | testes sintéticos, do laboratório SK e gates estruturais, com `check` e build |
| `shorekeeper-s6b-convergence.yml` · `shorekeeper-s6c-autonomy.yml` · `shorekeeper-s6d-duet.yml` | manual e branches de experimento | QA privado de convergência, autonomia e palco compartilhado |
| `sync-external-assets.yml` | manual | ingestão e otimização de assets externos, com entrega por artifact para revisão em PR |
| `gemini-review.yml` | manual (número da PR) | revisão opcional de PR pelo Gemini; é um apoio, não um gate |

Evidência de QA vai como **artifact** do workflow, com retenção de 14 a 30 dias conforme o workflow; screenshots e cópias de build não entram em `main`, e `qa-results/` está ignorado pelo Git. Exceção conhecida: `hsin-combat-r201.yml` e `hsin-combat-r21.yml` têm `contents: write` e publicam a evidência em branches `qa-results/*` por push forçado. Todos os outros workflows rodam com `contents: read`.

## Acervo de personagens e armazenamento privado

O catálogo público mantém recursos visuais de cada personagem em `public/assets/characters/{hsin,shorekeeper,phrolova,sophia}/`. As imagens e os sprites podem ser públicos; isso **não** constitui licença para redistribuir arquivos de terceiros. Os modelos e as animações **extraídos de jogos e protegidos por direitos autorais** devem ficar em armazenamento privado, fora deste repositório e fora de `public/`, até existir autorização apropriada para eventual distribuição. Os créditos aos titulares devem acompanhar cada apresentação.

Os modelos e as bibliotecas privados da Shorekeeper ficam fora do Git e de `public/`. A rota tenta carregar o manifesto autenticado, verifica a integridade dos bytes e mantém importação local como alternativa. O publicador local atualiza o manifesto depois de verificar os uploads. A configuração e os objetos da conta de hospedagem exigem validação administrativa separada; não estão comprovados por um build local.

As imagens Hsin e Sophia já existentes em diretórios de runtime (`public/assets/models/hsin`, `public/assets/animations/hsin`, `public/assets/scenes/hsin`, `public/experimental/`) permanecem em seus caminhos funcionais até auditoria de todos os consumidores. Em especial, o modelo Hsin atualmente servido por Pages é **público**, e não deve ser descrito como privado. A reorganização dos arquivos visuais não o transforma em privado. Uma futura migração de GLBs deve ocorrer em PR isolado, após análise de licenças, integridade, carga e URLs.

Ver `docs/asset-storage/README.md` para o catálogo e o contrato de armazenamento.

## Política de assets

- fonte necessária para geração deve permanecer versionada;
- derivado reproduzível pode ser gerado no build;
- modelo grande só permanece em `public/` quando existe rota/runtime que o consome;
- screenshots, `dist/` copiado, relatórios repetidos e saídas temporárias não entram em `main`;
- assets de terceiros mantêm seus créditos e não implicam transferência de direitos;
- nenhuma credencial é versionada.

A OG é gerada a partir da arte vetorial em `scripts/generate-og.mjs` e do retrato 3D público de Sophia; o JPG final é produzido durante o build.

## Last.fm

A seção Música consulta uma Pages Function em `functions/api/music/recent.js`.

Variáveis necessárias no Cloudflare:

```text
LASTFM_USERNAME
LASTFM_API_KEY
```

A chave permanece apenas no ambiente do Pages. Mais detalhes em [`LASTFM_SETUP.md`](./LASTFM_SETUP.md).

## Currículo

O PDF publicado fica em `public/curriculo-kaue-alencar.pdf` e pode ser reconstruído com:

```bash
pip install reportlab
python3 scripts/build-resume.py
```

A fonte de verdade é o script, não o PDF editado manualmente.

## Documentação

Pontos de entrada recomendados:

- [`docs/security/repository-audit-s1.md`](./docs/security/repository-audit-s1.md) — auditoria de higiene e seus limites;
- [`docs/publishing-workflow.md`](./docs/publishing-workflow.md) — publicação;
- [`docs/design-system.md`](./docs/design-system.md) e [`docs/design-system-audit-2026-11-21.md`](./docs/design-system-audit-2026-11-21.md) — tokens de design e a auditoria deles;
- [`docs/asset-storage/README.md`](./docs/asset-storage/README.md) — catálogo e contrato de armazenamento de assets;
- [`docs/performance/`](./docs/performance/) — linha de base, auditorias e roteiro de desempenho;
- [`docs/code-audit-2026-11-02.md`](./docs/code-audit-2026-11-02.md) — auditoria e backlog de otimização;
- [`docs/hsin-v2-stage.md`](./docs/hsin-v2-stage.md) — base do palco Hsin;
- [`docs/hsin-v2-moonlit-stage.md`](./docs/hsin-v2-moonlit-stage.md) — ambiente ao luar;
- [`docs/hsin-autonomous-presentation.md`](./docs/hsin-autonomous-presentation.md) — atuação autônoma;
- [`docs/sophia-404-3d.md`](./docs/sophia-404-3d.md) — 404 3D;
- [`docs/archive/sophia6h/`](./docs/archive/sophia6h/) — parecer histórico compacto da Sophia 6H.

A documentação de **RHEA** e **Praxis** vive nos repositórios de cada projeto ([Olympus](https://github.com/indiolibanes/Olympus), [Praxis](https://github.com/indiolibanes/Praxis)); aqui ficam apenas as páginas e os cartões que os apresentam.

## Próximas otimizações

A limpeza de repositório e dependências é a fase de baixo risco. A próxima rodada deve ser feita com comparação visual e métricas de bundle:

1. separar CSS específico de Música, homepage e Curiosidades do `BaseLayout`;
2. decompor `SeriousModeToggle.astro`, `global.css` e `index.astro` em unidades menores;
3. revisar listeners e scripts globais para inicialização somente quando o DOM correspondente existir;
4. medir CSS/JS por rota antes e depois;
5. manter Hsin V2.0.1 fora de refactors genéricos de animação até existir QA WebGL equivalente.

Detalhes e números estão em `docs/code-audit-2026-11-02.md`.

## SEO e indexação

A origem canônica deste portfólio é `https://indiolibanes.dev` (definida em `astro.config.mjs` e `src/config.ts`). Evite publicar uma segunda origem indexável sem redirecionamento permanente para a URL canônica.

- **Indexáveis:** `/`, `/documentation/`, `/curiosities/`, `/sophia/`, `/olympus/` e `/praxis/`. Essas URLs constam no sitemap e usam o domínio canônico.
- **Fora do índice:** `/404`, `/immersive/` e `/experiments/**` (incluindo Hsin, Shorekeeper e o preview de dupla). A exclusão do índice não substitui autenticação.
- **Metadados:** `src/components/BaseHead.astro` define título, descrição, canonical, Open Graph e Twitter Cards. A página inicial publica um grafo JSON-LD `Person` + `WebSite`; o cartão de compartilhamento continua a ser gerado por `scripts/generate-og.mjs`.
- **Cabeçalhos:** `public/_headers` aplica `X-Robots-Tag: noindex` às rotas experimentais. Não aplicar `X-Robots-Tag: index` globalmente: isso conflita com páginas que solicitam `noindex`.
- **Sitemap:** manter apenas as URLs públicas canônicas. Não preencher `lastmod` com a data do build nem datas estimadas; só publicar datas verificáveis de alteração do conteúdo.
- **RSS:** [indiolibanes.dev/rss.xml](https://indiolibanes.dev/rss.xml). O feed lista as páginas editoriais e de projetos publicadas. Hoje ele inclui Praxis, Olympus, Sophia e Curiosidades. Para incluir uma nova entrada, atualize os metadados em `src/config.ts` e a seleção em `src/pages/rss.xml.ts`.
- **Verificação:** `npm run check:seo` inspeciona os arquivos-fonte; `npm run build` também verifica HTML, canonicals, dados estruturados e diretivas dos arquivos compilados. O CI de PR executa ambos.

A presença do site no Google depende também de entrega HTTP, configuração Cloudflare e Google Search Console. O teste local não confirma indexação em serviços externos.

---

**Princípio:** clareza antes de ornamentação; estrutura antes de ferramenta; documentação deve sobreviver a quem a escreveu.

© Kauê Alencar. Código e conteúdo sem licença aberta declarada. Imagens, personagens e marcas de terceiros pertencem aos seus respectivos titulares.
