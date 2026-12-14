#!/usr/bin/env python3
"""Genera el PDF 'Guion y preguntas frecuentes' (uno por curso): guion lamina por lamina, glosario, preguntas del publico y plan de demo.
Uso:  python3 herramientas/construir_guion.py      (requiere pdflatex)
Salida: documentacion/entrega/<curso>/Guion_y_Preguntas_Frecuentes.pdf   (fuente: documentacion/latex/entrega/<curso>/)
"""
import re, shutil, subprocess, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BASE = ["Hanco Pomari, Beto Cuquin", "Taza Condori, Josue Daniel", "Yujra Ramirez, Luis Fernando", "Mamani Flores, Eberth Paulo"]
CURSOS = {
    "formulacion": ("Formulación y Evaluación de Proyectos", "Roel Dante Gomes Apaza", BASE),
    "dinamica": ("Dinámica de Sistemas", "Tipo Mamani Noé Wilber", BASE + ["Gonzales Yerba, Jean Piere"]),
}
BLOQUES = [
    ("Uso del sistema", "Qué hace la aplicación y cómo se usa", "2 a 6"),
    ("Ejecución e instalación", "Cómo se instala, se pone en marcha y se configura", "7 a 11"),
    ("Código web y datos", "Cómo está hecha por dentro", "12 a 16"),
    ("Versión móvil", "Cómo se trabajó el celular, la seguridad y el cierre", "17 a 21"),
]

