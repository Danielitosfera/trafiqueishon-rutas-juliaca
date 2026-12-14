#!/usr/bin/env python3
r"""Genera Trafiqueishon_Codigo_Fuente.tex leyendo el codigo REAL del proyecto (nada se copia a mano).
Las cifras (lineas por modulo, pruebas) se calculan al ejecutar, de modo que basta volver a correr
./construir.sh despues de cambiar el codigo para que el manual quede al dia.
Uso: python3 herramientas/generar_codigo_fuente.py   (desde la carpeta documentacion/latex)"""
import pathlib
import re
import unicodedata

AQUI = pathlib.Path(__file__).resolve().parent.parent          # documentacion/latex
APP = AQUI.parent.parent                                        # trafiqueishon-rutas-juliaca
CFG = APP.parent / 'trafiqueishon-rutas-juliaca-config'

# ----------------------------------------------------------------------------- que se incluye
EXT = {'.java', '.ts', '.html', '.yml', '.conf'}
EXCLUIR = ('node_modules', 'target', 'dist', '.angular', '/public/', '.spec.ts')

MODULOS = [
    ('ms-config-server', 'Servidor de configuración',
     'Entrega a cada servicio su archivo de configuración desde un repositorio de Git (o desde una carpeta local en pruebas). Está protegido con usuario y clave.'),
    ('ms-eureka-server', 'Servidor de registro (Eureka)',
     'Libreta de direcciones del sistema: cada servicio se anota al arrancar y los demás lo encuentran por su nombre, sin saber su dirección.'),
    ('ms-gateway-server', 'Puerta de enlace (Gateway)',
     'Único punto de entrada para el navegador. Reparte cada petición al servicio correcto por su nombre (\\texttt{lb://}), balancea la carga entre instancias y habilita CORS para el frontend. Además es la puerta de seguridad: valida el token de cada petición, aplica los límites por IP, bloquea los intentos de clave repetidos y administra los códigos de los choferes.'),
    ('ms-rutas-service', 'Servicio de rutas (PostgreSQL + PostGIS)',
     'Guarda las rutas, sus paraderos con coordenadas y los trazados de ida y vuelta como líneas geográficas. Responde cuáles son las rutas y paraderos más cercanos a un punto, usando consultas espaciales de PostGIS.'),
    ('ms-flota-service', 'Servicio de flota (MySQL)',
     'Administra empresas, choferes, micros y asignaciones con integridad referencial. Cada micro guarda además su aspecto en el mapa. Valida la ruta de la micro consultando al servicio de rutas con Feign, protegido por un cortacircuitos.'),
    ('ms-seguimiento-service', 'Servicio de seguimiento (Redis)',
     'Recibe la posición de cada micro, la guarda en Redis con vencimiento automático y calcula el tiempo de llegada a un paradero proyectando la micro sobre el trazado de su ruta. Incluye un simulador de micros virtuales para demostraciones.'),
    ('ms-pasajeros-service', 'Servicio de pasajeros (MongoDB)',
     'Guarda un perfil anónimo con favoritos y, solo si el pasajero lo activa, un historial de viajes que se borra solo a los 90 días.'),
    ('ms-frontend', 'Aplicación web (Angular 22)',
     'Mapa del pasajero con las rutas cercanas y las micros en vivo; pantalla de ingreso con tres modos (pasajero, chofer, administrador); pantalla del chofer que comparte el GPS; y las pantallas del administrador (rutas, empresas, micros y códigos de chofer). Es una aplicación web progresiva (PWA) instalable. Incluye cuatro interceptores HTTP (acceso, carga, errores y cabeceras) y una guarda de rutas por rol.'),
]

