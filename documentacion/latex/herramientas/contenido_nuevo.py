# -*- coding: utf-8 -*-
"""Secciones nuevas de los manuales: ingreso (tres modos), chofer, botones, AWS, Cloudflare y capacidad medida."""

def tabla(titulo, etiqueta, cabecera, filas, anchos):
    cols = "".join(rf">{{\raggedright\arraybackslash}}p{{{a}}}" for a in anchos)
    cab = " & ".join(cabecera)
    cuerpo = "\n".join(" & ".join(f) + r"\\" for f in filas)
    return rf"""\begin{{longtable}}{{@{{}}{cols}@{{}}}}
\caption{{{titulo}}}\label{{{etiqueta}}}\\
\toprule
{cab}\\
\midrule
\endhead
{cuerpo}
\bottomrule
\end{{longtable}}
"""

def figura(archivo, titulo, etiqueta, ancho=r"\linewidth", alto=None):
    medida = f"height={alto}" if alto else f"width={ancho}"
    return rf"""\begin{{figure}}[H]
\caption{{{titulo}}}\label{{{etiqueta}}}
\includegraphics[{medida}]{{capturas/{archivo}}}
\end{{figure}}
"""

# ───────────────────────── MANUAL DE USO ─────────────────────────
ROLES = r"""\subsection{¿Para quién es este manual?}
Para tres tipos de personas, como resume la \autoref{tab:roles}. Los tres entran por la misma página y eligen su modo en la pantalla «Ingresar».

""" + tabla("Roles y pantallas de Trafiqueishon", "tab:roles", ["Rol", "Para qué usa el sistema", "Dirección", "Cómo entra"], [
    ["Pasajero", "Ver las micros en el mapa, saber cuánto falta para la suya y si conviene esperar.", r"\texttt{/mapa}", "Sin cuenta: recibe un alias anónimo"],
    ["Chofer", "Compartir la posición de su micro mientras trabaja.", r"\texttt{/chofer}", "Con un código de 8 caracteres que le da el administrador"],
    ["Administrador", "Registrar rutas, empresas y micros, y dar o quitar el acceso a los choferes.", r"\texttt{/rutas}, \texttt{/empresas}, \texttt{/micros}, \texttt{/choferes}", "Con usuario y clave"],
], ["2.6cm", "5.6cm", "3.6cm", "3.4cm"]) + r"""
\begin{nota}\textit{Nota.} La dirección completa se forma con la dirección del servicio que le entreguen. Por ejemplo, si el servicio está en \texttt{http://servidor:4200}, el mapa está en \texttt{http://servidor:4200/mapa}.\end{nota}

"""

COMO_ENTRAR = r"""\section{Cómo entrar: los tres modos}
Al pulsar «Ingresar» en el menú «⋯» del panel del mapa se abre la pantalla de la \autoref{fig:ingreso1}. Arriba hay tres pestañas: «Pasajero», «Chofer» y «Administrador». Cada una se explica a continuación.

""" + figura("ingreso_pasajero.png", "Pantalla «Ingresar» en la pestaña Pasajero", "fig:ingreso1", ancho="0.55\linewidth") + r"""
\subsection{Pestaña Pasajero}
El pasajero \textbf{no necesita cuenta}. La aplicación le asigna un alias anónimo (por ejemplo \textit{pasajero-k3x9ab}) la primera vez que elige una línea, no al abrir la página. En esta pestaña hay tres controles (\autoref{tab:ingresop}).

""" + tabla("Controles de la pestaña Pasajero", "tab:ingresop", ["Control", "Qué hace"], [
    ["Casilla «Ayudar a mejorar la aplicación»", "Si la marca, la aplicación guarda, \\textbf{sin su nombre}, qué líneas y paraderos consulta. Esa información ayuda a mejorar las rutas. Viene desmarcada; puede desmarcarla cuando quiera. Los datos se borran solos a los 90 días."],
    ["Enlace «Borrar mis datos»", "Aparece cuando ya existe un alias. Elimina el alias del servidor y lo guardado en su navegador."],
    ["Botón «Ver el mapa»", "Lleva al mapa. También sirve «‹ Volver al mapa»."],
], ["5.6cm", "9.6cm"]) + r"""
\subsection{Pestaña Chofer}
El chofer escribe el código de 8 caracteres que le entregó el administrador de su empresa y pulsa «Entrar como chofer» (\autoref{fig:ingreso2}). El botón se activa recién cuando el código tiene 8 caracteres. Si el código no existe o fue retirado, aparece un mensaje en rojo.

""" + figura("ingreso_chofer.png", "Pestaña Chofer", "fig:ingreso2", ancho="0.55\linewidth") + r"""
\subsection{Pestaña Administrador}
El administrador escribe su usuario y su clave y pulsa «Entrar como administrador». Si algún dato es incorrecto aparece el mensaje «Usuario, clave o código incorrectos» (\autoref{fig:ingreso3}).

""" + figura("ingreso_error.png", "Pestaña Administrador con una clave incorrecta", "fig:ingreso3", ancho="0.55\linewidth") + r"""
\begin{nota}\textit{Nota de seguridad.} Después de 5 intentos fallidos desde la misma conexión, el acceso se bloquea 5 minutos y aparece el aviso «Demasiados intentos». La sesión dura 8 horas; después hay que volver a ingresar. Para cerrarla antes, use «Salir» en la barra superior.\end{nota}

"""