# (lámina, título, bloque, "lo que dices", "palabra difícil" o None, "ojo / si te preguntan" o None, "transición" o None)
LAMINAS = [
 (1, "Portada", None,
  "Buenas. Somos el equipo de Ingeniería de Software y Sistemas y vamos a presentarles Trafiqueishon, Rutas de Juliaca. Es una aplicación que le responde a un pasajero dos preguntas: si su micro va a pasar y cuánto falta. Vamos a explicarla en cuatro partes: cómo se usa, cómo se instala, cómo está hecha por dentro y cómo funciona en el celular.",
  None, "Preséntense por nombre y digan qué parte les toca.", "Primero, mi compañero les cuenta qué problema resuelve y cómo se usa."),
 (2, "La pregunta de todo pasajero", 0,
  "Todos hemos esperado una micro sin saber si viene o cuánto tarda. En Juliaca no hay un lugar donde verlo. Trafiqueishon lo muestra en un mapa, en vivo. Ya trae cargadas 8 líneas de micro y 28 paraderos reales de la ciudad. Tiene una versión web y una versión para el celular, y por dentro son 8 programas y 4 bases de datos.",
  None, "Si hay tiempo, pregunten al público: ¿quién ha esperado una micro sin saber si venía?", "Veamos cómo se ve."),
 (3, "Uso · El mapa del pasajero", 0,
  "Esta es la pantalla del pasajero. Abre la página y ve el mapa de Juliaca. Las líneas de colores son las rutas más cercanas a él, y los cuadritos que se mueven son las micros. Arriba a la derecha dice «En vivo» en verde cuando todo está conectado. No hay que crear cuenta ni registrarse: se abre y se usa.",
  "«En vivo» = la información se actualiza sola, sin recargar la página.", "Si preguntan de dónde sale el mapa: son las calles de OpenStreetMap, un mapa libre; no usamos Google Maps.", "Ahora el pasajero elige su línea."),
 (4, "Uso · ¿Va a pasar? ¿Cuánto falta?", 0,
  "Cuando el pasajero toca una línea, ve su ida y su vuelta, los paraderos y un mensaje claro: «Próxima micro en tantos minutos». Lo importante es que ese tiempo se mide siguiendo el recorrido de la calle, no en línea recta. Y si no viene ninguna micro, o la próxima tarda más de 20 minutos, el sistema avisa que no conviene esperar.",
  "Ida y vuelta = los dos sentidos de la misma línea.", "Esta es la respuesta a la pregunta de la lámina anterior. Dejen que el público la vea unos segundos.", "Pero alguien tiene que cargar las rutas y las micros: el administrador."),
 (5, "Uso · El administrador", 0,
  "El administrador es quien mantiene el sistema. Entra con su usuario y su clave y desde aquí registra las rutas, las empresas y las micros. Aquí vemos el formulario de una micro: se elige si es bus, custer o combi, cómo está pintada, los colores y hasta el cartel del parabrisas, con una vista previa. También da a cada chofer un código de acceso, y si un chofer deja la empresa, le quita el acceso con un botón. Cuando guarda una micro, en menos de un minuto todos los pasajeros la ven con su aspecto en el mapa.",
  None, "Si preguntan si cualquiera puede entrar aquí: no, hace falta usuario y clave, y además el servidor rechaza cualquier cambio que no venga de un administrador.", "¿Y quién puede entrar a cada pantalla? Lo vemos ahora."),
 (6, "Quién entra y cómo", 0,
  "Esta tabla resume los tres modos de entrar. El pasajero entra libre, sin cuenta: la aplicación le da un alias anónimo, algo como pasajero-k3x9ab, y su ubicación no se guarda. Si él quiere, marca «Ayudar a mejorar» y guardamos, sin su nombre, qué líneas consulta; se borra a los 90 días. El chofer entra con un código de 8 caracteres que le da el administrador y comparte la posición de su micro. El administrador entra con usuario y clave; si se equivoca 5 veces, se bloquea 5 minutos. Lo importante es que el servidor revisa cada petición, no solo la pantalla.",
  "Alias = un apodo sin nombre real. Token = el comprobante digital que recibe quien inició sesión.", "Si preguntan por qué guardamos algo del pasajero: es opcional, anónimo, sirve para mejorar las rutas y se borra solo.", "Con esto termina el uso. Mi compañero explica cómo instalarlo."),
 (7, "Requisitos y código en GitHub", 1,
  "Para instalarlo se necesita poco. El código está en dos repositorios de GitHub: uno con el programa y otro con la configuración. Hace falta Docker con Compose, Git y al menos 8 GB de memoria; con 16 GB va cómodo, porque corren siete programas Java y cuatro bases de datos a la vez. Lo probamos en Linux.",
  "Docker = una caja que trae un programa con todo lo que necesita, para que funcione igual en cualquier computadora. Repositorio = la carpeta del proyecto guardada en GitHub.", "Si preguntan por Windows: debería funcionar con Docker Desktop, pero no lo probamos; la plataforma probada es Linux.", "Veamos los comandos."),
 (8, "Instalar con Docker Compose", 1,
  "Son tres pasos. Uno: clonar los dos repositorios, o sea descargarlos. Dos: un solo comando levanta los doce contenedores, que son las cajas de Docker. Tres: comprobar. La primera vez tarda entre 6 y 10 minutos porque construye todo; las siguientes son mucho más rápidas. Después de arrancar, hay que esperar uno o dos minutos a que los servicios se registren entre ellos.",
  "Contenedor = cada una de las cajas de Docker; aquí hay 12.", "No lean el comando largo en voz alta: digan «un solo comando» y muestren la pantalla.", "Hay otra forma de ejecutarlo, ventana por ventana."),
 (9, "Instalar con una ventana por servicio", 1,
  "Esta es la forma que usamos en las guías del curso: cada microservicio corre en su propia ventana y así se ven sus mensajes por separado. Son tres scripts: el primero levanta las cuatro bases de datos, el segundo abre una ventana por servicio y el tercero apaga todo. A la derecha está Eureka, un panel que lista qué servicios están encendidos y registrados.",
  "Microservicio = un programa pequeño que hace una sola tarea. Eureka = la «lista de asistencia» de los servicios.", "Si algo falla en la demo en vivo, esta lámina es el respaldo: Eureka muestra qué servicio no arrancó.", "Falta ver cómo se configura."),
 (10, "Configuración", 1,
  "La configuración está en tres lugares. Un archivo llamado .env guarda los secretos: claves de las bases, el usuario y el token de GitHub y la dirección de la página. Otro archivo, el Docker Compose, define las cajas. Y un repositorio aparte guarda un archivo por servicio. Un servidor de configuración les entrega esos datos al arrancar, para cambiar un valor sin tocar el código. Tiene dos perfiles: «native» para probar en local y «git» para el servidor real. Y una regla importante: el archivo .env nunca se sube a GitHub.",
  "Token = una clave especial para entrar a GitHub sin usar la contraseña personal. Variable = un valor que se cambia sin editar el programa.", "La variable SIMULACION=true es la que mueve las 32 micros virtuales de la demo.", "Ahora, ¿cómo sabemos que quedó bien?"),
 (11, "Comprobar y problemas frecuentes", 1,
  "Para comprobar que quedó bien deben verse doce contenedores encendidos, cinco servicios en Eureka y el mapa con «En vivo» en verde. Los problemas más comunes: si dice que no hay líneas, es que los servicios aún se están registrando, se espera uno o dos minutos. Si da error de clave, es porque se cambió la clave de la base después de crearla. Y si la computadora se pone lenta, falta memoria. Todo está explicado en el manual de instalación.",
  None, "Digan «está en el manual» si les preguntan un error muy específico.", "Con esto termina la ejecución. Mi compañero explica cómo está hecha por dentro."),
 (12, "Arquitectura de microservicios", 2,
  "Por dentro, no es un solo programa gigante sino varios pequeños que trabajan juntos. La página web, hecha en Angular, solo habla con una puerta única, el Gateway. El Gateway reparte las peticiones a cuatro servicios: rutas, flota, seguimiento y pasajeros. Aparte hay dos ayudantes: el servidor de configuración y Eureka, que es el registro. Es como un edificio con una sola entrada y recepción que sabe a qué oficina mandarte.",
  "Gateway = la puerta única. Angular = la herramienta con la que se hizo la página.", "Usen la analogía del edificio con recepción.", "Cada oficina tiene su propio archivador, como vemos a continuación."),
 (13, "Cuatro bases de datos", 2,
  "Cada servicio usa la base de datos que mejor le conviene. Las rutas usan PostgreSQL con PostGIS, que sabe guardar mapas. La flota usa MySQL, buena para datos ordenados como empresas, choferes y micros. El seguimiento usa Redis, que es muy rápida y se borra sola: la posición de una micro caduca a los 90 segundos si deja de transmitir. Y los pasajeros usan MongoDB para un perfil anónimo flexible. Las bases no se mezclan entre sí.",
  "Base de datos = donde el programa guarda la información de forma permanente u ordenada.", "Si preguntan «¿por qué tantas?»: para mostrar que cada servicio es independiente y puede elegir la herramienta adecuada.", "¿Y cómo calcula cuánto falta?"),
 (14, "Cómo se calcula el tiempo de llegada", 2,
  "Este es el corazón del sistema. Uno: la micro envía su posición y se guarda. Dos: se coloca esa posición sobre el recorrido de la ruta y se miden los metros que faltan hasta el paradero, siguiendo la calle, no en línea recta. Tres: se descartan las micros que ya pasaron, las que van en el otro sentido o las que el GPS ubica a más de 80 metros de la ruta. Cuatro: tiempo igual a distancia entre velocidad; si la micro está casi parada se usa 18 kilómetros por hora. Si pasa de 20 minutos, se avisa.",
  "GPS = el sistema del celular que dice dónde estás.", "Ejemplo para el público: «Si la micro está a 900 metros por la calle y va a 18 km/h, llega en unos 3 minutos».", "Ahora, ¿qué pasa si un servicio se cae?"),
 (15, "Que no se caiga el sistema", 2,
  "Cuatro herramientas evitan que una falla lo tumbe todo. Eureka permite que los servicios se encuentren por nombre. El balanceador de carga reparte el trabajo entre dos copias del servicio de rutas. Feign es como un teléfono para que un servicio consulte a otro. Y el cortacircuitos, o Circuit Breaker, hace que si el servicio de rutas se cae, las micros digan «Servicio no disponible» en vez de romperse, y se recupera solas cuando vuelve.",
  "Circuit Breaker = como el fusible de una casa: corta el problema para que no se queme todo.", "Si el docente lo pide, se puede demostrar: detener el servicio de rutas y consultar una micro.", "Veamos la página web y las pruebas."),
 (16, "La página web y las pruebas", 2,
  "La página está hecha con Angular y con Leaflet para el mapa. Una cosa importante: el mapa no usa servidores de terceros; dibujamos 5340 calles de Juliaca tomadas de OpenStreetMap. Tiene tres temas de color: clásico, oscuro y claro. Y el código trae 33 pruebas automáticas que verifican las reglas de la flota, la geometría y el cálculo del tiempo de llegada.",
  "Pruebas automáticas = programas que revisan que el programa principal haga lo correcto.", "Aclaren con honestidad: las consultas de PostGIS y la interfaz se probaron a mano, no con pruebas automáticas.", "Con esto termina el código. Mi compañero explica la versión móvil."),
 (17, "Cómo se trabajó la versión móvil", 3,
  "La versión móvil no es otra aplicación: es la misma página adaptada. En una pantalla angosta el panel sube desde abajo y el mapa queda arriba. Además es una PWA, una aplicación web progresiva: tiene un manifiesto y un service worker, así que se puede instalar en el celular como una app, sin pasar por una tienda. Para que no sea pesado en celulares, las calles pequeñas solo se dibujan cuando se acerca el mapa y el zoom está limitado a Juliaca.",
  "PWA = una página web que se puede instalar en el celular y se comporta como una app.", "Si preguntan «¿es una app nativa?»: no, es una PWA; ventaja: un solo código para Android y iPhone.", "Veamos cómo se instala."),
 (18, "Instalar la aplicación en el celular", 3,
  "En Android, se abre la dirección en Chrome, se toca el menú de tres puntos y se elige «Instalar aplicación». En iPhone, se abre en Safari, se toca el botón Compartir y se elige «Agregar a pantalla de inicio». Eso sí: la dirección tiene que abrirse por HTTPS, que es la versión segura de la web; si no, el navegador no deja instalar ni usar el GPS. Queda un ícono y la app abre a pantalla completa.",
  "HTTPS = la versión segura de una página web (el candadito).", "Si la demo es en el celular: tengan la dirección HTTPS lista antes de empezar.", "Hablemos del GPS y de la privacidad."),
 (19, "GPS, privacidad y seguridad", 3,
  "El GPS solo funciona por HTTPS; si no, el pasajero toca el mapa para marcar dónde está. El pasajero es anónimo: sin cuenta y su ubicación no se guarda. La opción «Ayudar a mejorar» es voluntaria y se borra a los 90 días. Sobre seguridad: el servidor valida el acceso del chofer y del administrador en cada petición, limita cuántas peticiones puede hacer cada conexión y, para el servidor público, se coloca Cloudflare delante contra ataques de saturación. Lo que falta, y lo decimos con claridad: el ingreso con Google, tener varias cuentas de administrador, y probar Cloudflare contra un ataque real.",
  "HTTPS = el candadito de la web segura. Cloudflare = un servicio que está delante de la página y filtra el tráfico malicioso. DDoS = ataque que satura una página con miles de visitas falsas.", "No digan que está a prueba de ataques: dicen «tiene defensas y está diseñado para ponerse detrás de Cloudflare; no lo probamos con un ataque real».", "Y si lo quisiéramos publicar, ¿cuánto costaría y cuántos usuarios aguanta?"),
 (20, "Azure y capacidad", 3,
  "Para ponerlo en la nube se necesita una máquina de 16 GB; una de 4 GB no alcanza. Encendida solo unas cinco horas al día cuesta aproximadamente entre 25 y 30 dólares al mes; es un cálculo para verificar en el portal. Sobre capacidad, sí hicimos una prueba: en una laptop simulamos mil usuarios mirando el mapa a la vez y no hubo ni un error, con respuestas de 10 milisegundos. El límite en esa laptop está entre mil quinientos y dos mil quinientos. Lo que todavía no hicimos es medirlo en la nube, y lo decimos con claridad.",
  "Usuarios simulados = un programa que imita a muchos navegadores abiertos a la vez. p95 = el 95 % de las respuestas fueron más rápidas que ese tiempo.", "Nunca digan «soporta 10 000 usuarios». Digan «aguantó 1 000 simulados en una laptop sin errores; en la nube falta medirlo».", "Terminamos con las conclusiones."),
 (21, "Conclusiones", 3,
  "Para cerrar, comparamos con lo que se nos pidió. Tenemos el aplicativo web con tres modos de acceso, el aplicativo móvil como PWA, el código en GitHub, la ejecución en Linux y los tres manuales: instalación, configuración y uso. Lo pendiente es el ingreso con Google, tener varias cuentas de administrador y medir la capacidad real en la nube. Gracias, quedamos atentos a sus preguntas.",
  None, "Cierren mirando al público y pasen a las preguntas. Tengan este documento abierto en la sección de preguntas frecuentes.", None),
]

