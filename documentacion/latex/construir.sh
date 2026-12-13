#!/usr/bin/env bash
# Construye los PDF (LaTeX) y los DOCX (pandoc) de los tres manuales de Trafiqueishon.
# Requisitos: pdflatex, pandoc >= 3, python3 con python-docx.   Uso: ./construir.sh   (desde esta carpeta)
#   Con entorno virtual:  PY=/ruta/venv/bin/python PANDOC=/ruta/pandoc ./construir.sh
set -e
cd "$(dirname "$0")"
PANDOC=${PANDOC:-pandoc}
PY=${PY:-python3}
MANUALES="Trafiqueishon_Manual_Usuario Trafiqueishon_Manual_Ejecucion Trafiqueishon_Codigo_Fuente"
$PY herramientas/generar_codigo_fuente.py          # vuelve a leer el codigo real y escribe Trafiqueishon_Codigo_Fuente.tex
for m in $MANUALES; do
  pdflatex -interaction=nonstopmode -halt-on-error "$m.tex" >/dev/null
  pdflatex -interaction=nonstopmode -halt-on-error "$m.tex" >/dev/null
  mv "$m.pdf" ..
done
[ -f referencia.docx ] || $PY herramientas/crear_referencia_docx.py "$($PY -c 'import pypandoc;print(pypandoc.get_pandoc_path())' 2>/dev/null || which pandoc)" referencia.docx
for m in $MANUALES; do
  sed 's/>{\\raggedright\\arraybackslash}//g' "$m.tex" > "$m.pandoc.tex"
  $PANDOC "$m.pandoc.tex" -f latex-latex_macros -t docx -M lang=es -M toc-title=Índice --lua-filter=herramientas/apa.lua \
          --reference-doc=referencia.docx --toc --toc-depth=2 --number-sections --syntax-highlighting=none \
          --resource-path=. -o "../$m.docx"
  rm -f "$m.pandoc.tex"
  $PY herramientas/postprocesar_docx.py "../$m.docx"
done
rm -f *.aux *.log *.out *.toc *.lof
echo "Listo: PDF y DOCX en la carpeta documentacion/."