# descripcion de cada archivo: "modulo:Archivo" tiene prioridad sobre "Archivo"
DESC = {
    'MsConfigServerApplication.java': 'Arranque del Config Server (\\texttt{@EnableConfigServer}).',
    'MsEurekaServerApplication.java': 'Arranque del servidor de registro (\\texttt{@EnableEurekaServer}).',
    'MsGatewayServerApplication.java': 'Arranque del Gateway; descubre servicios en Eureka.',
    'MsRutasServiceApplication.java': 'Arranque del servicio de rutas.',
    'MsFlotaServiceApplication.java': 'Arranque del servicio de flota; activa los clientes Feign.',
    'MsSeguimientoServiceApplication.java': 'Arranque del servicio de seguimiento; activa Feign y las tareas programadas.',
    'MsPasajerosServiceApplication.java': 'Arranque del servicio de pasajeros.',
    'application.yml': 'Configuración mínima de arranque: nombre del servicio y dirección del Config Server (el resto se descarga de él).',
    'Dockerfile': 'Construcción de la imagen en dos etapas (compilación y ejecución) con usuario sin privilegios.',
    'RutaController.java': 'Interfaz REST de rutas: CRUD, rutas cercanas, trazados y paraderos de cada sentido.',
    'ParaderoController.java': 'Interfaz REST de paraderos: CRUD y paraderos cercanos a un punto.',
    'RutaDto.java': 'Datos que viajan entre cliente y servicio para una ruta.',
    'RutaCercanaDto.java': 'Ruta con su distancia en metros al punto consultado y sus trazados.',
    'TrazadoDto.java': 'Trazado de un sentido como lista de coordenadas.',
    'ParaderoDto.java': 'Datos de un paradero con sus coordenadas.',
    'ParadaDeRutaDto.java': 'Paradero con su orden dentro de una ruta.',
    'AsignarParaderosRequest.java': 'Petición para fijar los paraderos de una ruta y su orden.',
    'Paradero.java': 'Entidad paradero con un punto geográfico (SRID 4326).',
    'Ruta.java': 'Entidad ruta: código, nombre y color.',
    'RutaParadero.java': 'Relación ordenada entre ruta y paradero, por sentido.',
    'Trazado.java': 'Entidad con la línea geográfica (\\texttt{LineString}) de un sentido de la ruta.',
    'Sentido.java': 'Enumeración IDA / VUELTA.',
    'ManejadorErrores.java': 'Convierte las excepciones en respuestas HTTP claras (404, 400, 409).',
    'Geometrias.java': 'Funciones geométricas: creación de puntos y líneas, longitud y simplificación de trazados.',
    'ParaderoRepository.java': 'Consultas a la base, incluidas las espaciales de PostGIS (paraderos cercanos).',
    'RutaParaderoRepository.java': 'Acceso a la relación ruta--paradero.',
    'RutaRepository.java': 'Acceso a rutas, incluida la consulta de las más cercanas a un punto.',
    'TrazadoRepository.java': 'Acceso a los trazados por ruta y sentido.',
    'CargaInicial.java': 'Siembra, si la base está vacía, 8 líneas y 28 paraderos reales de Juliaca con la paleta de colores del proyecto.',
    'ParaderoService.java': 'Contrato del servicio de paraderos.',
    'RutaService.java': 'Contrato del servicio de rutas.',
    'ParaderoServiceImpl.java': 'Lógica de paraderos: validaciones y búsqueda por radio.',
    'RutaServiceImpl.java': 'Lógica de rutas: trazados, paraderos por sentido y rutas más cercanas.',
    'AsignacionController.java': 'Interfaz REST de asignaciones chofer--micro por fecha y turno.',
    'ChoferController.java': 'Interfaz REST de choferes.',
    'EmpresaController.java': 'Interfaz REST de empresas.',
    'MicroController.java': 'Interfaz REST de micros y del listado de apariencias para el mapa (con caché de 30 s).',
    'Requests.java': 'Objetos de entrada validados con Jakarta Validation (formato de colores, tamaños máximos).',
    'Responses.java': 'Objetos de salida, incluido el aspecto de la micro (\\texttt{Apariencia}).',
    'Asignacion.java': 'Entidad asignación de un chofer a una micro en una fecha y turno.',
    'Chofer.java': 'Entidad chofer, perteneciente a una empresa.',
    'Empresa.java': 'Entidad empresa con RUC único.',
    'EstadoMicro.java': 'Enumeración del estado de una micro.',
    'Micro.java': 'Entidad micro: placa única, capacidad, ruta, empresa y aspecto (tipo, pintura, colores, cartel, número de línea).',
    'Pintura.java': 'Enumeración COMPLETO / FRANJA / DOS\\_TONOS.',
    'TipoVehiculo.java': 'Enumeración BUS / CUSTER / COMBI.',
    'Turno.java': 'Enumeración de turnos de trabajo.',
    'ms-flota-service:RutaDto.java': 'Copia mínima de la ruta que devuelve el servicio de rutas.',
    'ms-seguimiento-service:RutaFeignFallbackFactory.java': 'Respuesta alternativa cuando el servicio de rutas no responde (cortacircuitos).',
    'ms-flota-service:RutaFeignFallbackFactory.java': 'Respuesta alternativa cuando el servicio de rutas no responde: la micro se acepta y la ruta dice «Servicio no disponible».',
    'ms-flota-service:RutaFeign.java': 'Cliente Feign declarativo hacia \\texttt{ms-rutas-service}.',
    'ms-seguimiento-service:RutaFeign.java': 'Cliente Feign hacia \\texttt{ms-rutas-service} para obtener trazados y paraderos.',
    'AsignacionRepository.java': 'Acceso a asignaciones.',
    'ChoferRepository.java': 'Acceso a choferes.',
    'EmpresaRepository.java': 'Acceso a empresas, incluida la búsqueda por RUC.',
    'MicroRepository.java': 'Acceso a micros, incluida la búsqueda por placa.',
    'CargaDemo.java': 'Crea tres empresas y 32 micros de demostración (\\texttt{SIM-L\\ldots}) con aspectos distintos para el mapa.',
    'FlotaService.java': 'Contrato del servicio de flota.',
    'FlotaServiceImpl.java': 'Lógica de flota: unicidad de placa y RUC, asignaciones de una misma empresa, validación de la ruta por Feign y normalización del aspecto.',
    'SeguimientoController.java': 'Interfaz REST: recibir posiciones, micros en vivo, micros cercanas y tiempo de llegada (ETA).',
    'ms-seguimiento-service:Dtos.java': 'Objetos de entrada y salida del seguimiento: posición, micro en vivo, llegada y ETA.',
    'ms-pasajeros-service:Dtos.java': 'Objetos de entrada y salida de pasajeros.',
    'ms-gateway-server:application.yml': 'Arranque del Gateway y variables de seguridad (usuario y clave del administrador, secreto del token, límites por IP, Cloudflare); los secretos vienen de variables de entorno.',
    'Jwt.java': 'Token firmado HS256 sin dependencias externas: crea y valida (firma, vencimiento) la sesión de 8 horas; compara firmas en tiempo constante.',
    'CodigosChofer.java': 'Códigos de acceso de los choferes (8 caracteres sin letras ambiguas) que emite y revoca el administrador; se guardan en un archivo del volumen del Gateway.',
    'Autenticacion.java': 'Verifica usuario y clave del administrador o el código del chofer, emite el token y bloquea la IP 5 minutos tras 5 fallos; un código revocado invalida la sesión del chofer.',
    'LimiteTasa.java': 'Limitador por IP con ventana de un minuto; descarta lo viejo para no crecer sin fin.',
    'AutorizacionFilter.java': 'Primer filtro del Gateway: aplica los límites y exige el rol correcto según el método y la ruta (lectura pública; cambios solo el administrador; posición chofer o administrador). Lo no listado exige administrador.',
    'ClienteIp.java': 'Obtiene la IP real del visitante; solo confía en la cabecera de Cloudflare si se activó \\texttt{CONFIAR\\_CLOUDFLARE}.',
    'PropiedadesSeguridad.java': 'Valores de seguridad leídos de la configuración (límites, duración de la sesión, origen permitido).',
    'SeguridadConfig.java': 'Crea los componentes de seguridad; si faltan la clave o el secreto, genera unos temporales y lo advierte en el registro.',
    'AuthController.java': 'Interfaz de acceso: inicio de sesión, quién soy, y alta, listado y revocación de códigos de chofer.',
    'SeguridadTest.java': 'Pruebas del token, del bloqueo por intentos, de los códigos de chofer, del limitador y de la tabla de permisos.',
    'auth.service.ts': 'Sesión del administrador o chofer: inicia y cierra sesión, guarda el token y detecta si venció.',
    'pasajero.service.ts': 'Alias anónimo del pasajero: se crea al elegir una línea, guarda consultas solo si se activa «Ayudar a mejorar» y puede borrarse todo.',
    'auth.interceptor.ts': 'Interceptor: agrega el token a cada llamada al Gateway y cierra la sesión si responde 401.',
    'rol.guard.ts': 'Guarda de rutas: solo deja abrir una pantalla a quien tiene el rol necesario.',
    'login-page.ts': 'Lógica de la pantalla Ingresar (tres modos) y manejo de errores de inicio de sesión.',
    'login-page.html': 'Plantilla de Ingresar: pestañas Pasajero, Chofer y Administrador.',
    'chofer-page.ts': 'Pantalla del chofer: elige micro y sentido y envía su GPS cada 4 s; mantiene la pantalla encendida.',
    'chofer-page.html': 'Plantilla de la pantalla del chofer.',
    'choferes-page.ts': 'Pantalla del administrador para emitir y revocar códigos de chofer.',
    'choferes-page.html': 'Plantilla de la pantalla de choferes.',
    'Recorrido.java': 'Recorrido de una ruta como polilínea con distancias acumuladas; proyecta un punto sobre ella y mide metros a lo largo del trazado.',
    'EtaService.java': 'Calcula cuánto falta para que cada micro llegue a un paradero y arma el mensaje de aviso.',
    'PosicionService.java': 'Guarda y consulta las posiciones en Redis (índice geográfico, vencimiento a 90 s).',
    'RecorridoCache.java': 'Guarda los trazados ya convertidos a recorrido durante 10 minutos para no pedirlos a cada consulta.',
    'Simulador.java': 'Mueve 32 micros virtuales por los trazados cada pocos segundos (solo con \\texttt{SIMULACION=true}).',
    'PasajeroController.java': 'Interfaz REST del perfil, los favoritos y el historial del pasajero.',
    'Pasajero.java': 'Documento de MongoDB: alias, proveedor de identidad, favoritos y preferencia de historial.',
    'Viaje.java': 'Documento de viaje con índice de vencimiento (TTL) de 90 días.',
    'PasajeroRepository.java': 'Acceso a pasajeros.',
    'ViajeRepository.java': 'Acceso a viajes.',
    'PasajeroService.java': 'Lógica de privacidad: el historial no se guarda hasta que se activa y se borra al desactivarlo o eliminar la cuenta.',
    'nginx.conf': 'Servidor web del frontend: rutas de Angular, compresión y caché del mapa de calles.',
    'app.config.ts': 'Configuración de la aplicación: rutas, cliente HTTP y los cuatro interceptores.',
    'app.routes.ts': 'Rutas de la aplicación; las pantallas del administrador y del chofer están protegidas por rol.',
    'app.ts': 'Componente raíz: barra superior (oculta en el mapa) y botón de tema.',
    'app.html': 'Plantilla de la barra superior y de las notificaciones.',
    'contexto.ts': 'Marca las peticiones «silenciosas» (consultas de fondo del mapa) para que no muestren carga ni errores.',
    'error.interceptor.ts': 'Interceptor: convierte los errores HTTP en avisos legibles para el usuario.',
    'headers.interceptor.ts': 'Interceptor: agrega cabeceras comunes a cada petición.',
    'loading.interceptor.ts': 'Interceptor: muestra el indicador de carga durante las peticiones.',
    'empresa.ts': 'Modelo de datos de empresa.',
    'micro.ts': 'Modelo de datos de micro y de su apariencia.',
    'ruta.ts': 'Modelo de datos de ruta.',
    'empresa-page.html': 'Pantalla de empresas: formulario y tabla.',
    'empresa-page.ts': 'Lógica de la pantalla de empresas (CRUD).',
    'mapa-page.html': 'Panel flotante del pasajero: líneas, micro más cercana, tiempos y paraderos.',
    'mapa-page.ts': 'Lógica del mapa: calles locales, ubicación, rutas cercanas, trazado de ida y vuelta, paraderos y micros en vivo con movimiento suave.',
    'micro-page.html': 'Pantalla de micros: formulario, personalizador con vista previa y tabla.',
    'micro-page.ts': 'Lógica de la pantalla de micros y del personalizador de aspecto.',
    'ruta-page.html': 'Pantalla de rutas: formulario y tabla.',
    'ruta-page.ts': 'Lógica de la pantalla de rutas (CRUD).',
    'empresa.service.ts': 'Cliente HTTP de empresas.',
    'loading.service.ts': 'Estado del indicador de carga.',
    'mapa.service.ts': 'Cliente HTTP del mapa: rutas cercanas, micros en vivo, ETA y apariencias.',
    'micro.service.ts': 'Cliente HTTP de micros.',
    'notificacion.service.ts': 'Avisos emergentes de éxito y de error.',
    'ruta.service.ts': 'Cliente HTTP de rutas.',
    'tema.service.ts': 'Tres temas de color (Clásico, Oscuro, Claro) recordados en el navegador.',
    'vehiculo.ts': 'Dibujo de la micro: círculo de color con borde blanco y bus de frente (oscuro si la micro es clara); paleta y validación de colores.',
    'environment.ts': 'Dirección del Gateway para producción.',
    'environment.development.ts': 'Dirección del Gateway para desarrollo.',
    'index.html': 'Página base de Angular.',
    'main.ts': 'Punto de arranque de la aplicación.',
    'ms-eureka-server-development.yml': 'Configuración de Eureka.',
    'ms-flota-service-development.yml': 'Configuración de flota: MySQL, Feign, Resilience4j y carga de demostración.',
    'ms-gateway-server-development.yml': 'Configuración del Gateway: rutas \\texttt{lb://} y CORS.',
    'ms-pasajeros-service-development.yml': 'Configuración de pasajeros: MongoDB.',
    'ms-rutas-service-development.yml': 'Configuración de rutas: PostgreSQL con PostGIS.',
    'ms-seguimiento-service-development.yml': 'Configuración de seguimiento: Redis, simulación y umbral de espera larga.',
}