GLOSARIO = [
 ("Micro", "El bus, custer o combi del transporte público de Juliaca."),
 ("Aplicación web", "Un programa que se usa desde el navegador, sin instalar nada."),
 ("PWA (aplicación web progresiva)", "Una página web que se puede instalar en el celular y se abre como si fuera una app."),
 ("GPS", "El sistema del celular que sabe en qué lugar exacto está."),
 ("ETA (tiempo estimado de llegada)", "Los minutos que faltan para que la micro llegue al paradero."),
 ("Microservicio", "Un programa pequeño que hace una sola tarea. Varios juntos forman el sistema."),
 ("Gateway", "La puerta única de entrada: todo lo que pide la página pasa por ahí."),
 ("Eureka", "El registro donde cada servicio se anota al encenderse, para que los demás lo encuentren."),
 ("Servidor de configuración", "El programa que entrega a los demás sus ajustes (claves, puertos) sin tocar el código."),
 ("Base de datos", "El lugar donde se guarda la información de forma ordenada."),
 ("PostGIS", "Un complemento de PostgreSQL que sabe guardar mapas y calcular distancias."),
 ("Redis", "Una base de datos muy rápida que guarda cosas temporales, como la posición actual de cada micro."),
 ("Docker / contenedor", "Una caja que trae un programa con todo lo que necesita, para que funcione igual en cualquier computadora."),
 ("Docker Compose", "La herramienta que enciende todas las cajas juntas con un solo comando."),
 ("GitHub / repositorio", "Un sitio web donde se guarda el código del proyecto y su historia de cambios."),
 ("Token", "Una clave especial para entrar a un servicio sin usar la contraseña personal."),
 ("API", "La puerta por la que un programa le pide cosas a otro."),
 ("HTTPS", "La versión segura de una página web (el candadito del navegador)."),
 ("Circuit Breaker (cortacircuitos)", "Como el fusible de una casa: si un servicio falla, lo aísla para que no se caiga todo."),
 ("Angular / Leaflet", "Angular es la herramienta con que se hizo la página; Leaflet dibuja el mapa."),
 ("OpenStreetMap", "Un mapa libre hecho por voluntarios; de ahí salen las calles de Juliaca."),
 ("Azure", "La nube de Microsoft: computadoras que se alquilan por hora."),
]