BOTONES_MAPA = r"""\subsection{Qué hace cada botón del mapa}
La \autoref{fig:botones} numera los controles de la pantalla principal y la \autoref{tab:botones} explica cada uno.

""" + figura("mapa_botones.png", "Controles de la pantalla principal (los números se explican en la tabla)", "fig:botones") + "\n" + tabla("Qué hace cada control de la pantalla principal", "tab:botones", ["N.º", "Control", "Qué hace"], [
    ["1", "Etiqueta «En vivo»", "Muestra el estado de la conexión: «En vivo» (verde) si llegan datos, «Conectando…» al inicio o «Sin señal» si se perdió internet. Se recupera sola."],
    ["2", "Botón «⋯»", "Abre el menú pequeño: «Ingresar» (o las pantallas de su rol si ya inició sesión) y «Tema», que cambia entre clásico, oscuro y claro."],
    ["3", "Botón «‹»", "Esconde el panel para ver más mapa. Para traerlo de nuevo se pulsa el botón «Líneas» que aparece arriba a la izquierda."],
    ["4", r"Recuadros «micros en ruta» y «líneas cerca»", "El primero cuenta las micros que están transmitiendo ahora. El segundo, cuántas de las cinco líneas más cercanas se muestran."],
    ["5", "«Usar mi ubicación»", "Pide permiso al navegador para usar el GPS. Si no lo da, toque el mapa donde está: el punto se fija ahí y se calcula todo desde ese lugar."],
    ["6", "Buscador «Buscar línea…»", "Filtra la lista mientras escribe (por ejemplo «3» o parte del nombre). Borre el texto para ver todas."],
    ["7", "Tarjeta «Micro más cercana a ti»", "Indica qué micro está más cerca, a cuántos metros, en cuántos minutos llegaría y su velocidad. Al tocarla, el mapa se acerca a esa micro."],
    ["8", "Tarjeta de cada línea", "Al tocarla se elige la línea: se dibuja su recorrido y se despliegan sus detalles (\\autoref{fig:botones2}). Al tocarla otra vez se cierra."],
    ["9", "Botón de mira", "Devuelve el mapa a su ubicación."],
    ["10", "Botones «+» y «−»", "Acercan y alejan el mapa. El zoom está limitado a la zona de Juliaca."],
], ["1.0cm", "4.4cm", "9.8cm"]) + r"""
Al elegir una línea se despliega el detalle de la \autoref{fig:botones2}, que se explica en la \autoref{tab:botones2}.

""" + figura("mapa_linea_botones.png", "Detalle de una línea elegida", "fig:botones2") + "\n" + tabla("Qué muestra el detalle de una línea", "tab:botones2", ["N.º", "Elemento", "Qué significa"], [
    ["1", r"Botones «Ida y vuelta», «Ida», «Vuelta»", "Eligen qué sentido del recorrido se dibuja y se calcula. «Ida y vuelta» muestra ambos."],
    ["2", "«Tu paradero: … · N m»", "Es el paradero de esa línea más cercano a usted y a cuántos metros está."],
    ["3", "Número grande en minutos", "Cuánto falta para que llegue la próxima micro a ese paradero y cuál es (por ejemplo «7 min · llega la SIM-L7I1»). Debajo, el mensaje «Próxima micro en 7 min». Si no viene ninguna o tarda más de 20 minutos, avisa que no conviene esperar."],
    ["4", "Lista «Paraderos»", "Los paraderos del sentido elegido, en orden. Debajo aparece «Micros en esta línea»; al tocar una micro, el mapa se acerca a ella."],
], ["1.0cm", "4.6cm", "9.6cm"]) + "\n"