# caracteres que pdflatex no puede imprimir en un bloque de codigo
REEMPLAZOS = {'🚌': '[bus]', '🚐': '[combi]', '▲': '^', '‹': '<', '›': '>', '⋯': '...', '→': '->', '←': '<-', '±': '+/-',
              '°': 'o', '×': 'x', '≥': '>=', '≤': '<=', '−': '-', '“': '"', '”': '"', '‘': "'", '’': "'", '✓': 'v',
              '●': '*', '•': '*', '⇄': '<->', '…': '...', '—': '--', '–': '-', '\u00a0': ' ', '\u200b': '', '\ufe0f': ''}
LITERATE_OK = set('áéíóúÁÉÍÓÚñÑüÜ¿¡·')


def limpiar(codigo: str) -> str:
    codigo = codigo.replace('\t', '    ')
    for k, v in REEMPLAZOS.items():
        codigo = codigo.replace(k, v)
    salida = []
    for c in codigo:
        if ord(c) < 128 or c in LITERATE_OK:
            salida.append(c)
        else:
            nombre = unicodedata.normalize('NFKD', c).encode('ascii', 'ignore').decode()
            salida.append(nombre or '?')
    return ''.join(salida).replace('\\end{lstlisting}', '\\end {lstlisting}')


def tex(s: str) -> str:
    """Escapa texto plano para LaTeX (rutas de archivos)."""
    return s.replace('\\', '/').replace('_', '\\_').replace('#', '\\#').replace('%', '\\%').replace('&', '\\&')


