#!/usr/bin/env python3
"""Ajusta el .docx que genera pandoc: tablas con cuadricula y encabezado sombreado, imagenes centradas y
ancho maximo, y pide a Word que actualice el indice al abrir. Uso: python3 postprocesar_docx.py ARCHIVO.docx"""
import sys
from docx import Document
from docx.shared import Pt, Cm, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ruta = sys.argv[1]
d = Document(ruta)

def bordes(tabla):
    tblPr = tabla._tbl.tblPr
    for t in tblPr.findall(qn('w:tblBorders')): tblPr.remove(t)
    b = OxmlElement('w:tblBorders')
    for lado in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        e = OxmlElement(f'w:{lado}'); e.set(qn('w:val'), 'single'); e.set(qn('w:sz'), '4'); e.set(qn('w:space'), '0'); e.set(qn('w:color'), '9CA3AF'); b.append(e)
    tblPr.append(b)
    m = OxmlElement('w:tblCellMar')
    for lado in ('top', 'bottom'):
        e = OxmlElement(f'w:{lado}'); e.set(qn('w:w'), '40'); e.set(qn('w:type'), 'dxa'); m.append(e)
    for lado in ('left', 'right'):
        e = OxmlElement(f'w:{lado}'); e.set(qn('w:w'), '90'); e.set(qn('w:type'), 'dxa'); m.append(e)
    for t in tblPr.findall(qn('w:tblCellMar')): tblPr.remove(t)
    tblPr.append(m)

def sombrear(celda, color):
    tcPr = celda._tc.get_or_add_tcPr()
    for t in tcPr.findall(qn('w:shd')): tcPr.remove(t)
    s = OxmlElement('w:shd'); s.set(qn('w:val'), 'clear'); s.set(qn('w:color'), 'auto'); s.set(qn('w:fill'), color); tcPr.append(s)

for tabla in d.tables:
    bordes(tabla)
    for i, fila in enumerate(tabla.rows):
        for celda in fila.cells:
            if i == 0: sombrear(celda, 'E5E7EB')
            for p in celda.paragraphs:
                p.paragraph_format.space_after = Pt(1); p.paragraph_format.space_before = Pt(1); p.paragraph_format.line_spacing = 1.0
                for r in p.runs:
                    r.font.size = Pt(10)
                    if i == 0: r.font.bold = True
    if tabla.rows:
        trPr = tabla.rows[0]._tr.get_or_add_trPr(); h = OxmlElement('w:tblHeader'); h.set(qn('w:val'), 'true'); trPr.append(h)

ancho_max = Cm(15.9)
for forma in d.inline_shapes:
    if forma.width > ancho_max:
        r = ancho_max / forma.width; forma.width = int(forma.width * r); forma.height = int(forma.height * r)
for p in d.paragraphs:
    if p._p.findall('.//' + qn('w:drawing')):
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.keep_with_next = False

from docx.text.paragraph import Paragraph
for el in d.element.body.iter(qn('w:p')):
    par = Paragraph(el, d)
    if par.style is not None and (par.style.name == 'TOC Heading' or (par.style.name == 'Heading 1' and par.text.strip() == 'Resumen')):
        par.paragraph_format.page_break_before = True

st = d.settings.element
if st.find(qn('w:updateFields')) is None:
    u = OxmlElement('w:updateFields'); u.set(qn('w:val'), 'true'); st.append(u)
d.save(ruta); print('postprocesado:', ruta)