ALIAS_PASAJERO = r"""\subsection{Su alias anónimo}
Sin que usted haga nada, la primera vez que elige una línea la aplicación crea un alias del tipo \textit{pasajero-k3x9ab} y lo guarda solo en su navegador. No contiene su nombre ni su ubicación. Si activó «Ayudar a mejorar la aplicación» en la pantalla «Ingresar», el servicio guarda además qué línea y qué paradero consultó, para estudiar dónde hace falta mejorar el servicio. Puede apagarlo o pulsar «Borrar mis datos» cuando quiera.

"""

GUIA_CHOFER = r"""\section{Guía del chofer}
Esta pantalla sirve para que el pasajero vea la micro en el mapa. Para usarla, el administrador debe haberle entregado un código y haber registrado su micro con una ruta asignada.

\subsection{Entrar}
En «Ingresar», pestaña «Chofer», escriba el código y pulse «Entrar como chofer». Se abre la pantalla de la \autoref{fig:chofer1}, que saluda con su nombre.

""" + figura("chofer_inicio.png", "Pantalla del chofer antes de empezar", "fig:chofer1", ancho="0.5\linewidth") + r"""
\subsection{Compartir la posición}
\begin{enumerate}
\item En «Tu micro» elija su placa. Solo aparecen micros operativas con una ruta asignada.
\item En «Sentido» elija «Ida» o «Vuelta» según hacia dónde va.
\item Pulse «Iniciar recorrido». El navegador pedirá permiso para usar el GPS: acepte (la página debe abrirse por \texttt{https://}).
\item Mientras funciona, la pantalla dice «Transmitiendo tu posición» y cuenta los envíos (\autoref{fig:chofer2}). Cada 4 segundos se envía su posición y su velocidad.
\item Al terminar el turno pulse «Terminar recorrido». Su micro deja de verse en el mapa a los 90 segundos.
\end{enumerate}

""" + figura("chofer_transmitiendo.png", "Pantalla del chofer transmitiendo", "fig:chofer2", ancho="0.5\linewidth") + "\n" + tabla("Controles de la pantalla del chofer", "tab:chofer", ["Control", "Qué hace"], [
    ["Lista «Tu micro»", "Elige la unidad que conduce. Se bloquea mientras transmite."],
    ["Lista «Sentido»", "Dice si va de ida o de vuelta. Si cambia de sentido, termine el recorrido y empiece otro."],
    ["Botón «Iniciar recorrido»", "Empieza a enviar la posición. Está desactivado hasta que elija una micro."],
    ["Botón rojo «Terminar recorrido»", "Deja de enviar la posición y libera la pantalla."],
    ["Enlace «Cerrar sesión»", "Cierra su sesión en este teléfono."],
    ["Enlace «‹ Ver el mapa»", "Muestra el mapa como lo ve un pasajero."],
], ["5.2cm", "10.0cm"]) + r"""
\begin{nota}\textit{Consejos.} Mantenga la pantalla encendida mientras conduce (la aplicación intenta evitar que se apague). Solo se comparte la posición de la micro, nunca la de los pasajeros. Si el mensaje dice «Tu código ya no es válido», el administrador retiró su acceso: vuelva a ingresar o consulte con él. Si dice «Permiso de ubicación denegado», active la ubicación para esta página en el navegador.\end{nota}

"""

ADMIN_INTRO = r"""\section{Guía del administrador}
El administrador entra por «Ingresar», pestaña «Administrador». Al entrar aparece una barra superior con «Mapa», «Rutas», «Empresas», «Micros», «Choferes», «Salir» y «Tema». Los datos que se guardan aquí son los que ven los pasajeros y los choferes.

\begin{nota}\textit{Nota.} Estas pantallas ya no se abren sin sesión: si alguien escribe la dirección sin haber ingresado, vuelve a «Ingresar». Además, el servidor rechaza cualquier cambio que no venga de un administrador, aunque se intente por otra vía. La cuenta del administrador es una sola y se define al instalar (véase el manual de configuración).\end{nota}

"""