def archivos(base: pathlib.Path):
    res = []
    for p in sorted(base.rglob('*')):
        s = '/' + str(p.relative_to(base)).replace('\\', '/')
        if p.suffix not in EXT and p.name != 'Dockerfile':
            continue
        if any(x in s for x in EXCLUIR) or '/src/test/' in s or p.name == 'pom.xml':
            continue
        if p.is_file():
            res.append(p)
    return res


def descripcion(modulo: str, p: pathlib.Path) -> str:
    return DESC.get(f'{modulo}:{p.name}') or DESC.get(p.name) or 'Archivo del módulo.'


def lineas(p: pathlib.Path) -> int:
    return len(p.read_text(encoding='utf-8').splitlines())


def listado(p: pathlib.Path, titulo: str, desc: str) -> str:
    codigo = limpiar(p.read_text(encoding='utf-8')).rstrip('\n')
    leng = {'.java': 'Java', '.ts': 'TypeScript', '.html': 'HTML', '.yml': 'YAML'}.get(p.suffix, '')
    return (f'\\subsubsection{{{tex(titulo)}}}\n{desc}\n\n'
            f'\\begin{{lstlisting}}[numbers=left,numberstyle=\\tiny,numbersep=5pt,xleftmargin=1.6em,basicstyle=\\ttfamily\\scriptsize]\n'
            f'{codigo}\n\\end{{lstlisting}}\n\n')


