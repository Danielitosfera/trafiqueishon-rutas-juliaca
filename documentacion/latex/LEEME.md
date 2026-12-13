# Manuales de Trafiqueishon (LaTeX → PDF y DOCX)

Tres manuales: **Usuario**, **Ejecución** y **Código fuente**. La fuente de verdad son los `.tex` de esta carpeta:
el PDF sale de LaTeX y el DOCX se genera desde el mismo `.tex` con pandoc, así que **edite el `.tex` y reconstruya**
(no edite el DOCX si piensa volver a generarlo).

- `Trafiqueishon_Manual_Usuario.tex` y `Trafiqueishon_Manual_Ejecucion.tex`: se escriben a mano.
- `Trafiqueishon_Codigo_Fuente.tex`: **lo genera** `herramientas/generar_codigo_fuente.py` leyendo el código real
  (líneas, archivos y pruebas se recalculan). No lo edite a mano: cambie el script.
- Portada (universidad, docente, autores, fecha): líneas `\title`, `\author` y `\date` al inicio de cada `.tex`
  (para agregar nombres de autores, añádalos en `\author{...}` separados por `\\`).
- Capturas: `capturas/*.png`. Para cambiar una, reemplace el archivo con el mismo nombre y reconstruya.

## Reconstruir
Requisitos: `pdflatex` (TeX Live con babel-spanish, tgtermes, tgcursor, listings, longtable, titling), `pandoc` ≥ 3.1 y Python 3 con `python-docx`.
```bash
cd documentacion/latex
./construir.sh
# sin pandoc instalado:  python3 -m venv v && v/bin/pip install pypandoc_binary python-docx
#   PY=v/bin/python PANDOC=$(v/bin/python -c 'import pypandoc;print(pypandoc.get_pandoc_path())') ./construir.sh
```
Genera en `documentacion/` los PDF y DOCX de los tres manuales. Al abrir un DOCX, Word pregunta si actualiza los campos: responda **Sí** para que se llene el índice.