ADMIN_BOTONES = r"""\subsection{Botones que se repiten en las pantallas del administrador}
""" + tabla("Botones comunes", "tab:botonesadmin", ["Botón", "Qué hace"], [
    ["Guardar", "Crea un registro nuevo con los datos escritos. Si falta algo, el formulario marca el campo en rojo."],
    ["Editar", "Carga la fila en el formulario para modificarla. El botón cambia a «Actualizar»."],
    ["Actualizar", "Guarda los cambios de la fila que está editando."],
    ["Cancelar", "Descarta la edición y deja el formulario vacío."],
    ["Eliminar / Revocar", "Borra el registro (en choferes, retira el acceso). Pide confirmación cuando el cambio no se puede deshacer."],
    ["Salir (usuario)", "Cierra la sesión del administrador y vuelve al mapa."],
    ["Tema", "Alterna entre los temas clásico, oscuro y claro."],
], ["4.2cm", "11.0cm"]) + "\n"

CHOFERES_ADMIN = r"""\subsection{Choferes: dar y quitar acceso}
En «Choferes» el administrador genera el código con el que cada conductor entra a su pantalla (\autoref{fig:choferes}).

""" + figura("choferes.png", "Pantalla de choferes del administrador", "fig:choferes") + r"""
\begin{enumerate}
\item Escriba el nombre del chofer y pulse «Generar código». Aparece un aviso verde con el código de 8 caracteres (por ejemplo «K7M2QX9A»); también queda en la tabla.
\item Entregue el código al chofer \textbf{en persona}. Tiene letras y números que no se confunden (sin 0, O, 1 ni I).
\item Para quitar el acceso, pulse «Revocar» en su fila. La sesión de ese chofer se cierra de inmediato, aunque tenga el teléfono abierto.
\end{enumerate}
Después, en «Micros», asigne a cada micro su ruta; sin ruta, la micro no aparece en la lista del chofer.

"""

DATOS_PRIV = r"""\section{Datos y privacidad}
\begin{itemize}
\item El mapa del pasajero \textbf{no pide cuenta ni guarda su ubicación}. Su posición se usa en su navegador y se envía al servicio solo para calcular las líneas y los tiempos cercanos; no se almacena.
\item El pasajero es anónimo: recibe un alias sin nombre. El historial de líneas consultadas \textbf{solo se guarda si activa «Ayudar a mejorar la aplicación»}; se borra solo a los 90 días y puede apagarse o eliminarse con «Borrar mis datos» en cualquier momento.
\item Del chofer se guarda únicamente su nombre y su código, y la posición de la micro mientras transmite. Esa posición caduca a los 90 segundos.
\item Las claves del administrador no se guardan en la base de datos: se definen al instalar y las sesiones duran 8 horas.
\item El ingreso con Google no está integrado en esta versión.
\end{itemize}

"""

FILAS_PROBLEMAS = [
    ["No puedo entrar como administrador: «Demasiados intentos».", "Se equivocó 5 veces. Espere 5 minutos e inténtelo de nuevo con la clave correcta."],
    ["Dice «Usuario, clave o código incorrectos».", "Revise mayúsculas y minúsculas. Si es chofer, pida al administrador que verifique su código."],
    ["Estaba conectado y me devolvió a «Ingresar».", "La sesión duró 8 horas o el acceso fue retirado. Vuelva a ingresar."],
    ["Mi micro no aparece en la lista del chofer.", "La micro debe estar «OPERATIVO» y tener una ruta asignada en la pantalla «Micros»."],
    ["«Permiso de ubicación denegado» en la pantalla del chofer.", "Active la ubicación para la página en el navegador. La página debe abrirse por https://."],
]