# ----------------------------------------------------------------------------- recopilar datos
datos = []          # (modulo, titulo, descripcion, ruta, lineas)
for mod, _, _ in MODULOS:
    base = APP / mod
    for p in archivos(base):
        datos.append((mod, p))
config = [p for p in sorted((CFG / 'config-data').glob('*.yml'))]
pruebas = sorted(p for p in APP.glob('ms-*/src/test/java/**/*.java'))
infra = [APP / 'docker-compose.yml', APP / 'docker-compose.local.yml', APP / '.env.example']

lin_mod = {mod: sum(lineas(p) for m, p in datos if m == mod) for mod, _, _ in MODULOS}
lin_cfg = sum(lineas(p) for p in config)
lin_test = sum(lineas(p) for p in pruebas)
n_tests = sum(p.read_text(encoding='utf-8').count('@Test') for p in pruebas)
total = sum(lin_mod.values()) + lin_cfg
n_arch = len(datos) + len(config)
java_total = sum(lineas(p) for m, p in datos if p.suffix == '.java')

# ----------------------------------------------------------------------------- escribir el .tex
o = []
w = o.append
w(r'''\documentclass[12pt,a4paper]{article}
\usepackage{trafiqueishon}
\encabezadocorto{Trafiqueishon: documentación del código fuente}
\title{Trafiqueishon – Rutas de Juliaca: documentación del código fuente\\[0.4em]\large Arquitectura de microservicios, algoritmos y código}
\author{@@AUTORES@@}
\date{Diciembre de 2026 \,·\, Versión 1.0}

\begin{document}
\maketitle
\tableofcontents
\clearpage
''')

w(r'''\section*{Resumen}
Este documento describe cómo está construido Trafiqueishon – Rutas de Juliaca por dentro. Explica, en lenguaje accesible, qué hace cada parte del programa (''' + f'{total:,}'.replace(',', '.') + r''' líneas de código en ''' + f'{n_arch}' + r''' archivos repartidos en ocho módulos), cómo se comunican los microservicios, cómo se calcula el tiempo de llegada de una micro, cómo se protege el sistema cuando un servicio falla y cómo se dibuja el mapa. Incluye el código de todos los archivos, la configuración, la infraestructura de contenedores y los resultados de las ''' + f'{n_tests}' + r''' pruebas automáticas que verifican su funcionamiento.

\noindent\textit{Palabras clave:} código fuente, arquitectura de software, microservicios, Java, Spring Cloud, Angular
''')

