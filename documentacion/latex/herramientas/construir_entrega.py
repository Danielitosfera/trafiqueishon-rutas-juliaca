#!/usr/bin/env python3
"""Genera, para cada curso, los tres manuales de la entrega final (instalacion, configuracion y uso) en LaTeX -> PDF y DOCX.
Reutiliza el contenido de Trafiqueishon_Manual_Ejecucion.tex y Trafiqueishon_Manual_Usuario.tex y agrega lo nuevo.
Uso (desde documentacion/latex):  PY=... PANDOC=... python3 herramientas/construir_entrega.py
Salida: documentacion/entrega/<curso>/Manual_*.pdf|docx   (fuente generada en documentacion/latex/entrega/<curso>/)
"""
import os, re, shutil, subprocess, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent.parent          # documentacion/latex
sys.path.insert(0, str(Path(__file__).resolve().parent))
import contenido_nuevo as N
SALIDA = AQUI.parent / "entrega"
PANDOC = os.environ.get("PANDOC", "pandoc")
BASE = ["Hanco Pomari, Beto Cuquin", "Taza Condori, Josue Daniel", "Yujra Ramirez, Luis Fernando", "Mamani Flores, Eberth Paulo"]
CURSOS = {
    "formulacion": ("Formulación y Evaluación de Proyectos", "Roel Dante Gomes Apaza", BASE),
    "dinamica": ("Dinámica de Sistemas", "Tipo Mamani Noé Wilber", BASE + ["Gonzales Yerba, Jean Piere"]),
}
FECHA = "13 de diciembre de 2026"

ejec = (AQUI / "Trafiqueishon_Manual_Ejecucion.tex").read_text()
usu = (AQUI / "Trafiqueishon_Manual_Usuario.tex").read_text()

def seccion(texto, titulo):
    """Devuelve el bloque de \\section{titulo} hasta la siguiente \\section o el entorno de referencias."""
    m = re.search(r"\\section\{" + re.escape(titulo) + r"\}.*?(?=\\section\{|\\begin\{referencias\}|\\end\{document\})", texto, re.S)
    if not m: sys.exit(f"No se encontro la seccion {titulo}")
    return m.group(0)

def referencias(texto):
    return re.search(r"\\begin\{referencias\}.*?\\end\{referencias\}", texto, re.S).group(0)

def con_refs(refs, extra):
    """Agrega referencias y deja el bloque en orden alfabetico (APA 7)."""
    m = re.match(r"(\\begin\{referencias\})(.*)(\\end\{referencias\})", refs, re.S)
    ents = [e.strip() for e in (m.group(2) + "\n\n" + extra).split("\n\n") if e.strip()]
    ents.sort(key=lambda e: re.sub(r"[^a-z]", "", e.lower().replace("á", "a").replace("é", "e")))
    return m.group(1) + "\n" + "\n\n".join(ents) + "\n" + m.group(3)

def marco(titulo_corto, titulo, subtitulo, cuerpo, refs, curso, docente, autores):
    autoria = "\\\\".join(autores) + "\\\\[0.8em]Universidad Nacional de Juliaca\\\\Carrera de Ingeniería de Software y Sistemas\\\\" + curso + "\\\\Docente: " + docente
    return rf"""\documentclass[12pt,a4paper]{{article}}
\usepackage{{trafiqueishon}}
\graphicspath{{{{../../}}{{../../logos/}}}}
\encabezadocorto{{{titulo_corto}}}
\title{{{titulo}\\[0.4em]\large {subtitulo}}}
\author{{{autoria}}}
\date{{{FECHA}}}
\pretitle{{\begin{{center}}\includegraphics[height=2.1cm]{{logo-universidad.png}}\hspace{{1.6cm}}\includegraphics[height=2.2cm]{{logo-carrera.png}}\\[2cm]\LARGE\bfseries}}

\begin{{document}}
\maketitle
\tableofcontents
\clearpage

{cuerpo}

{refs}

\end{{document}}
"""