# (tema, pregunta, respuesta)
FAQ = [
 ("Sobre el proyecto", "¿Para qué sirve esto en palabras simples?", "Para que el pasajero vea en un mapa dónde están las micros y cuánto falta para que llegue la suya, desde el celular, sin adivinar."),
 ("Sobre el proyecto", "¿Ya lo usa gente de verdad?", "No. Hoy funciona en demostración: las micros que se ven son 32 virtuales que se mueven solas por las rutas. Con choferes reales haría falta que cada micro envíe su posición."),
 ("Sobre el proyecto", "¿De dónde salen las rutas y los paraderos?", "Las 8 líneas y los 28 paraderos son datos de Juliaca cargados al inicio; las calles vienen de OpenStreetMap. El administrador puede crear y corregir rutas."),
 ("Sobre el proyecto", "¿Por qué no usaron Google Maps?", "Porque el mapa propio es gratis, no depende de terceros, pesa poco para el celular y nos deja dibujar solo lo que necesitamos. Usamos las calles de OpenStreetMap."),
 ("Sobre el proyecto", "¿Cómo saben dónde está cada micro?", "El celular del chofer (o el simulador en la demo) envía su posición GPS cada pocos segundos. El sistema la guarda y la borra sola a los 90 segundos si la micro deja de transmitir."),
 ("Uso", "¿El pasajero tiene que registrarse?", "No. Abre la página y la usa. No hay cuenta, y su ubicación no se guarda."),
 ("Uso", "¿Qué pasa si no quiero dar mi ubicación?", "Puede tocar el mapa para marcar dónde está; el sistema funciona igual."),
 ("Uso", "¿Cómo sé si conviene esperar?", "El sistema avisa si no hay ninguna micro en camino o si la próxima tarda más de 20 minutos."),
 ("Uso", "¿Qué hace el administrador?", "Registra rutas, empresas y micros, y puede cambiar cómo se ve cada micro en el mapa."),
 ("Uso", "¿Y el chofer cómo se conecta?", "Entra por «Chofer» con un código de 8 caracteres que le da el administrador. Elige su micro y su sentido, pulsa «Iniciar recorrido» y su celular envía la posición cada 4 segundos."),
 ("Instalación y configuración", "¿Qué se necesita para instalarlo?", "Linux, Docker con Compose, Git y al menos 8 GB de memoria (16 GB recomendado). Con un solo comando se levantan todos los programas."),
 ("Instalación y configuración", "¿Funciona en Windows?", "Debería, con Docker Desktop y WSL, pero no lo probamos. La plataforma probada es Linux."),
 ("Instalación y configuración", "¿Por qué tarda tanto la primera vez?", "Porque descarga y construye ocho imágenes. Las siguientes veces es mucho más rápido."),
 ("Instalación y configuración", "¿Dónde se cambian las claves?", "En el archivo .env (secretos) y en el repositorio de configuración (un archivo por servicio). El .env nunca se sube a GitHub."),
 ("Instalación y configuración", "¿Qué es SIMULACION=true?", "Activa las 32 micros virtuales de la demostración. En producción debe estar en false."),
 ("Código y datos", "¿Qué son los microservicios y por qué los usaron?", "Son varios programas pequeños que hacen cada uno una tarea, en vez de uno gigante. Permite que cada uno use su propia base de datos y se pueda reiniciar o copiar sin afectar a los demás."),
 ("Código y datos", "¿Por qué cuatro bases de datos distintas?", "Porque cada tipo de dato se guarda mejor en una herramienta distinta: mapas en PostGIS, datos ordenados en MySQL, posiciones rápidas en Redis y perfiles flexibles en MongoDB."),
 ("Código y datos", "¿Cómo calculan el tiempo de llegada?", "Colocan la micro sobre el recorrido, miden los metros hasta el paradero por la calle y dividen entre su velocidad (18 km/h si está casi parada)."),
 ("Código y datos", "¿Qué pasa si se cae un servicio?", "El cortacircuitos lo aísla: por ejemplo, si cae el servicio de rutas, las micros dicen «Servicio no disponible» y todo lo demás sigue; al volver, se recupera solo."),
 ("Código y datos", "¿Está probado?", "Tiene 33 pruebas automáticas (flota, geometría, tiempo de llegada, privacidad). La interfaz y las consultas de PostGIS se verificaron a mano."),
 ("Versión móvil", "¿Es una aplicación nativa de Android o iPhone?", "No. Es una PWA: la misma página web, que se instala en el celular. La ventaja es un solo código para los dos sistemas y sin pasar por una tienda."),
 ("Versión móvil", "¿Cómo se instala en el celular?", "Android: Chrome, menú de tres puntos, «Instalar aplicación». iPhone: Safari, Compartir, «Agregar a pantalla de inicio». Debe abrirse por HTTPS."),
 ("Versión móvil", "¿Por qué hace falta HTTPS?", "Porque el navegador solo deja usar el GPS y instalar la app en páginas seguras."),
 ("Versión móvil", "¿Funciona sin internet?", "La carcasa de la app abre sin conexión, pero las posiciones y los tiempos siempre se piden en vivo, así que sin internet no hay datos."),
 ("Seguridad y privacidad", "¿Hay inicio de sesión?", "Sí, en tres modos: el pasajero entra sin cuenta con un alias anónimo, el chofer con un código y el administrador con usuario y clave. El servidor valida cada petición. Falta el ingreso con Google y tener varias cuentas de administrador."),
 ("Seguridad y privacidad", "¿Qué datos personales guardan?", "Ninguno del pasajero por defecto. Si activa el historial, se guarda de forma opcional y se borra a los 90 días; puede borrar su cuenta cuando quiera."),
 ("Costos y escala", "¿Cuánto costaría ponerlo en la nube?", "En Azure se recomienda una máquina de 16 GB. Encendida unas 150 horas al mes serían unos 25 a 30 dólares, y siempre encendida unos 140. Son cálculos aproximados; hay que verificar el precio en el portal."),
 ("Costos y escala", "¿Cuántos usuarios aguanta?", "En una laptop simulamos 1 000 usuarios mirando el mapa a la vez: cero errores y respuestas de unos 10 ms. El límite en esa laptop está entre 1 500 y 2 500. En la nube todavía no lo medimos, así que no lo afirmamos."),
 ("Costos y escala", "¿Qué pasa si alguien intenta tumbar la página?", "Tiene límites por conexión y bloqueo de intentos de clave, y está pensada para ponerse detrás de Cloudflare, que absorbe los ataques de saturación. No la probamos contra un ataque real."),
 ("Costos y escala", "¿Ya lo probaron en AWS?", "No. Tenemos la guía paso a paso y la prueba de carga lista para correr desde otra máquina, pero falta ejecutarla en la nube."),
 ("Costos y escala", "¿Se acabará el crédito de la nube?", "Depende de cuánto tiempo se deje encendido. Se ahorra apagando la máquina fuera de horario: una máquina apagada no cobra cómputo."),
 ("Si no sabes", "No sé la respuesta: ¿qué digo?", "«No lo tenemos medido o probado todavía; está en nuestras limitaciones y sería el siguiente paso.» No inventen datos."),
 ("Si no sabes", "Me preguntan algo muy técnico que no entendí.", "«Eso lo explica mejor mi compañero de código» y pasen la palabra al integrante del bloque de código web y datos; o digan «está detallado en el manual»."),
]