w(r'''\section{Introducción}
Este documento sigue las normas de la séptima edición del manual de la American Psychological Association (2020). Sirve de guía para quien deba leer, mantener o ampliar el programa. Para no exigir conocimientos previos, cada parte se explica primero con palabras comunes y después se muestra su código.

\subsection{Qué problema resuelve}
Quien espera una micro en Juliaca no sabe si le conviene seguir esperando. Trafiqueishon responde dos preguntas: \textit{¿mi micro va a pasar?} y \textit{¿cuánto falta?}. Muestra las cinco rutas más cercanas, el recorrido de ida y de vuelta de la ruta elegida, sus paraderos y las micros en vivo con su tiempo de llegada, y avisa cuando no hay micros en camino o cuando la próxima tarda más de 20 minutos.

\subsection{Tecnologías}
\begin{longtable}{@{}>{\raggedright\arraybackslash}p{4.4cm}>{\raggedright\arraybackslash}p{4.0cm}>{\raggedright\arraybackslash}p{6.8cm}@{}}
\caption{Tecnologías y versiones}\label{tab:tec}\\
\toprule
Capa & Tecnología & Para qué se usa\\
\midrule
\endhead
Lenguaje y marco & Java 17, Spring Boot 4.1.2 & Servicios web REST y acceso a datos.\\
Microservicios & Spring Cloud 2025.1.4 & Config Server, Eureka, Gateway, OpenFeign, balanceador de carga.\\
Tolerancia a fallos & Resilience4j & Cortacircuitos con respuesta alternativa.\\
Rutas & PostgreSQL 16 + PostGIS 3.4, Hibernate Spatial & Geometrías y consultas por cercanía.\\
Flota & MySQL 8.4, JPA & Datos relacionales con claves foráneas.\\
Seguimiento & Redis 7 & Posiciones en vivo con vencimiento y búsqueda geográfica.\\
Pasajeros & MongoDB 7 & Documentos con índice de vencimiento (TTL).\\
Documentación de la API & springdoc (Swagger) 3.2 & Interfaz de prueba de cada servicio.\\
Frontend & Angular 22, Leaflet & Aplicación web y mapa.\\
Contenedores & Docker, Docker Compose, nginx & Empaquetado y ejecución de toda la pila.\\
Pruebas & JUnit 5, Mockito & Pruebas automáticas de la lógica de negocio.\\
\bottomrule
\end{longtable}

\subsection{Convenciones}
Los nombres de clases, métodos y variables están en español porque describen el negocio de Juliaca (ruta, paradero, micro). Cada servicio tiene sus capas separadas: \texttt{controller} (recibe las peticiones), \texttt{service} (reglas del negocio), \texttt{repository} (acceso a la base), \texttt{entity} (tablas o documentos) y \texttt{dto} (datos que viajan por la red). En los listados que siguen, los emojis del código se escriben como \texttt{[bus]} y \texttt{[combi]} para que puedan imprimirse.

\section{Arquitectura}
\subsection{Vista general}
El navegador solo conoce una dirección: el Gateway. Este reparte cada petición al servicio que corresponde, que se busca por su nombre en Eureka. Cada servicio de negocio tiene su propia base de datos, de un motor distinto, y ningún servicio lee la base de otro: si necesita un dato ajeno, lo pide por Feign.

\begin{lstlisting}[basicstyle=\ttfamily\scriptsize]
Angular :4200 --> ms-gateway-server :8080 --> ms-rutas-service       :8081/:8082 --> PostgreSQL + PostGIS
 (mapa + CRUD)     (puerta unica, CORS,   |-> ms-flota-service       :8083 --------> MySQL
                    lb:// por Eureka)     |-> ms-seguimiento-service :8084 --------> Redis
                                          '-> ms-pasajeros-service   :8085 --------> MongoDB
ms-config-server :7070 (configuracion desde Git)        ms-eureka-server :8761 (registro)
Feign + Circuit Breaker + LoadBalancer:   flota --> rutas   |   seguimiento --> rutas
\end{lstlisting}

\subsection{Por qué esta división}
\begin{itemize}
\item \textbf{Cada dato en la base que mejor lo guarda.} Las rutas son geometría (PostGIS); la flota son relaciones con reglas estrictas (MySQL); las posiciones cambian cada pocos segundos y deben expirar solas (Redis); los perfiles de pasajero son documentos flexibles con borrado automático (MongoDB).
\item \textbf{Cada servicio se puede escalar solo.} Lo que más tráfico recibe es el seguimiento; se puede replicar sin tocar el resto porque su estado vive en Redis y no en memoria.
\item \textbf{Un fallo no se contagia.} Si el servicio de rutas cae, la flota sigue funcionando gracias al cortacircuitos.
\end{itemize}

\subsection{Modelo de datos}
\begin{lstlisting}[basicstyle=\ttfamily\scriptsize]
ms-rutas-service (PostGIS)                  ms-flota-service (MySQL)
  ruta --< ruta_paradero >-- paradero         empresa --< chofer
   |      (orden, sentido)    (punto 4326)    empresa --< micro -- ruta_id (sin FK entre bases)
   '--< trazado (LineString IDA/VUELTA)       micro >--< chofer   via asignacion(fecha, turno)

ms-seguimiento-service (Redis)              ms-pasajeros-service (MongoDB)
  micro:{placa}        hash, expira solo      pasajero {alias, proveedor, sub, favoritos[]}
  activos:{ruta}:{s}   zset de senales        viaje {pasajeroId, rutaId, fecha}  <- TTL 90 dias
  micros:geo           indice GEO
\end{lstlisting}

\subsection{Cifras del código}
\begin{longtable}{@{}>{\raggedright\arraybackslash}p{6.2cm}>{\raggedright\arraybackslash}p{2.2cm}>{\raggedright\arraybackslash}p{2.2cm}@{}}
\caption{Líneas de código por módulo (sin pruebas ni dependencias)}\label{tab:cifras}\\
\toprule
Módulo & Archivos & Líneas\\
\midrule
\endhead
''')
for mod, nombre, _ in MODULOS:
    n = sum(1 for m, _p in datos if m == mod)
    w(f'\\texttt{{{tex(mod)}}} & {n} & {lin_mod[mod]}\\\\\n')
w(f'Configuración (repositorio \\texttt{{-config}}) & {len(config)} & {lin_cfg}\\\\\n')
w(f'\\textbf{{Total}} & \\textbf{{{n_arch}}} & \\textbf{{{total}}}\\\\\n')
w(f'Pruebas automáticas ({n_tests} pruebas) & {len(pruebas)} & {lin_test}\\\\\n')
w(r'''\bottomrule
\end{longtable}
''')