# ───────────── Manual de instalación ─────────────
WINDOWS = r"""\section{Instalación en Windows y macOS}
Trafiqueishon se probó en Linux. En Windows 10 u 11 funciona igual mediante Docker Desktop con WSL~2 (Docker, s.\,f.): instale Docker Desktop, abra una terminal de Ubuntu (WSL) y repita los pasos de la Opción A dentro de esa terminal. En macOS basta con Docker Desktop. Estas dos rutas \textbf{no se probaron} en esta entrega; la plataforma de referencia es Linux.
"""
PREP_LINUX = r"""\section{Preparar el equipo con Linux}
Los comandos siguientes son para Ubuntu o Debian. Instalan Git y Docker con su plugin de Compose; el JDK y Maven solo hacen falta para la Opción C.

\begin{figure}[H]
\caption{Instalación de Git y Docker en Ubuntu}\label{fig:prep}
\begin{lstlisting}
sudo apt update
sudo apt install -y git curl
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER      # cierre sesión y vuelva a entrar
# Solo para la Opción C (una ventana por servicio):
sudo apt install -y openjdk-17-jdk maven
\end{lstlisting}
\end{figure}
"""
def instalacion(curso, docente, autores):
    res = r"""\section*{Resumen}
Este manual explica cómo instalar y poner en marcha Trafiqueishon – Rutas de Juliaca en una computadora con Linux: qué requisitos tiene, cómo descargar el código desde GitHub, cómo levantar los doce contenedores con Docker Compose o cada servicio en su propia ventana, cómo comprobar que todo funciona, cómo ejecutar las pruebas automáticas y cómo resolver los problemas más comunes. La configuración de claves y variables se explica en el manual de configuración, y el uso de la aplicación, en el manual de uso.

\noindent\textit{Palabras clave:} instalación, Linux, Docker Compose, microservicios, GitHub

"""
    cuerpo = res + seccion(ejec, "Introducción") + PREP_LINUX + seccion(ejec, "Opción A: Docker Compose en la computadora") \
        + seccion(ejec, "Opción C: una ventana de terminal por servicio") + WINDOWS + N.AWS + seccion(ejec, "Qué probar una vez en marcha") \
        + seccion(ejec, "Pruebas automáticas") + seccion(ejec, "Problemas frecuentes") + seccion(ejec, "Subir los cambios a GitHub")
    cuerpo = cuerpo.replace(r"\section{Opción A: Docker Compose en la computadora}", r"\section{Instalación con Docker Compose}") \
                   .replace(r"\section{Opción C: una ventana de terminal por servicio}", r"\section{Instalación con una ventana por servicio}")
    return marco("Manual de instalación", "Trafiqueishon – Rutas de Juliaca: manual de instalación", "Instalación y puesta en marcha en Linux", cuerpo, con_refs(referencias(ejec), N.REFS_EXTRA_INSTAL), curso, docente, autores)

