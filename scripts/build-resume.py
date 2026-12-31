from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image, ImageDraw, ImageFont

# Requires reportlab, Pillow and the DejaVu Sans system fonts.
ROOT = Path(__file__).resolve().parent.parent
ICON_TMP = TemporaryDirectory(prefix='portfolio-cv-icons-')
ICON_DIR = Path(ICON_TMP.name)
def make_icon(name):
    image = Image.new('RGBA', (96, 96), (255, 255, 255, 0))
    draw = ImageDraw.Draw(image)
    color = '#514269'
    if name == 'linkedin':
        draw.rounded_rectangle((5, 5, 91, 91), radius=12, fill=color)
        draw.text((19, 14), 'in', font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 56), fill='white', stroke_width=0)
    elif name == 'github':
        draw.ellipse((4, 4, 92, 92), fill=color)
        draw.polygon([(22, 27), (25, 13), (38, 23), (58, 23), (71, 13), (74, 27), (79, 40), (74, 59), (63, 67), (63, 80), (33, 80), (33, 67), (22, 59), (17, 40)], fill='white')
        draw.ellipse((33, 42, 38, 47), fill=color)
        draw.ellipse((58, 42, 63, 47), fill=color)
    elif name == 'web':
        draw.ellipse((7, 7, 89, 89), outline=color, width=7)
        draw.ellipse((28, 7, 68, 89), outline=color, width=5)
        draw.line((10, 48, 86, 48), fill=color, width=5)
    elif name == 'whatsapp':
        draw.ellipse((7, 5, 89, 87), outline=color, width=7)
        draw.polygon([(12, 68), (7, 91), (29, 82)], fill=color)
        draw.arc((27, 23, 70, 68), 25, 145, fill=color, width=9)
        draw.line((28, 27, 34, 40), fill=color, width=9)
        draw.line((57, 60, 69, 55), fill=color, width=9)
    path = ICON_DIR / f'{name}.png'
    image.save(path)
    return str(path)
icons = {name: make_icon(name) for name in ('linkedin', 'github', 'web', 'whatsapp')}
pdfmetrics.registerFont(TTFont('DejaVu', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DejaVuBold', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
pdfmetrics.registerFontFamily('DejaVu', normal='DejaVu', bold='DejaVuBold', italic='DejaVu', boldItalic='DejaVuBold')
ink = colors.HexColor('#252334')
violet = colors.HexColor('#514269')
styles = {
    'name': ParagraphStyle('name', fontName='DejaVuBold', fontSize=19, leading=23, textColor=ink, spaceAfter=3),
    'role': ParagraphStyle('role', fontName='DejaVuBold', fontSize=10.2, leading=14, textColor=violet, spaceAfter=4),
    'contact': ParagraphStyle('contact', fontName='DejaVu', fontSize=8.5, leading=11.5, textColor=ink, spaceAfter=5),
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
def icon_link(icon, label, url):
    return link(f'<img src="{icons[icon]}" width="9" height="9" valign="-1"/> {label}', url)
p('Três Lagoas, MS | '+link('contact@indiolibanes.dev','mailto:contact@indiolibanes.dev')+' | '+icon_link('whatsapp', '(55) 99138-9390', 'https://wa.me/5555991389390')+'<br/>'+icon_link('web','indiolibanes.dev','https://indiolibanes.dev')+' | '+icon_link('linkedin','linkedin.com/in/alencarkaue','https://www.linkedin.com/in/alencarkaue/')+' | '+icon_link('github','github.com/indiolibanes','https://github.com/indiolibanes'), 'contact')
story.append(HRFlowable(width='100%', thickness=.8, color=violet, spaceAfter=3))
section('Perfil profissional')
p('Crio narrativas e experiências digitais na interseção entre tecnologia, linguagem e estética. Minha atuação reúne pesquisa, escrita, arquitetura da informação e concepção de interfaces. Desenvolvo projetos autorais com inteligência artificial como apoio à prototipagem, à implementação e ao refinamento, com direção, revisão e validação humanas.')
section('Competências')
p('<b>Criação e conteúdo:</b> narrativa interativa, escrita para interfaces, pesquisa, curadoria, revisão editorial, wireframes e esboços, e UX design.<br/><b>Tecnologia e método:</b> Three.js com assistência de IA, prototipagem assistida por IA, requisitos, leitura e revisão de código, Git/GitHub, Markdown, Astro, Cloudflare Pages, acessibilidade, documentação técnica e Figma.')
section('Projetos selecionados')
p('<b>Sophia - personagem e experiências 3D</b> | <link href="https://indiolibanes.dev/sophia/" color="#514269">indiolibanes.dev/sophia/</link> | <link href="https://indiolibanes.dev/immersive/" color="#514269">indiolibanes.dev/immersive/</link><br/>Personagem autoral de protótipos narrativos em Three.js, como The Waiting Room. Concepção, roteiro, direção de arte, de cena e de câmera, e testes; construção e implementação em Three.js com assistência de IA.')
p('<b>Olympus</b> | <link href="https://indiolibanes.dev/olympus/" color="#514269">indiolibanes.dev/olympus/</link><br/>Espaço de trabalho auto-hospedado para bibliotecas digitais, armazenamento em nuvem e assistentes de IA, nascido da RHEA. Atuação em escrita de interface, organização da informação e experiência de uso.')
p('<b>Praxis</b> | <link href="https://praxis.indiolibanes.dev/" color="#514269">praxis.indiolibanes.dev</link><br/>Espaço de trabalho para organizar oportunidades, candidaturas e respostas reutilizáveis, com servidor MCP para assistentes de IA. Definição de requisitos, testes de fluxos e registro de inconsistências.')
p('<b>Portfólio e Horologiarius</b> | <link href="https://indiolibanes.dev" color="#514269">indiolibanes.dev</link> | <link href="https://horologiarius.com" color="#514269">horologiarius.com</link><br/>Projetos autorais que reúnem escrita, design de conteúdo, interfaces e publicação digital; concepção e revisão de implementações assistidas por IA.')
p('<b>Projeto Integrador SENAI - Tecnologia NIR e número kappa</b><br/>Projeto em equipe sobre medição por espectroscopia no infravermelho próximo aplicada à polpa celulósica. Revisão e reescrita do relatório técnico e apresentação em 16/11/2026.')
section('Experiência profissional')
p('<b>Pão Nosso Alimentos</b> - Assistente administrativo | Porto Velho, RO | jul. 2024 - nov. 2024<br/><b>Parthenon Serviços Terceirizados</b> - Recepcionista no CREA-MS | Três Lagoas, MS | set.&nbsp;2023&nbsp;-&nbsp;mar.&nbsp;2024<br/><b>Procuradoria da República em Rondônia</b> - Estagiário de suporte de TI | Porto Velho, RO | fev. 2020 - fev. 2022<br/><b>Centro Universitário São Lucas</b> - Estagiário de sistemas acadêmicos | Porto Velho, RO | fev. 2017 - jan. 2019')
section('Formação')
p('<b>Técnico em Automação Industrial</b> - SENAI Três Lagoas | concluído em 2026.<br/><b>UX Design</b> - Awari | formação intensiva concluída com méritos | 2020-2021<br/><b>Ensino superior não concluído:</b> Ciência da Computação (UNIR), Sistemas de Informação (UFMS) e Engenharia da Computação (IFMS).')
section('Idiomas')
p('Português: nativo | Inglês: avançado | Espanhol: instrumental | Italiano: A2-B1 estimado, sem certificação')
doc.build(story)