# ───────────────────────── MANUAL DE INSTALACIÓN ─────────────────────────
AWS = r"""\section{Despliegue y prueba en AWS}
Esta sección lleva la aplicación a una máquina virtual de Amazon Web Services (AWS) para probarla fuera de la computadora local. Es una guía de pasos; \textbf{no se ejecutó en una cuenta de AWS al redactarla}, por lo que los nombres de los menús de AWS pueden variar y los precios deben confirmarse en la calculadora de AWS (Amazon Web Services, s.\,f.).

\subsection{Qué máquina elegir}
Se recomienda una instancia EC2 con 4 vCPU y 16 GB de memoria (por ejemplo \texttt{m6i.xlarge} o \texttt{t3.xlarge}) con Ubuntu Server 24.04, y un disco de 40 GB o más. Una de 4 GB no alcanza: la pila usa unos 2,2 GB solo en procesos Java, más las cuatro bases de datos. Si usa créditos de estudiante, \textbf{apague la instancia cuando no la use}: una instancia detenida no cobra cómputo, solo el disco.

\subsection{Pasos}
\begin{enumerate}
\item \textbf{Crear la instancia.} En EC2 elija «Launch instance», la imagen Ubuntu 24.04, el tipo indicado y un par de claves (descargue el archivo \texttt{.pem}).
\item \textbf{Grupo de seguridad.} Abra solo: el puerto 22 (SSH) \textbf{desde su IP}, el 80 y el 443 (web), y el 8080 (API) únicamente si no usará un dominio. \textbf{Nunca} abra el 7070, el 8761 ni los puertos de las bases de datos.
\item \textbf{IP fija.} Asigne una Elastic IP a la instancia para que la dirección no cambie al apagarla.
\item \textbf{Entrar y preparar.} Conéctese con \texttt{ssh -i clave.pem ubuntu@IP\_PUBLICA} e instale Git y Docker con los comandos de la sección de preparación del equipo.
\item \textbf{Descargar el código} (los dos repositorios) y crear el \texttt{.env} a partir de \texttt{.env.example}, con claves reales: \texttt{DB\_PASSWORD}, \texttt{CONFIG\_PASSWORD}, \texttt{ADMIN\_CLAVE}, \texttt{JWT\_SECRETO} y \texttt{SIMULACION=false} (o \texttt{true} para una demostración).
\item \textbf{Construir y levantar} indicando la dirección pública del API para el navegador:
\end{enumerate}

\begin{figure}[H]
\caption{Construcción y arranque en AWS}\label{fig:aws}
\begin{lstlisting}
openssl rand -hex 32            # copie el resultado como JWT_SECRETO
docker compose build --build-arg API_URL=http://IP_PUBLICA:8080 ms-frontend
docker compose up -d --build
docker compose ps               # deben verse 12 contenedores en "Up"
\end{lstlisting}
\end{figure}

Espere uno o dos minutos y abra \texttt{http://IP\_PUBLICA:4200}. Entre como administrador con \texttt{ADMIN\_USUARIO} y \texttt{ADMIN\_CLAVE}.

\subsection{HTTPS para el GPS y la instalación en el celular}
El GPS y la instalación como aplicación exigen \texttt{https://}. Con un dominio propio, instale Caddy en la misma máquina, que obtiene el certificado solo (Caddy, s.\,f.). Con dos nombres, por ejemplo \texttt{rutas.midominio.pe} para la página y \texttt{api.midominio.pe} para el servicio, el archivo \texttt{/etc/caddy/Caddyfile} sería:

\begin{figure}[H]
\caption{Caddyfile de ejemplo}\label{fig:caddy}
\begin{lstlisting}
rutas.midominio.pe { reverse_proxy localhost:4200 }
api.midominio.pe   { reverse_proxy localhost:8080 }
\end{lstlisting}
\end{figure}

Entonces se construye el frontend con \texttt{-{}-build-arg API\_URL=https://api.midominio.pe}, en el \texttt{.env} se pone \texttt{FRONTEND\_URL=https://rutas.midominio.pe} y se cierra el puerto 8080 al exterior.

\subsection{Probar la carga}
Para medir cuántos usuarios aguanta \textit{esa} máquina, ejecute el generador de carga \textbf{desde otra computadora} (si corre en el mismo servidor, le quita recursos y el resultado engaña):

\begin{figure}[H]
\caption{Prueba de carga contra AWS}\label{fig:carga}
\begin{lstlisting}
pip install aiohttp
API=http://IP_PUBLICA:8080 python3 herramientas/prueba_carga.py 300,600,1000 40
\end{lstlisting}
\end{figure}

Imprime, por cada cantidad de usuarios, las peticiones por segundo, el porcentaje correcto y las latencias. Si todas las peticiones salen de una sola IP, suba temporalmente \texttt{LIMITE\_GENERAL} en el \texttt{.env}. La \autoref{tab:capacidad} del manual de configuración muestra lo medido en una computadora local, como referencia.

"""