# ───────────── Manual de configuración ─────────────
INTRO_CFG = r"""\section{Introducción}
Este documento sigue las normas de la séptima edición del manual de la American Psychological Association (2020). Explica \textbf{qué se puede configurar} en Trafiqueishon y dónde se cambia cada cosa, sin necesidad de modificar el código.

\subsection{Dónde vive la configuración}
La configuración está repartida en tres lugares, resumidos en la \autoref{tab:donde}. Conviene saber a cuál acudir antes de tocar algo.

\begin{longtable}{@{}>{\raggedright\arraybackslash}p{3.8cm}>{\raggedright\arraybackslash}p{4.0cm}>{\raggedright\arraybackslash}p{7.4cm}@{}}
\caption{Los tres lugares de configuración}\label{tab:donde}\\
\toprule
Lugar & Archivo & Qué contiene\\
\midrule
\endhead
Secretos y valores del entorno & \texttt{.env} (copia de \texttt{.env.example}) & Claves de las bases, usuario y token de GitHub, dirección de la página, modo de demostración.\\
Orquestación & \texttt{docker-compose.yml} y \texttt{docker-compose.local.yml} & Qué contenedores existen, sus puertos y el orden de arranque.\\
Configuración de cada servicio & Repositorio \texttt{trafiqueishon-rutas-juliaca-config}, carpeta \texttt{config-data/} & Un archivo \texttt{.yml} por servicio (conexión a su base, puertos, parámetros).\\
\bottomrule
\end{longtable}

\subsection{Los servicios y sus puertos}
La \autoref{tab:puertos} resume qué escucha en cada puerto. Solo el Gateway (8080) y la página (4200) deben ser visibles desde fuera de la máquina.

\begin{longtable}{@{}>{\raggedright\arraybackslash}p{4.6cm}>{\raggedright\arraybackslash}p{2.0cm}>{\raggedright\arraybackslash}p{3.4cm}>{\raggedright\arraybackslash}p{5.2cm}@{}}
\caption{Puertos y bases de datos}\label{tab:puertos}\\
\toprule
Componente & Puerto & Base de datos & Exposición\\
\midrule
\endhead
\texttt{ms-frontend} (página) & 4200 & -- & Pública\\
\texttt{ms-gateway-server} & 8080 & -- & Pública (única puerta de la API)\\
\texttt{ms-config-server} & 7070 & Repositorio Git & Interna; no abrir a internet\\
\texttt{ms-eureka-server} & 8761 & -- & Interna; no abrir a internet\\
\texttt{ms-rutas-service} & 8081 (8082) & PostgreSQL + PostGIS (5433 en local) & Interna\\
\texttt{ms-flota-service} & 8083 & MySQL (3307 en local) & Interna\\
\texttt{ms-seguimiento-service} & 8084 & Redis (6380 en local) & Interna\\
\texttt{ms-pasajeros-service} & 8085 & MongoDB (27018 en local) & Interna\\
\bottomrule
\end{longtable}
"""
CONFIG_SERVER = r"""\section{El servidor de configuración}
Los siete programas Java no guardan su configuración dentro del código: la piden al \textit{Config Server} (Spring, s.\,f.) cuando arrancan. Esto permite cambiar un valor sin recompilar.

\begin{longtable}{@{}>{\raggedright\arraybackslash}p{3.4cm}>{\raggedright\arraybackslash}p{11.8cm}@{}}
\caption{Perfiles del servidor de configuración}\label{tab:perfiles}\\
\toprule
Perfil & Cuándo se usa\\
\midrule
\endhead
\texttt{native} & Prueba local (\texttt{docker-compose.local.yml}): lee la carpeta hermana \texttt{../trafiqueishon-rutas-juliaca-config}. No necesita internet.\\
\texttt{git} (por defecto en el \texttt{docker-compose.yml}) & Despliegue real: clona el repositorio de configuración de GitHub con un token.\\
\bottomrule
\end{longtable}

\subsection{Cómo cambiar un valor}
\begin{enumerate}
\item Abra el archivo del servicio en \texttt{config-data/} (por ejemplo, \texttt{ms-seguimiento-service-development.yml}).
\item Edite el valor y guarde.
\item En local (perfil \texttt{native}) reinicie el servicio: \texttt{docker compose restart ms-seguimiento-service}. En GitHub (perfil \texttt{git}), suba el cambio con \texttt{git push} y reinicie el servicio.
\end{enumerate}

\begin{figure}[H]
\caption{Comprobación de lo que entrega el Config Server}\label{fig:cfgcheck}
\begin{lstlisting}
curl -s -u root:SU_CONFIG_PASSWORD localhost:7070/ms-seguimiento-service/development | head -c 400
\end{lstlisting}
\end{figure}
"""
DEMO = r"""\section{Modo de demostración y modo real}
La variable \texttt{SIMULACION} decide de dónde salen las micros del mapa.

\begin{longtable}{@{}>{\raggedright\arraybackslash}p{3.2cm}>{\raggedright\arraybackslash}p{12.0cm}@{}}
\caption{Valores de \texttt{SIMULACION}}\label{tab:sim}\\
\toprule
Valor & Efecto\\
\midrule
\endhead
\texttt{true} & \texttt{ms-seguimiento-service} mueve 32 micros virtuales por los trazados. Es lo que se usa para la demostración, porque no hace falta que haya choferes.\\
\texttt{false} & Solo se muestran micros que envían su posición real (\texttt{POST /seguimiento/posicion}). Es el valor de producción.\\
\bottomrule
\end{longtable}

\begin{nota}\textit{Nota.} Otras dos variables dependen de dónde se publique la página: \texttt{FRONTEND\_URL} (la usa el Gateway para permitir el acceso desde esa dirección, CORS) y el argumento de construcción \texttt{API\_URL} (la dirección pública del Gateway que el navegador usará; se fija al compilar el frontend).\end{nota}
"""
SEGURIDAD = r"""\section{Seguridad de la configuración}
\begin{itemize}
\item \textbf{Claves reales.} Los valores \texttt{123456} del repositorio de configuración son solo de desarrollo; en un servidor se sobrescriben con \texttt{DB\_PASSWORD} y \texttt{CONFIG\_PASSWORD}.
\item \textbf{El \texttt{.env} no se sube a Git.} Está en el \texttt{.gitignore}. Si un token se filtra, se revoca en GitHub.
\item \textbf{Repositorio de configuración privado} y con un token de solo lectura.
\item \textbf{Puertos cerrados.} No abra a internet el 7070, el 8761 ni los de las bases de datos.
\item \textbf{HTTPS.} El GPS del celular y la instalación como aplicación exigen \texttt{https://}; se logra con un dominio y un servidor intermedio como Caddy.
\item \textbf{Limitación conocida.} Esta versión \textbf{no tiene inicio de sesión} para las pantallas de administración (rutas, empresas y micros): quien conozca la dirección puede abrirlas. Antes de publicar el servicio hay que protegerlas (por ejemplo, validando un inicio de sesión en el Gateway). El ingreso con Google tampoco está integrado.
\end{itemize}
"""
def configuracion(curso, docente, autores):
    res = r"""\section*{Resumen}
Este manual explica cómo configurar Trafiqueishon – Rutas de Juliaca: dónde está cada parámetro (el archivo \texttt{.env}, el Docker Compose y el repositorio de configuración), qué hacen las variables de entorno, cómo funciona el servidor de configuración con sus perfiles local y de GitHub, cómo alternar entre el modo de demostración y el modo real, cómo prepararlo para Azure y qué precauciones de seguridad se necesitan. La instalación se explica en el manual de instalación, y el uso de la aplicación, en el manual de uso.

\noindent\textit{Palabras clave:} configuración, variables de entorno, Spring Cloud Config, Docker Compose, seguridad

"""
    optb = seccion(ejec, "Opción B: Docker Compose leyendo la configuración de GitHub").replace(
        r"\section{Opción B: Docker Compose leyendo la configuración de GitHub}", r"\section{Variables de entorno y configuración desde GitHub}")
    cuerpo = res + INTRO_CFG + optb + CONFIG_SERVER + DEMO + N.ACCESO_CFG + seccion(ejec, "Despliegue en Azure") + N.CLOUDFLARE_CFG + N.CAPACIDAD_CFG + seccion(ejec, "Mantenimiento") + N.SEGURIDAD_NUEVA
    refs = r"""\begin{referencias}
American Psychological Association. (2020). \textit{Publication manual of the American Psychological Association} (7.ª ed.). https://doi.org/10.1037/0000165-000

Docker. (s.\,f.). \textit{Docker Compose overview}. Docker Docs. https://docs.docker.com/compose/

Microsoft. (s.\,f.). \textit{Azure Virtual Machines documentation}. Microsoft Learn. https://learn.microsoft.com/azure/virtual-machines/

Spring. (s.\,f.). \textit{Spring Cloud}. https://spring.io/projects/spring-cloud
\end{referencias}"""
    refs = con_refs(refs, N.REFS_EXTRA_CFG)
    return marco("Manual de configuración", "Trafiqueishon – Rutas de Juliaca: manual de configuración", "Variables, servidor de configuración y seguridad", cuerpo, refs, curso, docente, autores)

