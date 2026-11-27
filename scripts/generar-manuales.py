"""Genera el manual completo y los PDF por capítulo desde la misma fuente de la app.

Requiere: pip install reportlab pypdf
Uso: python scripts/generar-manuales.py
"""

import hashlib
import json
from html import escape
from pathlib import Path

from reportlab import rl_config
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, Frame, KeepTogether, PageBreak, PageTemplate, Paragraph,
    Spacer, Table, TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public" / "manuales"
SOURCE = ASSETS / "contenido.json"
OUTPUT = ROOT / "output" / "pdf"
RED = colors.HexColor("#9d302c")
INK = colors.HexColor("#302b26")
MUTED = colors.HexColor("#72685e")
BORDER = colors.HexColor("#e6ddd2")
PAGE_W, PAGE_H = A4
rl_config.invariant = 1


def registrar_fuentes():
    windows = Path("C:/Windows/Fonts")
    if (windows / "segoeui.ttf").exists():
        for name, file in [("Manual", "segoeui.ttf"), ("ManualBold", "segoeuib.ttf"), ("ManualItalic", "segoeuii.ttf")]:
            pdfmetrics.registerFont(TTFont(name, str(windows / file)))
        pdfmetrics.registerFontFamily("Manual", normal="Manual", bold="ManualBold", italic="ManualItalic", boldItalic="ManualBold")
        return "Manual", "ManualBold"
    return "Helvetica", "Helvetica-Bold"


FONT, BOLD = registrar_fuentes()
STYLES = getSampleStyleSheet()
for name, options in {
    "BodyManual": dict(fontSize=9.4, leading=13.2, spaceAfter=6),
    "SmallManual": dict(fontSize=8.5, leading=12, textColor=MUTED, spaceAfter=6),
    "CoverTitle": dict(fontSize=36, leading=43, fontName=BOLD, textColor=INK, spaceAfter=18),
    "CoverSub": dict(fontSize=14, leading=21, textColor=MUTED, spaceAfter=16),
    "ChapterTitle": dict(fontSize=25, leading=29, fontName=BOLD, textColor=INK, spaceAfter=8, keepWithNext=True),
    "GuideTitle": dict(fontSize=14, leading=19, fontName=BOLD, textColor=RED, spaceBefore=10, spaceAfter=7, keepWithNext=True),
    "LabelManual": dict(fontSize=8.5, leading=12, fontName=BOLD, textColor=RED, spaceAfter=8, keepWithNext=True),
    "StepManual": dict(fontSize=9.4, leading=13.2, leftIndent=17, firstLineIndent=-17, spaceAfter=4),
    "FaqManual": dict(fontSize=9.1, leading=13, spaceAfter=7),
}.items():
    STYLES.add(ParagraphStyle(name, **(dict(fontName=FONT, textColor=INK, alignment=TA_LEFT) | options)))


def p(text, style="BodyManual"):
    return Paragraph(escape(text), STYLES[style])


def box(label, text, background):
    content = Paragraph(f"<b>{escape(label)}</b><br/>{escape(text)}", STYLES["BodyManual"])
    table = Table([[content]], colWidths=[PAGE_W - 100])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(background)),
        ("BOX", (0, 0), (-1, -1), .5, BORDER),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return table