# ───────────────────────── MANUAL DE CONFIGURACIÓN ─────────────────────────
ACCESO_CFG = r"""\section{Acceso y seguridad}
El sistema distingue tres modos: pasajero (sin cuenta), chofer (con código) y administrador (con usuario y clave). Toda la validación se hace en el Gateway: el administrador y el chofer reciben un \textit{token} firmado (HS256) que dura 8 horas, y el Gateway lo revisa en cada petición. Sin token solo se puede \textbf{leer} (rutas, paraderos, micros y seguimiento) y crear el alias del pasajero; cualquier cambio exige administrador, y enviar la posición exige chofer o administrador. Lo que no figura en las reglas exige administrador. Las variables de la \autoref{tab:varseg} se escriben en el \texttt{.env}.

""" + tabla("Variables de acceso y seguridad", "tab:varseg", ["Variable", "Valor por defecto", "Qué controla"], [
    [r"\texttt{ADMIN\_USUARIO}", r"\texttt{admin}", "Usuario del administrador."],
    [r"\texttt{ADMIN\_CLAVE}", "(vacía)", "Clave del administrador, mínimo 8 caracteres. Si queda vacía se genera una clave temporal que sale en el registro del Gateway (\\texttt{docker compose logs ms-gateway-server}); no sirve para producción."],
    [r"\texttt{JWT\_SECRETO}", "(vacío)", r"Secreto que firma las sesiones. Genérelo con \texttt{openssl rand -hex 32}. Si queda vacío se usa uno temporal y las sesiones se pierden al reiniciar."],
    [r"\texttt{SESION\_HORAS}", "8", "Duración de la sesión."],
    [r"\texttt{LIMITE\_GENERAL}", "6000", "Peticiones por minuto permitidas a cada IP. Es alto a propósito: en las redes móviles muchos celulares comparten una IP y cada usuario hace unas 40 por minuto."],
    [r"\texttt{LIMITE\_PASAJERO}", "10", "Altas de alias por minuto y por IP; evita que un robot llene la base."],
    [r"\texttt{CONFIAR\_CLOUDFLARE}", r"\texttt{false}", "Poner \\texttt{true} solo detrás de Cloudflare: así se lee la IP real del visitante."],
    [r"\texttt{DATOS\_DIR}", r"\texttt{/data}", "Carpeta (volumen \\texttt{gatewaydata}) donde se guardan los códigos de chofer."],
], ["4.2cm", "2.6cm", "8.4cm"]) + r"""
Además, tras 5 claves o códigos erróneos desde una IP, esa IP se bloquea 5 minutos. Los códigos de chofer los emite y revoca el administrador desde «Choferes».

\textbf{Límites de diseño.} Hay una sola cuenta de administrador. Los códigos de chofer, el contador de intentos y el limitador viven en el Gateway; por eso hoy debe haber \textbf{un solo Gateway}. Para tener varios habría que mover esos datos a Redis.

"""

CLOUDFLARE_CFG = r"""\section{Protección contra ataques de denegación de servicio con Cloudflare}
Un servicio público puede ser tumbado enviándole muchas peticiones desde miles de direcciones. El límite por IP del Gateway frena abusos pequeños, pero \textbf{no} detiene un ataque de ese tamaño; para eso se coloca Cloudflare delante, que absorbe el tráfico malicioso antes de que llegue al servidor (Cloudflare, s.\,f.). No se probó contra un ataque real.

\begin{enumerate}
\item Necesita un dominio propio y una cuenta gratuita de Cloudflare; apunte los servidores de nombres del dominio a Cloudflare.
\item Cree los registros DNS de la página y del API con el «proxy» activado (nube naranja).
\item En SSL/TLS elija «Full (strict)» y active «Always Use HTTPS».
\item En el firewall de AWS permita los puertos 80 y 443 \textbf{solo} desde los rangos de Cloudflare, para que nadie salte la protección.
\item En el \texttt{.env} ponga \texttt{CONFIAR\_CLOUDFLARE=true}. Hágalo \textbf{solo} después del paso anterior: si el puerto está abierto a todos, cualquiera podría falsificar la cabecera \texttt{CF-Connecting-IP} y saltarse los límites.
\item Cree reglas de límite de peticiones (\textit{rate limiting}): \texttt{/auth/login} a 10 por minuto por IP, las altas en \texttt{/pasajero} a 10 por minuto y el resto del API a un máximo amplio.
\end{enumerate}
La guía completa está en el archivo \texttt{CLOUDFLARE.md} del repositorio.

"""