w(r'''\section{Algoritmos principales}
\subsection{¿Cuánto falta para que llegue la micro?}
Es el corazón del sistema y vive en \texttt{ms-seguimiento-service}:
\begin{enumerate}
\item Cada micro envía su posición (\texttt{POST /seguimiento/posicion}). Se guarda en Redis y \textbf{expira sola a los 90 segundos} si deja de transmitir; así una micro apagada desaparece del mapa sin que nadie la borre.
\item Para el pasajero se toma el paradero de la línea más cercano a él. El trazado de la ruta se convierte en un \textbf{recorrido}: una polilínea con la distancia acumulada en cada vértice (clase \texttt{Recorrido}).
\item Cada micro se \textbf{proyecta sobre el recorrido}: se busca el punto del trazado más cercano a ella, y de ahí se obtiene cuántos metros ha avanzado sobre la ruta. La distancia que le falta al paradero es la diferencia de metros \textit{a lo largo de la ruta}, no en línea recta.
\item Se descartan las micros que ya pasaron el paradero, las que van en el otro sentido y las que el GPS ubica a más de 80 m de la ruta.
\item El tiempo es la distancia dividida entre la velocidad reportada (18 km/h si está casi detenida). Con eso se arma el mensaje: «Próxima micro en N min», «llega en más de 20 min» o «no hay micros en camino».
\end{enumerate}

\subsection{Cortacircuitos entre servicios}
Cuando la flota valida la ruta de una micro, llama a \texttt{ms-rutas-service} con un cliente Feign (\texttt{RutaFeign}). Si ese servicio no responde, Resilience4j abre el circuito y se ejecuta \texttt{RutaFeignFallbackFactory}, que devuelve una ruta «Servicio no disponible» en lugar de provocar un error en cascada. Cuando el servicio vuelve, el circuito se cierra solo. Con dos instancias de rutas, el balanceador de carga alterna entre ellas.

\subsection{Aspecto de las micros}
Cada micro guarda en MySQL su tipo (bus, custer, combi), su pintura (completa, con franja, dos tonos), los colores, el cartel y el número de línea. El mapa pide una sola vez el listado \texttt{GET /micro/apariencias} (con caché de 30 s) y lo cruza por placa con las micros en vivo. Todo texto escrito por un administrador (cartel, número de línea, nombres) se escapa antes de insertarse en el mapa, y los colores se validan con la forma \texttt{\#rrggbb} tanto en el servidor como en el navegador.

\subsection{Mapa del pasajero}
El mapa no usa servidores de mosaicos de terceros: dibuja las calles desde un archivo propio (\texttt{juliaca-calles.geojson}, datos de OpenStreetMap con licencia ODbL y atribución visible). Consulta cada 3 segundos las micros en vivo solo mientras la pestaña está visible, mueve cada micro con una animación suave entre dos posiciones y reutiliza los marcadores en lugar de recrearlos, lo que evita el parpadeo y reduce el consumo en celulares.

\subsection{Acceso y seguridad}
Toda la validación vive en el Gateway (paquete \texttt{seguridad}). \texttt{AutorizacionFilter} se ejecuta antes que cualquier otra cosa y decide, según el método y la ruta, si la petición es pública, de chofer o de administrador (lectura pública; los cambios exigen administrador; la posición de una micro exige chofer o administrador; todo lo que no figura en la tabla exige administrador, incluidas las rutas de descubrimiento \texttt{/ms-xxx/**}, para que no sean una puerta trasera). El token (\texttt{Jwt}) lleva el usuario, el rol y la hora de vencimiento y está firmado con HMAC-SHA256: si alguien cambia el rol, la firma deja de coincidir. \texttt{Autenticacion} compara usuario y clave en tiempo constante y bloquea la IP 5 minutos tras 5 fallos; el código de un chofer se puede revocar y su sesión deja de valer al instante. \texttt{LimiteTasa} limita las peticiones por IP y, aparte, las altas de alias, para que un robot no pueda llenar la base de pasajeros. Contra ataques de volumen se coloca Cloudflare delante; con \texttt{CONFIAR\_CLOUDFLARE=true} el Gateway toma la IP real de la cabecera de Cloudflare. Límites conocidos: una sola cuenta de administrador, y los códigos, el contador de intentos y el limitador están en la memoria o en un archivo del Gateway, por lo que hoy debe haber un solo Gateway.

\subsection{Privacidad del pasajero}
\texttt{PasajeroService} no guarda ningún viaje hasta que el pasajero activa el historial; al desactivarlo o eliminar la cuenta se borra todo, y los viajes caducan solos a los 90 días mediante un índice TTL de MongoDB. En el navegador, \texttt{PasajeroService} crea el alias anónimo recién cuando el pasajero elige una línea (no al abrir la página), de modo que un robot que solo carga la página no genera registros.
''')