DEMO = [
 ("Antes de empezar (10 minutos antes)", ["Levanten todo y esperen 2 minutos: docker compose ps debe mostrar 12 contenedores en Up.", "Abran http://localhost:4200 y comprueben que dice «En vivo» en verde.", "Tengan abiertas, en pestañas: el mapa, Eureka (:8761) y la pantalla de micros.", "Si van a mostrar el celular: tengan lista la dirección HTTPS y el celular con batería.", "Tengan este PDF y las diapositivas en otra pantalla o impresas."]),
 ("Orden de la demostración", ["Mapa del pasajero: mostrar micros moviéndose y la etiqueta «En vivo».", "Elegir una línea: leer en voz alta «Próxima micro en N min».", "Pantalla de micros: cambiar color o cartel de una micro y volver al mapa.", "Eureka: mostrar los servicios registrados.", "Opcional: detener ms-rutas-service para mostrar «Servicio no disponible»."]),
 ("Si algo falla", ["No entren en pánico: digan «vamos a mostrar la captura» y pasen a la lámina correspondiente.", "Si la página no carga: esperen 1 o 2 minutos, los servicios se están registrando.", "Si no hay internet: la demo local funciona igual, solo el celular necesita conexión.", "Nunca improvisen datos: si no saben, usen las frases de la sección «Si no sabes»."]),
]