# ───────────── Manual de uso ─────────────
PWA = r"""\subsection{Instalarlo como aplicación en el celular}
Trafiqueishon es una \textit{aplicación web progresiva} (PWA): se instala desde el navegador, sin tienda de aplicaciones, y queda con su ícono en la pantalla de inicio. Funciona en Android y en iPhone. La dirección debe abrirse por \texttt{https://} (\autoref{tab:instalarpwa}).

\begin{longtable}{@{}>{\raggedright\arraybackslash}p{3.6cm}>{\raggedright\arraybackslash}p{11.6cm}@{}}
\caption{Cómo instalar la aplicación en el celular}\label{tab:instalarpwa}\\
\toprule
Teléfono & Pasos\\
\midrule
\endhead
Android (Chrome) & Abra la dirección. Toque el menú de tres puntos y elija «Instalar aplicación» (o «Agregar a la pantalla principal»). Confirme.\\
iPhone (Safari) & Abra la dirección. Toque el botón Compartir y elija «Agregar a pantalla de inicio».\\
\bottomrule
\end{longtable}

Después de instalarla, el ícono «Rutas Juliaca» abre el mapa a pantalla completa. Los tiempos y las posiciones de las micros siempre se piden en vivo; solo la carcasa de la aplicación se guarda para abrir más rápido.
"""
def uso(curso, docente, autores):
    cuerpo = usu[usu.index(r"\section*{Resumen}"):usu.index(r"\begin{referencias}")]
    def reemplazar(texto, desde, hasta, nuevo):
        i = texto.index(desde); j = texto.index(hasta, i)
        return texto[:i] + nuevo + texto[j:]
    cuerpo = reemplazar(cuerpo, r"\subsection{¿Para quién es este manual?}", r"\subsection{Palabras que se usan", N.ROLES)
    cuerpo = cuerpo.replace(r"\section{Guía del pasajero}", N.COMO_ENTRAR + r"\section{Guía del pasajero}", 1)
    cuerpo = cuerpo.replace(r"\subsection{Decir dónde está}", N.BOTONES_MAPA + "\n" + r"\subsection{Decir dónde está}", 1)
    cuerpo = cuerpo.replace(r"\subsection{Usarlo en el celular}", N.ALIAS_PASAJERO + r"\subsection{Usarlo en el celular}", 1)
    cuerpo = reemplazar(cuerpo, r"\section{Guía del administrador}", r"\subsection{Rutas}", N.GUIA_CHOFER + N.ADMIN_INTRO + N.ADMIN_BOTONES)
    cuerpo = cuerpo.replace(r"\section{Datos y privacidad}", N.CHOFERES_ADMIN + r"\section{Datos y privacidad}", 1)
    cuerpo = reemplazar(cuerpo, r"\section{Datos y privacidad}", r"\section{Problemas frecuentes}", N.DATOS_PRIV)
    filas = "".join(" & ".join(f) + "\\\\\n" for f in N.FILAS_PROBLEMAS)
    k = cuerpo.rindex(r"\bottomrule"); cuerpo = cuerpo[:k] + filas + cuerpo[k:]
    cuerpo = cuerpo.replace(r"\section{Guía del chofer}", PWA + "\n" + r"\section{Guía del chofer}", 1)
    cuerpo = cuerpo.replace("Este manual explica, con palabras sencillas", "Este manual de uso explica, con palabras sencillas", 1)
    return marco("Manual de uso", "Trafiqueishon – Rutas de Juliaca: manual de uso", "¿Mi micro va a pasar y cuánto falta?", cuerpo, referencias(usu), curso, docente, autores)