# ------------------------------------------------------------------ codigo por modulo
w('\\section{Código fuente por módulo}\n')
w('En cada módulo se indica, para cada archivo, qué hace y se muestra su contenido completo. Los archivos \\texttt{pom.xml} (dependencias de Maven) y las hojas de estilo CSS no se incluyen en este documento; sí están en el repositorio.\n')
for mod, nombre, texto in MODULOS:
    w(f'\n\\subsection{{{nombre}}}\n{texto}\n\n')
    items = [(p, descripcion(mod, p)) for m, p in datos if m == mod]
    w(f'\\begin{{longtable}}{{@{{}}>{{\\raggedright\\arraybackslash}}p{{6.4cm}}>{{\\raggedright\\arraybackslash}}p{{1.3cm}}>{{\\raggedright\\arraybackslash}}p{{7.5cm}}@{{}}}}\n')
    w(f'\\caption{{Archivos de \\texttt{{{tex(mod)}}}}}\\label{{tab:mod-{mod}}}\\\\\n\\toprule\nArchivo & Líneas & Qué hace\\\\\n\\midrule\n\\endhead\n')
    for p, d in items:
        rel = str(p.relative_to(APP / mod)).replace('\\', '/')
        corto = rel.split('/')[-1] if rel.count('/') > 1 else rel
        w(f'\\texttt{{{tex(corto)}}} & {lineas(p)} & {d}\\\\\n')
    w('\\bottomrule\n\\end{longtable}\n\n')
    for p, d in items:
        rel = str(p.relative_to(APP)).replace('\\', '/')
        w(listado(p, rel, d))

# ------------------------------------------------------------------ configuracion
w('\\section{Configuración centralizada}\n')
w('Los servicios solo traen un \\texttt{application.yml} mínimo; al arrancar piden el resto al Config Server, que lo lee del repositorio \\texttt{trafiqueishon-rutas-juliaca-config}. Las claves aparecen como variables de entorno con un valor de desarrollo (\\texttt{\\$\\{DB\\_PASSWORD:123456\\}}); en producción se sobrescriben con secretos y nunca se guardan en Git.\n\n')
for p in config:
    rel = 'trafiqueishon-rutas-juliaca-config/config-data/' + p.name
    w(listado(p, rel, DESC.get(p.name, 'Configuración del servicio.')))

# ------------------------------------------------------------------ infraestructura
w('\\section{Contenedores}\n')
w('Un solo comando levanta las cuatro bases de datos y los ocho programas. Cada servicio espera, mediante comprobaciones de salud, a que el Config Server y Eureka estén listos antes de arrancar. El archivo \\texttt{docker-compose.local.yml} cambia el Config Server al modo local para probar sin GitHub.\n\n')
descs_infra = {'docker-compose.yml': 'Definición de los 12 contenedores, sus dependencias y comprobaciones de salud.',
               'docker-compose.local.yml': 'Variante para probar sin GitHub: el Config Server lee la carpeta hermana.',
               '.env.example': 'Plantilla de variables y secretos (se copia a \\texttt{.env}, que no se sube a Git).'}
for p in infra:
    if p.exists():
        txt = p.read_text(encoding='utf-8')
        w(f'\\subsubsection{{{tex(p.name)}}}\n{descs_infra[p.name]}\n\n\\begin{{lstlisting}}[numbers=left,numberstyle=\\tiny,numbersep=5pt,xleftmargin=1.6em,basicstyle=\\ttfamily\\scriptsize]\n{limpiar(txt).rstrip()}\n\\end{{lstlisting}}\n\n')

# ------------------------------------------------------------------ pruebas
w('\\section{Pruebas automáticas}\n')
w(f'Hay {n_tests} pruebas en {len(pruebas)} archivos ({lin_test} líneas), que se ejecutan con \\texttt{{mvn test}} dentro de cada servicio. Verifican el acceso (token, bloqueo por intentos, códigos de chofer, límites y permisos), las reglas de la flota (placa y RUC únicos, asignaciones de una misma empresa, apariencia de las micros), la geometría y simplificación de trazados, la proyección sobre el recorrido, el cálculo del tiempo de llegada y la privacidad del pasajero. Las consultas espaciales de PostGIS y la interfaz Angular se verificaron manualmente.\n\n')
for p in pruebas:
    rel = str(p.relative_to(APP)).replace('\\', '/')
    cant = p.read_text(encoding='utf-8').count('@Test')
    w(listado(p, rel, f'Contiene {cant} pruebas.'))

w(r'''\begin{referencias}
American Psychological Association. (2020). \textit{Publication manual of the American Psychological Association} (7.ª ed.). https://doi.org/10.1037/0000165-000

Angular. (s.\,f.). \textit{Angular documentation}. https://angular.dev

OpenStreetMap contributors. (s.\,f.). \textit{OpenStreetMap}. https://www.openstreetmap.org/copyright

PostGIS Project. (s.\,f.). \textit{PostGIS documentation}. https://postgis.net/documentation/

Resilience4j. (s.\,f.). \textit{Resilience4j documentation}. https://resilience4j.readme.io

Spring. (s.\,f.). \textit{Spring Cloud}. https://spring.io/projects/spring-cloud
\end{referencias}

\end{document}
''')

salida = AQUI / 'Trafiqueishon_Codigo_Fuente.tex'
salida.write_text(''.join(o), encoding='utf-8')
print(f'{salida.name}: {n_arch} archivos, {total} lineas, {n_tests} pruebas')