class ManualPDF(BaseDocTemplate):
    def __init__(self, filename, document, cover=False):
        super().__init__(str(filename), pagesize=A4, leftMargin=50, rightMargin=50,
                         topMargin=57, bottomMargin=50, title=document["title"],
                         author=document["organization"], subject=f"Guía de usuario - versión {document['version']}")
        self.document = document
        self.has_cover = cover
        frame = Frame(50, 50, PAGE_W - 100, PAGE_H - 107, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        self.addPageTemplates(PageTemplate(id="manual", frames=[frame], onPage=self.decorate))

    def decorate(self, canvas, doc):
        canvas.saveState()
        if not (self.has_cover and doc.page == 1):
            canvas.setFont(FONT, 8)
            canvas.setFillColor(MUTED)
            canvas.drawString(50, PAGE_H - 32, self.document["organization"])
            canvas.drawRightString(PAGE_W - 50, PAGE_H - 32, "MANUALES Y AYUDA")
            canvas.setStrokeColor(BORDER)
            canvas.line(50, PAGE_H - 40, PAGE_W - 50, PAGE_H - 40)
        canvas.setStrokeColor(BORDER)
        canvas.line(50, 38, PAGE_W - 50, 38)
        canvas.setFont(FONT, 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(50, 24, f"Versión {self.document['version']}  |  Actualizado: {self.document['updatedAt']}")
        canvas.drawRightString(PAGE_W - 50, 24, str(doc.page))
        canvas.restoreState()

    def afterFlowable(self, flowable):
        key = getattr(flowable, "bookmark", None)
        if key:
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(flowable.getPlainText(), key, level=0)
            self.notify("TOCEntry", (0, flowable.getPlainText(), self.page, key))


def chapter_story(chapter):
    story = [p(f"CAPÍTULO {chapter['number']:02d}", "LabelManual")]
    title = p(chapter["title"], "ChapterTitle")
    title.bookmark = chapter["id"]
    story.extend([title, p(chapter["description"], "CoverSub"), Spacer(1, 4)])
    for index, article in enumerate(chapter["articles"], 1):
        guide = [p(f"{chapter['number']}.{index}  {article['title']}", "GuideTitle"),
                 p(article["summary"]), box("Antes de comenzar", article["before"], "#fbf5e9"),
                 Spacer(1, 9)]
        for number, step in enumerate(article["steps"], 1):
            guide.append(Paragraph(f"<b>{number}.</b>  {escape(step)}", STYLES["StepManual"]))
        guide.extend([Spacer(1, 5), box("Qué debes ver al terminar", article["result"], "#f0f5ed"), Spacer(1, 10)])
        for faq in article["faq"]:
            guide.append(Paragraph(f"<b>{escape(faq['question'])}</b><br/>{escape(faq['answer'])}", STYLES["FaqManual"]))
        guide.append(Spacer(1, 12))
        story.append(KeepTogether(guide))
    return story


def cover_story(document):
    total = sum(len(c["articles"]) for c in document["chapters"])
    story = [Spacer(1, 40), p(document["organization"], "LabelManual"), Spacer(1, 20),
             p("Manual de usuario", "CoverTitle"), p("Tu operación, paso a paso.", "CoverSub"),
             p(document["introduction"]), Spacer(1, 22)]
    rows = []
    for chapter in document["chapters"]:
        rows.append([p(f"{chapter['number']:02d}", "LabelManual"), p(chapter["title"]), p(chapter["description"], "SmallManual")])
    table = Table(rows, colWidths=[30, 125, PAGE_W - 255])
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, -1), .5, BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.extend([table, Spacer(1, 24), p(f"{len(document['chapters'])} capítulos  |  {total} guías prácticas  |  Versión {document['version']}", "LabelManual"),
                  p("Los accesos y las acciones disponibles dependen del rol y del estado de cada registro.", "SmallManual"), PageBreak()])
    return story


def main():
    raw = SOURCE.read_bytes()
    document = json.loads(raw)
    ASSETS.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    files = []
    complete = ASSETS / "manual-usuario.pdf"
    story = cover_story(document)
    story.extend([p("Encuentra lo que necesitas", "ChapterTitle"), p("Consulta el capítulo de tu tarea o utiliza la búsqueda de texto de tu lector de PDF. En la aplicación puedes buscar por palabras o preguntas."), Spacer(1, 12)])
    toc = TableOfContents()
    toc.levelStyles = [ParagraphStyle("TOC", fontName=FONT, fontSize=11, leading=20, textColor=INK, spaceBefore=10, leftIndent=0, firstLineIndent=0)]
    story.extend([toc, Spacer(1, 25), p("Antes de empezar", "GuideTitle")])
    for tip in document["gettingStarted"]:
        story.append(p(tip))
    for chapter in document["chapters"]:
        story.append(PageBreak())
        story.extend(chapter_story(chapter))
    story.extend([PageBreak(), p("Palabras del sistema", "ChapterTitle")])
    for word in document["glossary"]:
        story.append(KeepTogether([p(word["term"], "GuideTitle"), p(word["definition"])]))
    ManualPDF(complete, document, cover=True).multiBuild(story)
    files.append(complete)
    for chapter in document["chapters"]:
        path = ASSETS / f"capitulo-{chapter['number']:02d}-{chapter['id']}.pdf"
        ManualPDF(path, document).build(chapter_story(chapter))
        files.append(path)
    manifest = {
        "version": document["version"], "updatedAt": document["updatedAt"],
        "sourceSha256": hashlib.sha256(raw).hexdigest(),
        "documents": [{"file": f.name, "pages": len(PdfReader(f).pages), "sha256": hashlib.sha256(f.read_bytes()).hexdigest()} for f in files],
    }
    (ASSETS / "manifiesto.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    delivered = OUTPUT / "manual-usuario-v1.pdf"
    delivered.write_bytes(complete.read_bytes())
    print(json.dumps({"pdf": str(delivered), "documentos": manifest["documents"]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
