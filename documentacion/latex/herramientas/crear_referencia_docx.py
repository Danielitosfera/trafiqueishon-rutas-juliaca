#!/usr/bin/env python3
"""Genera referencia.docx (estilos de Word) a partir del de pandoc: Times New Roman 12, A4, margenes de 2,54 cm,
titulos APA, codigo en Consolas con fondo gris y estilos Rotulo, TituloRotulo, Nota y Referencia.
Uso: python3 crear_referencia_docx.py RUTA_PANDOC SALIDA.docx"""
import subprocess, sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

pandoc, salida = sys.argv[1], sys.argv[2]
open(salida, 'wb').write(subprocess.run([pandoc, '-o', '/dev/stdout', '--print-default-data-file', 'reference.docx'], capture_output=True, check=True).stdout)
d = Document(salida)

def fuente(est, nombre='Times New Roman', tam=None, negrita=None, cursiva=None, color=RGBColor(0, 0, 0)):
    f = est.font; f.name = nombre
    rpr = est.element.get_or_add_rPr(); rf = rpr.find(qn('w:rFonts'))
    if rf is None: rf = OxmlElement('w:rFonts'); rpr.append(rf)
    for a in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'): rf.set(qn(a), nombre)
    for a in ('w:asciiTheme', 'w:hAnsiTheme', 'w:cstheme', 'w:eastAsiaTheme'):
        if rf.get(qn(a)) is not None: del rf.attrib[qn(a)]
    if tam: f.size = Pt(tam)
    if negrita is not None: f.bold = negrita
    if cursiva is not None: f.italic = cursiva
    if color is not None: f.color.rgb = color

def parrafo(est, antes=0, despues=6, interlineado=1.5, izq=None, sangria1=None, alinea=None):
    p = est.paragraph_format; p.space_before = Pt(antes); p.space_after = Pt(despues); p.line_spacing = interlineado
    if izq is not None: p.left_indent = Cm(izq)
    if sangria1 is not None: p.first_line_indent = Cm(sangria1)
    if alinea is not None: p.alignment = alinea

def sombra(est, color='F3F4F6'):
    ppr = est.element.get_or_add_pPr()
    for t in ppr.findall(qn('w:shd')): ppr.remove(t)
    shd = OxmlElement('w:shd'); shd.set(qn('w:val'), 'clear'); shd.set(qn('w:color'), 'auto'); shd.set(qn('w:fill'), color); ppr.append(shd)

est = d.styles
for n in ['Normal', 'Body Text', 'First Paragraph', 'Compact', 'Block Text', 'Table Caption', 'Image Caption', 'Definition', 'Definition Term', 'Footnote Text']:
    if n in [s.name for s in est]:
        fuente(est[n], tam=12 if n != 'Footnote Text' else 10); parrafo(est[n], 0, 6, 1.5 if n != 'Compact' else 1.15)
for n, tam, al in [('Title', 20, WD_ALIGN_PARAGRAPH.CENTER), ('Subtitle', 14, WD_ALIGN_PARAGRAPH.CENTER), ('Author', 12, WD_ALIGN_PARAGRAPH.CENTER), ('Date', 12, WD_ALIGN_PARAGRAPH.CENTER)]:
    if n in [s.name for s in est]: fuente(est[n], tam=tam, negrita=(n == 'Title'), cursiva=False); parrafo(est[n], 12, 12, 1.15, alinea=al)
for n, tam, al in [('Heading 1', 14, WD_ALIGN_PARAGRAPH.CENTER), ('Heading 2', 12, WD_ALIGN_PARAGRAPH.LEFT), ('Heading 3', 12, WD_ALIGN_PARAGRAPH.LEFT)]:
    fuente(est[n], tam=tam, negrita=True, cursiva=(n == 'Heading 3')); parrafo(est[n], 16 if n == 'Heading 1' else 12, 6, 1.15, alinea=al)
if 'TOC Heading' in [s.name for s in est]: fuente(est['TOC Heading'], tam=14, negrita=True); parrafo(est['TOC Heading'], 12, 6, 1.15, alinea=WD_ALIGN_PARAGRAPH.CENTER)
if 'Source Code' not in [s.name for s in est]:
    sc = est.add_style('Source Code', WD_STYLE_TYPE.PARAGRAPH); sc.base_style = est['Normal']
fuente(est['Source Code'], 'Consolas', 9.5); parrafo(est['Source Code'], 2, 2, 1.0, izq=0.2); sombra(est['Source Code'])
for n in ['Verbatim Char']:
    fuente(est[n], 'Consolas', 10)
for n in ['Hyperlink']:
    fuente(est[n], color=RGBColor(0x1D, 0x4E, 0xD8))

def crear(nombre, base='Normal'):
    s = est.add_style(nombre, WD_STYLE_TYPE.PARAGRAPH); s.base_style = est[base]; return s
r = crear('Rotulo'); fuente(r, tam=12, negrita=True); parrafo(r, 10, 0, 1.15); r.paragraph_format.keep_with_next = True
t = crear('TituloRotulo'); fuente(t, tam=12, cursiva=True); parrafo(t, 0, 4, 1.15); t.paragraph_format.keep_with_next = True
nt = crear('Nota'); fuente(nt, tam=10); parrafo(nt, 8, 10, 1.15)
rf = crear('Referencia'); fuente(rf, tam=12); parrafo(rf, 0, 6, 1.5, izq=1.27, sangria1=-1.27)

sec = d.sections[0]
sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
sec.left_margin = sec.right_margin = sec.top_margin = sec.bottom_margin = Cm(2.54)
d.save(salida)
print('referencia lista:', salida)