PRE = r"""\documentclass[12pt,a4paper]{article}
\usepackage[T1]{fontenc}\usepackage[utf8]{inputenc}\usepackage[spanish,es-noshorthands]{babel}
\usepackage{tgheros}\renewcommand{\familydefault}{\sfdefault}
\usepackage[a4paper,margin=2.2cm]{geometry}
\usepackage{xcolor}\usepackage{enumitem}\usepackage{graphicx}\usepackage{booktabs}\usepackage{longtable}\usepackage{array}
\usepackage{fancyhdr}\usepackage{titlesec}\usepackage[most]{tcolorbox}\usepackage[hidelinks]{hyperref}
\definecolor{navy}{HTML}{0E0F55}\definecolor{naranja}{HTML}{F5A000}\definecolor{gris}{HTML}{F3F4F8}\definecolor{rojo}{HTML}{C0392B}\definecolor{verde}{HTML}{1E8E5A}
\setlength{\parindent}{0pt}\setlength{\parskip}{6pt}\linespread{1.15}
\setcounter{secnumdepth}{0}
\titleformat{\section}{\Large\bfseries\color{navy}}{}{0pt}{}\titlespacing*{\section}{0pt}{16pt}{8pt}
\titleformat{\subsection}{\large\bfseries\color{navy}}{}{0pt}{}\titlespacing*{\subsection}{0pt}{12pt}{4pt}
\pagestyle{fancy}\fancyhf{}\renewcommand{\headrulewidth}{0pt}\fancyhead[L]{\small\color{gray}Trafiqueishon · Guion y preguntas frecuentes}\fancyfoot[C]{\thepage}
\newtcolorbox{dices}{colback=gris,colframe=gris,boxrule=0pt,arc=3pt,left=8pt,right=8pt,top=6pt,bottom=6pt,fontupper=\large}
\newtcolorbox{aviso}[1][]{colback=white,colframe=naranja,boxrule=1pt,arc=3pt,left=6pt,right=6pt,top=3pt,bottom=3pt,#1}
\newcommand{\etiqueta}[1]{\textbf{\color{navy}#1}}
"""