def codigo(curso, docente, autores):
    """Manual del codigo fuente: lo escribe generar_codigo_fuente.py leyendo el codigo real; aqui solo se le pone la portada del curso."""
    t = (AQUI / "Trafiqueishon_Codigo_Fuente.tex").read_text()
    cuerpo = t[t.index(r"\tableofcontents"):]
    autoria = "\\\\".join(autores) + "\\\\[0.8em]Universidad Nacional de Juliaca\\\\Carrera de Ingeniería de Software y Sistemas\\\\" + curso + "\\\\Docente: " + docente
    return rf"""\documentclass[12pt,a4paper]{{article}}
\usepackage{{trafiqueishon}}
\graphicspath{{{{../../}}{{../../logos/}}}}
\encabezadocorto{{Manual del código fuente}}
\title{{Trafiqueishon – Rutas de Juliaca: manual del código fuente\\[0.4em]\large Arquitectura de microservicios, algoritmos y código}}
\author{{{autoria}}}
\date{{{FECHA}}}
\pretitle{{\begin{{center}}\includegraphics[height=2.1cm]{{logo-universidad.png}}\hspace{{1.6cm}}\includegraphics[height=2.2cm]{{logo-carrera.png}}\\[2cm]\LARGE\bfseries}}

\begin{{document}}
\maketitle
{cuerpo}"""

