from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, Flowable
from pathlib import Path

# Requires reportlab and the DejaVu Sans system fonts.
ROOT = Path(__file__).resolve().parent.parent
pdfmetrics.registerFont(TTFont('DejaVu', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DejaVuBold', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
pdfmetrics.registerFontFamily('DejaVu', normal='DejaVu', bold='DejaVuBold', italic='DejaVu', boldItalic='DejaVuBold')
ink = colors.HexColor('#252334')
violet = colors.HexColor('#514269')
styles = {
    'name': ParagraphStyle('name', alignment=TA_CENTER, fontName='DejaVuBold', fontSize=19, leading=23, textColor=ink, spaceAfter=3),
    'role': ParagraphStyle('role', alignment=TA_CENTER, fontName='DejaVuBold', fontSize=10.2, leading=14, textColor=violet, spaceAfter=4),
    'contact': ParagraphStyle('contact', alignment=TA_CENTER, fontName='DejaVu', fontSize=8.5, leading=11.5, textColor=ink, spaceAfter=5),
    'section': ParagraphStyle('section', fontName='DejaVuBold', fontSize=10, leading=12.5, textColor=violet, spaceBefore=7, spaceAfter=3),
    'body': ParagraphStyle('body', fontName='DejaVu', fontSize=9.2, leading=13.2, textColor=ink, spaceAfter=3),
}
doc = SimpleDocTemplate(str(ROOT/'public'/'curriculo-kaue-alencar.pdf'), pagesize=A4, leftMargin=43, rightMargin=43, topMargin=34, bottomMargin=30, title='Kauê Alencar - Currículo', author='Kauê Alencar', subject='Creative Technologist, Scriptwriter, Information Architect, escrita e experiências digitais')
story=[]
def p(text, style='body'): story.append(Paragraph(text, styles[style]))
def section(text): p(text, 'section')
def link(text, url): return f'<link href="{url}" color="#514269">{text}</link>'

p('Kauê Alencar', 'name')
p('Creative Technologist | Scriptwriter | Information Architect', 'role')
p('Três Lagoas, MS, Brasil · Remoto', 'contact')

ASSETS = ROOT/'scripts'/'data'/'resume'
class icon(Flowable):
    # ReportLab's <link> does not reach inline images, so the logo draws its own link area.
    def __init__(self, path, url, width=19, height=19):
        super().__init__()
        self.path, self.url, self.width, self.height = str(path), url, width, height
        self.hAlign = 'CENTER'
    def wrap(self, *_):
        return self.width, self.height
    def draw(self):
        self.canv.drawImage(self.path, 0, 0, self.width, self.height, mask='auto')
        self.canv.linkURL(self.url, (0, 0, self.width, self.height), relative=1)
row = [
    icon(ASSETS/'mail.png', 'mailto:contact@indiolibanes.dev', 22, 23),
    icon(ASSETS/'whatsapp.png', 'https://wa.me/5555991389390', 22, 23),
    icon(ASSETS/'linkedin.png', 'https://www.linkedin.com/in/alencarkaue/', 22, 23),
    icon(ASSETS/'github.png', 'https://github.com/indiolibanes', 22, 23),
    icon(ASSETS/'portfolio.png', 'https://indiolibanes.dev/', 23, 23),
    icon(ASSETS/'parallaxis.png', 'https://parallaxis.indiolibanes.dev/', 23, 23),
]
story.append(Table([row], colWidths=[34, 34, 34, 34, 36, 36], hAlign='CENTER', rowHeights=[30], style=[('VALIGN', (0,0), (-1,-1), 'MIDDLE'), ('ALIGN', (0,0), (-1,-1), 'CENTER')]))
section('Perfil profissional')
p('Crio narrativas e experiências digitais entre tecnologia, linguagem e estética, com pesquisa, escrita, arquitetura da informação e interfaces. Uso inteligência artificial como apoio à prototipagem e à implementação, com direção, revisão e validação humanas.')
section('Competências')
p('<b>Criação e conteúdo:</b> narrativa interativa, escrita para interfaces, pesquisa, curadoria, revisão editorial, wireframes e esboços, e UX design.<br/><b>Tecnologia e método:</b> Three.js com assistência de IA, prototipagem assistida por IA, revisão de respostas de IA, testes funcionais, registro de problemas, requisitos, leitura e revisão de código, Git/GitHub, Markdown, Astro, Cloudflare Pages, acessibilidade, documentação técnica e Figma.')
section('Projetos selecionados')
p('<b>Sophia - personagem e experiências 3D</b> | <link href="https://indiolibanes.dev/sophia/" color="#514269">indiolibanes.dev/sophia/</link> | <link href="https://indiolibanes.dev/immersive/" color="#514269">indiolibanes.dev/immersive/</link><br/>Personagem autoral de protótipos narrativos como The Waiting Room: roteiro, direção de arte, cena e câmera, e testes; implementação em Three.js assistida por IA.')
p('<b>Olympus</b> | <link href="https://indiolibanes.dev/olympus/" color="#514269">indiolibanes.dev/olympus/</link><br/>Espaço de trabalho auto-hospedado para bibliotecas digitais, armazenamento em nuvem e assistentes de IA, nascido da RHEA. Atuação em escrita de interface, organização da informação e experiência de uso.')
p('<b>Praxis</b> | <link href="https://praxis.indiolibanes.dev/" color="#514269">praxis.indiolibanes.dev</link><br/>Espaço de trabalho para organizar oportunidades, candidaturas e respostas reutilizáveis, com servidor MCP para assistentes de IA. Definição de requisitos, testes de fluxos e registro de inconsistências.')
p('<b>Parallaxis</b> | <link href="https://parallaxis.indiolibanes.dev/" color="#514269">parallaxis.indiolibanes.dev</link><br/>Escrita e revisão de análises de eventos e obras da cultura pop, com interpretação de simbolismo e contexto narrativo.')
p('<b>Portfólio</b> | <link href="https://indiolibanes.dev" color="#514269">indiolibanes.dev</link><br/>Escrita, design de conteúdo, interfaces e publicação digital, com implementação assistida por IA.')
p('<b>Projeto Integrador SENAI - Tecnologia NIR e número kappa</b><br/>Projeto em equipe sobre espectroscopia NIR em polpa celulósica: revisão do relatório técnico e apresentação.')
section('Experiência profissional')
p('<b>Pão Nosso Alimentos</b> - Assistente administrativo | Porto Velho, RO | jul. 2024 - nov. 2024<br/><b>Parthenon Serviços Terceirizados</b> - Recepcionista no CREA-MS | Três Lagoas, MS | set.&nbsp;2023&nbsp;-&nbsp;mar.&nbsp;2024<br/><b>Procuradoria da República em Rondônia</b> - Estagiário de suporte de TI | Porto Velho, RO | fev. 2020 - fev. 2022<br/><b>Centro Universitário São Lucas</b> - Estagiário de sistemas acadêmicos | Porto Velho, RO | fev. 2017 - jan. 2019')
section('Formação')
p('<b>Técnico em Automação Industrial</b> - SENAI Três Lagoas | concluído em 2026.<br/><b>UX Design</b> - Awari | formação intensiva concluída com méritos | 2020-2021<br/><b>Ensino superior não concluído:</b> Ciência da Computação (UNIR), Sistemas de Informação (UFMS) e Engenharia da Computação (IFMS).')
section('Idiomas')
p('Português: nativo | Inglês: intermediário avançado / avançado | Espanhol: instrumental | Italiano: A2-B1 estimado, sem certificação')
doc.build(story)