def esc(t):
    for a, b in (("\\", r"\textbackslash{}"), ("&", r"\&"), ("%", r"\%"), ("$", r"\$"), ("#", r"\#"), ("_", r"\_"), ("{", r"\{"), ("}", r"\}")):
        t = t.replace(a, b)
    return t.replace("«", "«").replace("→", "$\\rightarrow$")

def documento(clave, curso, docente, autores):
    expone = [autores[0], autores[1], autores[2], autores[3] + (f" y {autores[4]}" if len(autores) > 4 else "")]
    t = [PRE, r"\begin{document}", r"\thispagestyle{empty}", r"\begin{center}",
         r"\includegraphics[height=2cm]{logos/logo-universidad.png}\hspace{1.5cm}\includegraphics[height=2.1cm]{logos/logo-carrera.png}\\[1.2cm]",
         r"{\Huge\bfseries\color{navy} Guion y preguntas frecuentes}\\[0.4cm]{\Large Trafiqueishon – Rutas de Juliaca}\\[1cm]",
         r"{\large Material interno del equipo expositor}\\[1.5cm]",
         "\\\\".join(esc(a) for a in autores) + r"\\[0.6cm]" + esc(curso) + r"\\Docente: " + esc(docente) + r"\\13 de diciembre de 2026",
         r"\end{center}", r"\vfill",
         r"\begin{aviso}Este documento es para \textbf{quienes exponen}. Cada lámina trae lo que se dice con palabras sencillas, qué significan las palabras difíciles y qué hacer si algo sale mal. Al final están las preguntas que puede hacer el público y un plan para la demostración. No es para entregar al docente.\end{aviso}",
         r"\newpage", r"\tableofcontents", r"\newpage"]
    # Cómo usar
    t += [r"\section{Cómo usar este documento}",
          r"\begin{itemize}[leftmargin=*]",
          r"\item \textbf{Hablen simple.} El público no sabe de programación: usen las palabras del guion y expliquen cada término difícil la primera vez.",
          r"\item \textbf{No lean las diapositivas.} Cada lámina tiene pocas palabras a propósito; el guion dice lo que hay que contar.",
          r"\item \textbf{Cada lámina dura de 1 a 2 minutos.} Son 21 láminas: unos 30 a 40 minutos en total. Si les dan 15 minutos, usen solo las láminas 2, 3, 4, 8, 12, 14, 17 y 21.",
          r"\item \textbf{La honestidad suma.} Lo que no está hecho se dice claro (login del administrador, pantalla del chofer, medir la capacidad); así nadie los sorprende.",
          r"\end{itemize}",
          r"\subsection{Quién expone qué}",
          r"\begin{longtable}{@{}p{4.2cm}p{5.8cm}p{1.6cm}p{3.4cm}@{}}\toprule \textbf{Bloque} & \textbf{Expone} & \textbf{Láminas} & \textbf{Tiempo}\\ \midrule \endhead"]
    for i, (n, d, lam) in enumerate(BLOQUES):
        t.append(f"{esc(n)} & {esc(expone[i])} & {lam} & 6 a 10 min\\\\")
    t += [r"\bottomrule\end{longtable}", r"La lámina 1 la presenta cualquiera del equipo. Para cambiar quién expone cada bloque, basta con reordenar la lista de autores en el script que genera las diapositivas.",
          r"\newpage"]
    # Guion
    t.append(r"\section{Guion lámina por lámina}")
    bloque_actual = None
    for (n, titulo, b, dices, dificil, ojo, trans) in LAMINAS:
        if b is not None and b != bloque_actual:
            bloque_actual = b
            t.append(rf"\subsection*{{\color{{naranja}}Bloque {b+1}: {esc(BLOQUES[b][0])} — expone {esc(expone[b])}}}")
        t.append(rf"\subsection{{Lámina {n}. {esc(titulo)}}}")
        t.append(rf"\etiqueta{{Lo que dices}}\begin{{dices}}{esc(dices)}\end{{dices}}")
        if dificil: t.append(rf"\etiqueta{{Palabras difíciles.}} {esc(dificil)}")
        if ojo: t.append(rf"\etiqueta{{Ojo.}} {esc(ojo)}")
        if trans: t.append(rf"\etiqueta{{Para pasar a la siguiente.}} \textit{{{esc(trans)}}}")
        if n in (5, 10, 14, 18): t.append(r"\newpage")
    # Glosario
    t += [r"\newpage", r"\section{Palabras difíciles, explicadas fácil}", r"\begin{longtable}{@{}p{5cm}p{11.2cm}@{}}\toprule \textbf{Palabra} & \textbf{Qué significa} \\ \midrule \endhead"]
    for p, d in GLOSARIO: t.append(rf"\textbf{{{esc(p)}}} & {esc(d)}\\")
    t += [r"\bottomrule\end{longtable}"]
    # FAQ
    t += [r"\newpage", r"\section{Preguntas frecuentes del público}", r"Las respuestas son cortas a propósito: se pueden decir en menos de un minuto. Si la pregunta es del docente y pide más detalle, remítanse al manual."]
    tema = None
    for (tm, q, a) in FAQ:
        if tm != tema:
            tema = tm; t.append(rf"\subsection{{{esc(tm)}}}")
        t.append(rf"\textbf{{\color{{navy}}P: {esc(q)}}}\\ {esc(a)}")
    # Demo
    t += [r"\newpage", r"\section{Plan de la demostración en vivo}"]
    for titulo, items in DEMO:
        t.append(rf"\subsection{{{esc(titulo)}}}\begin{{itemize}}[leftmargin=*]" + "".join(rf"\item {esc(i)}" for i in items) + r"\end{itemize}")
    t += [r"\vfill", r"\begin{aviso}\textbf{Frase de rescate:} «Eso todavía no lo hemos medido ni probado; está en nuestras limitaciones y sería el siguiente paso.» Es mejor decirlo que inventar.\end{aviso}", r"\end{document}"]
    return "\n".join(t)

def main():
    for clave, (curso, docente, autores) in CURSOS.items():
        src = RAIZ / "documentacion" / "latex" / "entrega" / clave; src.mkdir(parents=True, exist_ok=True)
        out = RAIZ / "documentacion" / "entrega" / clave; out.mkdir(parents=True, exist_ok=True)
        tex = src / "Guion_y_Preguntas_Frecuentes.tex"; tex.write_text(documento(clave, curso, docente, autores))
        shutil.copytree(RAIZ / "documentacion" / "latex" / "logos", src / "logos", dirs_exist_ok=True)
        for _ in range(2):
            r = subprocess.run(["pdflatex", "-interaction=nonstopmode", "-halt-on-error", tex.name], cwd=src, capture_output=True, text=True, errors="replace")
            if r.returncode: sys.exit(r.stdout[-3000:])
        shutil.move(src / "Guion_y_Preguntas_Frecuentes.pdf", out / "Guion_y_Preguntas_Frecuentes.pdf")
        for e in ("aux", "log", "out", "toc"): (src / f"Guion_y_Preguntas_Frecuentes.{e}").unlink(missing_ok=True)
        shutil.rmtree(src / "logos")
        print("OK", clave)

if __name__ == "__main__":
    main()