CAPACIDAD_CFG = r"""\section{Capacidad medida}
Se hizo una prueba de carga con el generador \texttt{herramientas/prueba\_carga.py}. Cada usuario virtual imita a un navegador abierto en el mapa: al entrar pide líneas, paraderos y aspecto de las micros; después, cada 3 segundos, pide las micros cercanas y, la mitad de ellos con una línea elegida, el tiempo de llegada de ida y vuelta. Se ejecutó en \textbf{una sola computadora portátil de 16 GB, con el generador en la misma máquina} y por \texttt{localhost}, con 32 micros simuladas.

""" + tabla("Resultados de la prueba de carga local", "tab:capacidad", ["Usuarios simultáneos", "Peticiones/s", "Correctas", "p95", "p99"], [
    ["300", "201", "100 \\%", "10 ms", "13 ms"],
    ["600", "408", "100 \\%", "10 ms", "14 ms"],
    ["1\\,000", "699", "100 \\%", "10 ms", "17 ms"],
    ["1\\,500", "1\\,013", "100 \\%", "43 ms", "102 ms"],
    ["1\\,000 + 100 choferes", "722", "100 \\%", "31 ms", "63 ms"],
    ["2\\,500 + 100 choferes", "1\\,590", "100 \\%", "583 ms", "1\\,058 ms"],
], ["5.0cm", "3.0cm", "2.6cm", "2.3cm", "2.3cm"]) + r"""
No hubo ningún error (ni 5xx, ni 429, ni tiempos agotados). Con 1\,500 usuarios ningún servicio superó el 60\,\% de un núcleo y los siete procesos Java sumaron unos 2,2 GB de memoria. El punto de quiebre está entre 1\,500 y 2\,500 usuarios en esa máquina. Al detener el servicio de rutas, las micros en vivo y los tiempos de llegada siguieron funcionando, y todo se recuperó solo al reiniciarlo.

\textbf{Qué no demuestra.} No es una medición en AWS (sin red real, sin HTTPS, sin Cloudflare), no incluye cientos de micros reales ni el servicio del mapa de calles, y el generador competía por la CPU con el sistema. Antes de afirmar una capacidad en la nube hay que repetir la prueba desde otra máquina.

"""

SEGURIDAD_NUEVA = r"""\section{Seguridad de la configuración}
\begin{itemize}
\item \textbf{Claves reales.} Los valores \texttt{123456} del repositorio de configuración son solo de desarrollo; en un servidor se sobrescriben con \texttt{DB\_PASSWORD}, \texttt{CONFIG\_PASSWORD}, \texttt{ADMIN\_CLAVE} y \texttt{JWT\_SECRETO}.
\item \textbf{El \texttt{.env} no se sube a Git.} Está en el \texttt{.gitignore}. Si un token se filtra, se revoca en GitHub.
\item \textbf{Repositorio de configuración privado} y con un token de solo lectura.
\item \textbf{Puertos cerrados.} No abra a internet el 7070, el 8761 ni los de las bases de datos.
\item \textbf{HTTPS.} El GPS del celular y la instalación como aplicación exigen \texttt{https://}; se logra con un dominio y un servidor intermedio como Caddy o con Cloudflare.
\item \textbf{Limitaciones conocidas.} Una sola cuenta de administrador; los códigos de chofer no caducan hasta que se revocan; el ingreso con Google no está integrado; el identificador del alias del pasajero se guarda en su navegador y quien lo conozca podría borrar ese alias.
\end{itemize}
"""

REFS_EXTRA_INSTAL = r"""
Amazon Web Services. (s.\,f.). \textit{Amazon EC2 documentation}. AWS Documentation. https://docs.aws.amazon.com/ec2/

Caddy. (s.\,f.). \textit{Automatic HTTPS}. Caddy Documentation. https://caddyserver.com/docs/automatic-https
"""
REFS_EXTRA_CFG = r"""
Cloudflare. (s.\,f.). \textit{DDoS protection}. Cloudflare Docs. https://developers.cloudflare.com/ddos-protection/
"""
