import { PUBLIC_PAGES, SOCIALS } from '../config';

type Copy = [string, string];
type Case = {
  page: typeof PUBLIC_PAGES.nir;
  name: Copy;
  question: Copy;
  contribution: Copy;
  figure: Copy;
  rows: [Copy, Copy][];
  conclusion: Copy;
  source: Copy;
  href: string;
  drawing: string;
};

export const studies: Case[] = [
  {
    page: PUBLIC_PAGES.nir,
    name: ['Tecnologia NIR', 'NIR technology'],
    question: [
      'Em que ponto da produção de celulose se estima o número kappa?',
      'Where in pulp production is the kappa number estimated?',
    ],
    contribution: [
      'No Projeto Integrador do SENAI Três Lagoas, fiquei responsável pela revisão e reescrita do relatório técnico e pela apresentação. O protótipo é um trabalho em equipe com Davi Baracat e Mateus Ferreira.',
      'For our capstone project at SENAI Três Lagoas, I took on the technical report revision, rewrite and presentation. Davi Baracat, Mateus Ferreira and I worked on the prototype as a team.',
    ],
    figure: ['Do cavaco à folha', 'From wood chips to sheets'],
    drawing: 'M4 80H35L46 56L58 102L76 16L95 140L111 50L125 80H156',
    rows: [
      [
        ['Cavacos de madeira', 'Wood chips'],
        [
          'A madeira entra no processo em fragmentos. É o ponto de partida para explicar de onde vem a polpa.',
          'The process begins with small pieces of wood. This is where the explanation of pulp production starts.',
        ],
      ],
      [
        ['Cozimento kraft', 'Kraft cooking'],
        [
          'O cozimento separa as fibras ao remover parte da lignina.',
          'Cooking removes some of the lignin to separate the fibers.',
        ],
      ],
      [
        ['Lavagem da polpa', 'Pulp washing'],
        [
          'A lavagem retira o licor residual. No diagrama simplificado, a leitura vem logo depois.',
          'Washing removes residual liquor. In this simplified diagram the reading comes next.',
        ],
      ],
      [
        ['Número kappa · ponto de leitura', 'Kappa number · measurement point'],
        [
          'O número kappa indica o grau de deslignificação da polpa. Na bancada, o sensor lê seis canais espectrais e o protótipo usa equações fixas para estimar esse valor.',
          'The kappa number indicates the degree of pulp delignification. On the bench, the sensor reads six spectral channels and the prototype estimates this value using fixed equations.',
        ],
      ],
      [
        ['Branqueamento', 'Bleaching'],
        [
          'Esta etapa ajuda a explicar por que interessa conhecer a condição da polpa antes de seguir.',
          'This step illustrates why knowing the condition of the pulp matters before proceeding.',
        ],
      ],
      [
        ['Secagem e folhas', 'Drying and sheeting'],
        [
          'A folha encerra o percurso visual e situa a medição em relação ao produto final.',
          'The sheet ends the visual sequence and places the measurement in relation to the finished product.',
        ],
      ],
    ],
    conclusion: [
      'A leitura da bancada é demonstrativa. Sem validação analítica, o valor estimado não substitui uma medição certificada.',
      'The bench reading is a demonstration. Without analytical validation, the estimate cannot replace a certified measurement.',
    ],
    source: ['Consultar a documentação do protótipo', 'Read the prototype documentation'],
    href: 'https://github.com/yosemate/spectrum/blob/main/SPECTRUM-LAB_PRO_Documentacao_Tecnica.pdf',
  },
  {
    page: PUBLIC_PAGES.editorial,
    name: ['Sistema editorial', 'Editorial system'],
    question: [
      'Como encontrar uma leitura quando só lembro para que queria usá-la?',
      'How do I find a reading when I only remember what I wanted it for?',
    ],
    contribution: [
      'No meu acervo do Obsidian, uma referência pode alimentar vários textos. Organizo as notas por assunto, função e estado editorial. Assim, consigo recuperar uma fonte a partir do ensaio em que ela vai entrar.',
      'In my Obsidian collection a single reference can inform several pieces. I organize notes by topic, purpose and editorial status so I can find a source through the essay it supports.',
    ],
    figure: ['Uma ficha de leitura, três caminhos', 'One reading note, three ways in'],
    drawing:
      'M57 10H103V39H57Z M80 39V74H24V107 M80 74V107 M80 74H136V107 M6 107H42V139H6Z M62 107H98V139H62Z M118 107H154V139H118Z',
    rows: [
      [
        ['Assunto · tempo', 'Topic · time'],
        [
          'Exemplo de ficha para uma leitura sobre a passagem do tempo. O assunto aproxima essa nota de outras leituras de física e filosofia.',
          'An example note for a reading about the passage of time. The topic connects it with other readings in physics and philosophy.',
        ],
      ],
      [
        ['Função · referência', 'Purpose · reference'],
        [
          'Um link liga a nota ao rascunho do ensaio. Se outro projeto usar a mesma fonte, ele aponta para a mesma nota.',
          'A link connects the note to an essay draft. If another project uses the same source, it links to the same note.',
        ],
      ],
      [
        ['Estado · em revisão', 'Status · under review'],
        [
          'Ainda preciso conferir a passagem citada. Posso encontrar a pendência entre as notas em revisão sem lembrar o nome do arquivo.',
          'I still need to check the quoted passage. I can find the task among notes under review without remembering the file name.',
        ],
      ],
    ],
    conclusion: [
      'Quando o ensaio fica pronto, reviso o que pode sair do acervo pessoal. Uma referência ligada ao texto pode continuar privada.',
      'When the essay is ready I review what may leave my personal collection. A linked reference can stay private.',
    ],
    source: ['Ver como preparo a publicação', 'See how I prepare a release'],
    href: PUBLIC_PAGES.publishing.path,
  },
  {
    page: PUBLIC_PAGES.publishing,
    name: ['Fluxo de publicação', 'Publishing workflow'],
    question: [
      'Se uma alteração quebrar uma página, como recuperar só o trecho afetado?',
      'If a change breaks a page, how do I restore only the affected part?',
    ],
    contribution: [
      'Documentei o caminho entre uma nota de trabalho e a versão pública deste portfólio. Cada etapa deixa uma referência para quem precisar revisar a próxima mudança.',
      'I documented the path from a working note to the public version of this portfolio. Each step leaves a reference for whoever reviews the next change.',
    ],
    figure: ['Do rascunho à página', 'From draft to page'],
    drawing:
      'M8 28H119C155 28 155 80 119 80H40C4 80 4 132 40 132H149 M124 109L149 132L124 155 M38 28A10 10 0 1 0 18 28A10 10 0 1 0 38 28',
    rows: [
      [
        ['Obsidian · revisar', 'Obsidian · review'],
        [
          'Reviso o texto, os links e o destino da nota. Se a mudança for estrutural, começo diretamente no repositório.',
          'I review the copy, links and destination. For structural changes I start directly in the repository.',
        ],
      ],
      [
        ['Git · comparar', 'Git · compare'],
        [
          'Separo mudanças independentes em commits pequenos. O diff mostra quais arquivos mudaram e ajuda a isolar uma regressão.',
          'I keep unrelated changes in separate small commits. The diff shows which files changed and helps isolate a regression.',
        ],
      ],
      [
        ['Astro · gerar', 'Astro · build'],
        [
          'Instalo as versões registradas com npm ci e executo npm run build. Se a geração falhar, corrijo o problema antes de publicar.',
          'I install locked versions with npm ci and run npm run build. If the build fails, I fix it before publishing.',
        ],
      ],
      [
        ['Cloudflare Pages · conferir', 'Cloudflare Pages · verify'],
        [
          'A publicação acompanha a branch main. Depois da aprovação e da implantação, confiro a página alterada e os caminhos de volta.',
          'Publication follows the main branch. After approval and deployment, I check the changed page and its return links.',
        ],
      ],
    ],
    conclusion: [
      'Se algo falhar, comparo os arquivos afetados com o último commit estável. Registro a correção em um novo commit para preservar o histórico e as outras mudanças aprovadas.',
      'If something breaks, I compare affected files with the last stable commit. A new corrective commit preserves history and other approved work.',
    ],
    source: ['Abrir o procedimento no GitHub', 'Open the procedure on GitHub'],
    href: SOCIALS.portfolioRepo + '/blob/main/docs/publishing-workflow.md',
  },
];