GENERADORES = {"Manual_Instalacion": instalacion, "Manual_Configuracion": configuracion, "Manual_Uso": uso, "Manual_Codigo_Fuente": codigo}

def compilar(carpeta: Path, nombre: str):
    for _ in range(2):
        r = subprocess.run(["pdflatex", "-interaction=nonstopmode", "-halt-on-error", f"{nombre}.tex"], cwd=carpeta, capture_output=True, text=True, errors="replace", env={**os.environ, "TEXINPUTS": f"{AQUI}:"})
        if r.returncode: sys.exit(r.stdout[-2500:])

def logos_docx(ruta):
    from docx import Document
    from docx.shared import Cm
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    d = Document(ruta); primero = d.paragraphs[0]
    p = primero.insert_paragraph_before(""); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(AQUI / "logos/logo-universidad.png"), height=Cm(2.0)); p.add_run("      ")
    p.add_run().add_picture(str(AQUI / "logos/logo-carrera.png"), height=Cm(2.1))
    d.save(ruta)

def main():
    py = os.environ.get("PY", "python3")
    ref = AQUI / "referencia.docx"
    if not ref.exists():
        subprocess.run([py, str(AQUI / "herramientas/crear_referencia_docx.py"), PANDOC, str(ref)], check=True)
    for clave, (curso, docente, autores) in CURSOS.items():
        src = AQUI / "entrega" / clave; src.mkdir(parents=True, exist_ok=True)
        out = SALIDA / clave; out.mkdir(parents=True, exist_ok=True)
        for nombre, gen in GENERADORES.items():
            (src / f"{nombre}.tex").write_text(gen(curso, docente, autores))
            compilar(src, nombre)
            shutil.move(src / f"{nombre}.pdf", out / f"{nombre}.pdf")
            tmp = src / f"{nombre}.pandoc.tex"
            tmp.write_text(re.sub(r">\{\\raggedright\\arraybackslash\}", "", (src / f"{nombre}.tex").read_text()))
            subprocess.run([PANDOC, tmp.name, "-f", "latex-latex_macros", "-t", "docx", "-M", "lang=es", "-M", "toc-title=Índice",
                            f"--lua-filter={AQUI / 'herramientas/apa.lua'}", f"--reference-doc={ref}", "--toc", "--toc-depth=2", "--number-sections",
                            "--syntax-highlighting=none", f"--resource-path={AQUI}:{AQUI / 'logos'}", "-o", str(out / f"{nombre}.docx")], cwd=src, check=True)
            tmp.unlink()
            subprocess.run([py, str(AQUI / "herramientas/postprocesar_docx.py"), str(out / f"{nombre}.docx")], check=True)
            logos_docx(out / f"{nombre}.docx")
            for e in ("aux", "log", "out", "toc", "lof"): (src / f"{nombre}.{e}").unlink(missing_ok=True)
            print("OK", clave, nombre)

if __name__ == "__main__":
    main()
