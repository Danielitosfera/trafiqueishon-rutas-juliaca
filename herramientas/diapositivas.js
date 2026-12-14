// Genera las 21 diapositivas de Trafiqueishon – Rutas de Juliaca (portada + 4 bloques de 5), una version por curso.
// Uso:  NODE_PATH=<carpeta con node_modules> node herramientas/diapositivas.js
// Requiere: pptxgenjs, react, react-dom, react-icons, sharp.  Salida: documentacion/entrega/<curso>/Diapositivas_Trafiqueishon.pptx
const path = require("path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const sharp = require("sharp");
const pptxgen = require("pptxgenjs");
const fa = require("react-icons/fa");

const RAIZ = path.resolve(__dirname, "..");
const CAP = (f) => path.join(RAIZ, "documentacion", "latex", "capturas", f);
const LOGO = (f) => path.join(RAIZ, "documentacion", "latex", "logos", f);
const NAVY = "0E0F55", ORANGE = "F5A000", INK = "1B1B3A", MUT = "5B6075", SOFT = "F3F4F8", WHITE = "FFFFFF", GREEN = "1E8E5A", RED = "C0392B";
const HEAD = "Cambria", BODY = "Calibri";

const BASE = ["Hanco Pomari, Beto Cuquin", "Taza Condori, Josue Daniel", "Yujra Ramirez, Luis Fernando", "Mamani Flores, Eberth Paulo"];
// Bloques: 1 Uso · 2 Ejecucion e instalacion · 3 Codigo web y datos · 4 Version movil. Reordena "autores" para reasignar quien expone.
const CURSOS = {
  formulacion: { curso: "Formulación y Evaluación de Proyectos", docente: "Roel Dante Gomes Apaza", autores: BASE },
  dinamica: { curso: "Dinámica de Sistemas", docente: "Tipo Mamani Noé Wilber", autores: [...BASE, "Gonzales Yerba, Jean Piere"] },
};
const FECHA = "13 de diciembre de 2026";
const BLOQUES = ["Uso del sistema", "Ejecución e instalación", "Código web y datos", "Versión móvil"];

async function icono(Comp, color, px = 256) {
  const svg = renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(px) }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}
const T = (s, txt, o) => s.addText(txt, { isTextBox: true, margin: 0, fontFace: BODY, color: INK, ...o });
const circulo = async (s, Comp, x, y, d, fondo, color = WHITE) => {
  s.addShape("ellipse", { x, y, w: d, h: d, fill: { color: fondo }, line: { color: fondo }, objectName: "circulo-icono" });
  const k = d * 0.5;
  s.addImage({ data: await icono(Comp, color), x: x + (d - k) / 2, y: y + (d - k) / 2, w: k, h: k, altText: "icono" });
};
const panel = (s, x, y, w, h) => s.addShape("roundRect", { x, y, w, h, fill: { color: SOFT }, line: { color: SOFT }, rectRadius: 0.1, objectName: "panel" });
const sombra = () => ({ type: "outer", color: "000000", opacity: 0.25, blur: 8, offset: 3, angle: 90 });
const lista = (s, items, o) => T(s, items.map((t, i) => ({ text: t, options: { breakLine: i < items.length - 1, bullet: true } })), { fontSize: 16, valign: "top", paraSpaceAfter: 10, ...o });
const comando = (s, x, y, w, txt, size = 12) => {
  s.addShape("roundRect", { x, y, w, h: 0.5, fill: { color: INK }, line: { color: INK }, rectRadius: 0.08, objectName: "comando" });
  T(s, txt, { x: x + 0.15, y, w: w - 0.3, h: 0.5, fontFace: "Courier New", fontSize: size, color: "FFD27A", valign: "middle" });
};
const numero = (s, n, x, y, col) => {
  s.addShape("ellipse", { x, y, w: 0.55, h: 0.55, fill: { color: col }, line: { color: col }, objectName: "numero" });
  T(s, String(n), { x, y, w: 0.55, h: 0.55, fontSize: 16, bold: true, color: WHITE, align: "center", valign: "middle" });
};
const stat = (s, n, d, x, y, w, col = NAVY) => {
  T(s, n, { x, y, w, h: 0.9, fontFace: HEAD, fontSize: 40, bold: true, color: col });
  T(s, d, { x, y: y + 0.95, w, h: 0.8, fontSize: 14, color: MUT, valign: "top" });
};
const tabla = (s, filas, o) => s.addTable(filas.map((f, i) => f.map((t) => (i === 0
  ? { text: t, options: { bold: true, color: WHITE, fill: { color: NAVY }, fontSize: 13 } }
  : { text: t, options: { fontSize: 12, color: INK } }))), { border: { type: "solid", pt: 0.5, color: "D5D8E3" }, valign: "middle", fontFace: BODY, ...o });
const foto = (s, f, x, y, w, h, alt) => s.addImage({ path: CAP(f), x, y, w, h, altText: alt, shadow: sombra() });

async function construir(clave) {
  const { curso, docente, autores } = CURSOS[clave];
  const expone = [0, 1, 2, 3].map((i) => (i === 3 && autores[4] ? `${autores[3]} y ${autores[4]}` : autores[i]));
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.title = "Trafiqueishon – Rutas de Juliaca";
  pres.author = autores.join("; ");
  pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };
  pres.defineSlideMaster({ title: "CONTENIDO", background: { color: WHITE },
    objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.3, w: 8.8, h: 0.8, fontFace: HEAD, fontSize: 30, bold: true, color: NAVY, margin: 0, align: "left", valign: "middle" }, text: "" } }],
    slideNumber: { x: 9.1, y: 5.2, w: 0.5, h: 0.25, fontFace: BODY, fontSize: 10, color: MUT, align: "right" } });
  pres.defineSlideMaster({ title: "PORTADA", background: { color: WHITE } });
  pres.defineSlideMaster({ title: "CIERRE", background: { color: NAVY } });
  const contenido = (b, titulo, notas) => {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    s.addText(titulo, { placeholder: "title" });
    s.addNotes(notas);
    T(s, `${BLOQUES[b]}  ·  Expone: ${expone[b]}`, { x: 0.6, y: 5.2, w: 7.5, h: 0.25, fontSize: 10, color: MUT });
    return s;
  };

  // 1 · Portada
  {
    const s = pres.addSlide({ masterName: "PORTADA" });
    s.addImage({ path: LOGO("logo-universidad.png"), x: 0.6, y: 0.45, w: 2.9, h: 1.0, altText: "Logo Universidad Nacional de Juliaca" });
    s.addImage({ path: LOGO("logo-carrera.png"), x: 8.35, y: 0.3, w: 1.05, h: 1.0, altText: "Logo Ingeniería de Software y Sistemas" });
    T(s, "Trafiqueishon", { x: 0.6, y: 1.65, w: 8.8, h: 0.9, fontFace: HEAD, fontSize: 56, bold: true, color: NAVY });
    T(s, "Rutas de Juliaca: ¿mi micro va a pasar y cuánto falta?", { x: 0.6, y: 2.6, w: 8.8, h: 0.5, fontSize: 22, color: ORANGE, bold: true });
    T(s, autores.map((a, i) => ({ text: a, options: { breakLine: i < autores.length - 1 } })), { x: 0.6, y: 3.65, w: 4.6, h: 1.6, fontSize: 14, valign: "top", paraSpaceAfter: 2 });
    T(s, [{ text: "Carrera de Ingeniería de Software y Sistemas", options: { breakLine: true, bold: true } }, { text: curso, options: { breakLine: true } }, { text: "Docente: " + docente, options: { breakLine: true } }, { text: FECHA }],
      { x: 5.4, y: 3.65, w: 4.0, h: 1.6, fontSize: 14, color: MUT, valign: "top", paraSpaceAfter: 2 });
    s.addNotes("Presentación del equipo. El proyecto se expone en 4 bloques de 5 láminas: uso, ejecución e instalación, código web y datos, y versión móvil.");
  }

  // ───────── BLOQUE 1 · USO ─────────
  { // 2
    const s = contenido(0, "La pregunta de todo pasajero", "En Juliaca no hay un lugar donde ver dónde está el micro ni cuánto tardará. Trafiqueishon lo muestra en un mapa, en vivo, y responde: ¿mi micro va a pasar y cuánto falta?");
    T(s, "¿Mi micro va a pasar y cuánto falta?", { x: 0.6, y: 1.4, w: 5.4, h: 1.9, fontFace: HEAD, fontSize: 38, bold: true, color: NAVY, valign: "top" });
    T(s, "Hoy el pasajero espera sin saber si la micro viene ni cuánto tarda.", { x: 0.6, y: 3.45, w: 5.0, h: 1.0, fontSize: 17, color: MUT, valign: "top" });
    stat(s, "8", "líneas de micro", 6.4, 1.4, 1.6, NAVY); stat(s, "28", "paraderos reales", 8.0, 1.4, 1.6, ORANGE);
    panel(s, 6.4, 3.4, 3.0, 1.35);
    T(s, "Web + móvil · 8 programas · 4 bases de datos", { x: 6.6, y: 3.4, w: 2.6, h: 1.35, fontSize: 15, bold: true, color: NAVY, valign: "middle" });
  }
  { // 3
    const s = contenido(0, "Uso · El mapa del pasajero", "El pasajero abre la página y ve las cinco líneas más cercanas, las micros moviéndose y la etiqueta En vivo. No necesita cuenta.");
    foto(s, "mapa_inicio.png", 3.3, 1.3, 6.1, 3.64, "Mapa del pasajero con las líneas cercanas y las micros en vivo");
    lista(s, ["Las 5 líneas más cercanas", "Micros moviéndose en vivo", "La micro más cercana a ti", "Sin cuenta ni registro"], { x: 0.6, y: 1.5, w: 2.5, h: 3.2, fontSize: 15 });
  }
  { // 4
    const s = contenido(0, "Uso · ¿Va a pasar? ¿Cuánto falta?", "Al elegir una línea se ven su ida y su vuelta, sus paraderos y el tiempo que falta para la próxima micro. Si no viene ninguna, o tarda más de 20 minutos, el sistema avisa que no conviene esperar.");
    foto(s, "mapa_linea.png", 3.3, 1.3, 6.1, 3.64, "Línea elegida con su ida, vuelta, paraderos y minutos para la próxima micro");
    lista(s, ["Ida y vuelta de la línea", "«Próxima micro en N min»", "Aviso si no conviene esperar", "Tiempo medido sobre el recorrido"], { x: 0.6, y: 1.5, w: 2.5, h: 3.2, fontSize: 15 });
  }
  { // 5
    const s = contenido(0, "Uso · El administrador", "El administrador entra con usuario y clave. Registra rutas, empresas y micros, y da a cada chofer un código de acceso que puede retirar cuando quiera. Cada micro se personaliza con vista previa en vivo y el pasajero ve el cambio en menos de un minuto.");
    foto(s, "micros_formulario.png", 0.6, 1.3, 5.7, 3.6, "Formulario de micros con vista previa de su aspecto");
    lista(s, ["Rutas, empresas y micros", "Códigos para los choferes", "Tipo, pintura, colores y cartel", "Se ve en el mapa en menos de 1 min"], { x: 6.7, y: 1.5, w: 2.7, h: 3.2, fontSize: 15 });
  }
  { // 6
    const s = contenido(0, "Quién entra y cómo", "Hay tres modos de entrar. El pasajero no necesita cuenta: recibe un alias anónimo. El chofer entra con un código de 8 caracteres que le da el administrador y comparte la posición de su micro. El administrador entra con usuario y clave; tras 5 intentos fallidos se bloquea 5 minutos. El servidor valida cada petición, no solo la pantalla.");
    tabla(s, [["Rol", "Pantalla", "Cómo entra"],
      ["Pasajero", "/mapa", "Libre: alias anónimo, sin cuenta"],
      ["Chofer", "/chofer", "Código de 8 caracteres"],
      ["Administrador", "/rutas /empresas /micros /choferes", "Usuario y clave (sesión de 8 h)"]],
      { x: 0.6, y: 1.5, w: 8.8, colW: [1.9, 3.7, 3.2], rowH: 0.55 });
    T(s, "Privacidad: no se guarda la ubicación del pasajero; «Ayudar a mejorar» es opcional y se borra a los 90 días.", { x: 0.6, y: 4.0, w: 8.8, h: 0.6, fontSize: 15, color: MUT });
  }

  // ───────── BLOQUE 2 · EJECUCIÓN ─────────
  { // 7
    const s = contenido(1, "Requisitos y código en GitHub", "El proyecto vive en dos repositorios de GitHub: el código y la configuración. Se necesita Docker con Compose, Git y al menos 8 GB de memoria.");
    const it = [[fa.FaGitAlt, "Dos repositorios", "trafiqueishon-rutas-juliaca y trafiqueishon-rutas-juliaca-config"], [fa.FaDocker, "Docker + Compose v2", "Se probó con Compose 5.8"], [fa.FaMemory, "8 GB de RAM", "Se recomiendan 16 GB: 7 JVM y 4 bases"], [fa.FaLinux, "Linux", "Plataforma de referencia"]];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + (i % 2) * 4.5, y = 1.4 + Math.floor(i / 2) * 1.45;
      await circulo(s, it[i][0], x, y, 0.8, i % 2 ? ORANGE : NAVY);
      T(s, it[i][1], { x: x + 1.0, y, w: 3.3, h: 0.4, fontSize: 18, bold: true, color: NAVY });
      T(s, it[i][2], { x: x + 1.0, y: y + 0.42, w: 3.3, h: 0.7, fontSize: 13, color: MUT, valign: "top" });
    }
    comando(s, 0.6, 4.4, 8.8, "git clone https://github.com/Danielitosfera/trafiqueishon-rutas-juliaca.git", 12);
  }
  { // 8
    const s = contenido(1, "Instalar con Docker Compose", "Tres pasos: clonar los dos repositorios, levantar todo con un solo comando y comprobar. La primera vez tarda entre 6 y 10 minutos porque construye las imágenes.");
    [["Clonar los 2 repositorios", "git clone …trafiqueishon-rutas-juliaca  ·  …-config"], ["Levantar los 12 contenedores", "docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build"], ["Comprobar", "docker compose ps   →   http://localhost:4200"]].forEach(([t, c], i) => {
      const y = 1.5 + i * 1.1; numero(s, i + 1, 0.6, y, NAVY);
      T(s, t, { x: 1.45, y, w: 3.2, h: 0.55, fontSize: 17, bold: true, color: NAVY, valign: "middle" });
      comando(s, 4.6, y + 0.02, 4.8, c, 9.5);
    });
    T(s, "Primera vez: 6 a 10 minutos. Espera 1–2 minutos más a que los servicios se registren.", { x: 0.6, y: 4.7, w: 8.8, h: 0.4, fontSize: 14, color: MUT });
  }
  { // 9
    const s = contenido(1, "Instalar con una ventana por servicio", "Es la forma que usan las guías del curso: cada microservicio corre en su propia ventana y se ven sus registros por separado. Tres scripts: bases, ventanas y parar.");
    foto(s, "eureka.png", 5.3, 1.4, 4.1, 2.59, "Panel de Eureka con los servicios registrados");
    [["./herramientas/1-bases.sh", "4 bases de datos en Docker"], ["./herramientas/2-ventanas.sh --dos-instancias", "8 ventanas, una por servicio"], ["./herramientas/3-parar.sh --bases", "Apagar todo"]].forEach(([c, d], i) => {
      const y = 1.4 + i * 1.25;
      comando(s, 0.6, y, 4.5, c, 10);
      T(s, d, { x: 0.6, y: y + 0.55, w: 4.5, h: 0.4, fontSize: 14, color: MUT });
    });
    T(s, "Eureka lista los servicios registrados", { x: 5.3, y: 4.1, w: 4.1, h: 0.4, fontSize: 13, color: MUT });
  }
  { // 10
    const s = contenido(1, "Configuración", "Hay tres lugares de configuración: el archivo .env con los secretos, el Docker Compose con los contenedores y el repositorio de configuración con un archivo por servicio. El Config Server tiene dos perfiles: native para probar en local y git para el servidor real.");
    tabla(s, [["Variable (.env)", "Para qué sirve"], ["DB_PASSWORD", "Clave de PostgreSQL y MySQL"], ["CONFIG_PASSWORD", "Clave del Config Server"], ["CONFIG_GIT_URI / USER / TOKEN", "Repositorio de configuración"], ["FRONTEND_URL", "Dirección de la página (CORS)"], ["SIMULACION", "true = micros virtuales (demo)"]],
      { x: 0.6, y: 1.4, w: 5.6, colW: [2.9, 2.7], rowH: 0.42 });
    [["native", "prueba local, sin internet", GREEN], ["git", "servidor real, desde GitHub", NAVY]].forEach(([t, d, col], i) => {
      const y = 1.4 + i * 1.0;
      s.addShape("roundRect", { x: 6.6, y, w: 2.8, h: 0.85, fill: { color: col }, line: { color: col }, rectRadius: 0.1, objectName: "perfil" });
      T(s, [{ text: "Perfil " + t, options: { bold: true, fontSize: 15, breakLine: true } }, { text: d, options: { fontSize: 12 } }], { x: 6.8, y, w: 2.5, h: 0.85, color: WHITE, valign: "middle" });
    });
    T(s, "El .env nunca se sube a Git.", { x: 6.6, y: 3.5, w: 2.8, h: 0.5, fontSize: 14, bold: true, color: RED });
  }
  { // 11
    const s = contenido(1, "Comprobar y problemas frecuentes", "Para comprobar: doce contenedores en estado Up y cinco servicios en Eureka. Los fallos más comunes son cambiar la clave de la base con volúmenes ya creados y abrir la página antes de que los servicios se registren.");
    panel(s, 0.6, 1.4, 4.3, 3.3); panel(s, 5.1, 1.4, 4.3, 3.3);
    T(s, "Debe verse", { x: 0.85, y: 1.55, w: 3.8, h: 0.4, fontSize: 16, bold: true, color: GREEN });
    lista(s, ["12 contenedores en «Up»", "5 servicios en Eureka", "El mapa con «En vivo» en verde"], { x: 0.85, y: 2.1, w: 3.9, h: 2.5, fontSize: 14 });
    T(s, "Si algo falla", { x: 5.35, y: 1.55, w: 3.8, h: 0.4, fontSize: 16, bold: true, color: RED });
    lista(s, ["«No hay líneas»: esperar 1–2 min a que se registren", "Error de clave: se cambió DB_PASSWORD con datos ya creados", "Puerto ocupado: docker compose down", "Falta memoria: cerrar programas (16 GB ideal)"], { x: 5.35, y: 2.1, w: 3.9, h: 2.5, fontSize: 13 });
  }

  // ───────── BLOQUE 3 · CÓDIGO WEB Y DATOS ─────────
  { // 12
    const s = contenido(2, "Arquitectura de microservicios", "El navegador habla solo con el Gateway. El Gateway reparte las llamadas a cuatro servicios de negocio usando Eureka para encontrarlos. El Config Server les entrega su configuración al arrancar.");
    const nodos = [["Angular", "Página web (4200)", NAVY, 0.6, 1.4], ["Gateway", "Puerta única (8080)", ORANGE, 3.7, 1.4], ["Rutas · Flota", "Seguimiento · Pasajeros", GREEN, 6.8, 1.4]];
    for (const [t, d, col, x, y] of nodos) {
      s.addShape("roundRect", { x, y, w: 2.6, h: 1.3, fill: { color: col }, line: { color: col }, rectRadius: 0.1, objectName: "nodo" });
      T(s, [{ text: t, options: { bold: true, fontSize: 18, breakLine: true } }, { text: d, options: { fontSize: 13 } }], { x: x + 0.1, y, w: 2.4, h: 1.3, color: WHITE, align: "center", valign: "middle" });
    }
    for (const x of [3.45, 6.55]) s.addImage({ data: await icono(fa.FaArrowRight, MUT), x: x - 0.1, y: 1.9, w: 0.3, h: 0.3, altText: "flecha" });
    [["Config Server :7070", "entrega la configuración"], ["Eureka :8761", "registro de servicios"]].forEach(([t, d], i) => {
      panel(s, 0.6 + i * 4.5, 3.2, 4.3, 0.95);
      T(s, [{ text: t, options: { bold: true, fontSize: 15, color: NAVY, breakLine: true } }, { text: d, options: { fontSize: 13, color: MUT } }], { x: 0.8 + i * 4.5, y: 3.2, w: 3.9, h: 0.95, valign: "middle" });
    });
    T(s, "7 programas Java + Angular · cada servicio con su propia base de datos", { x: 0.6, y: 4.5, w: 8.8, h: 0.4, fontSize: 14, color: MUT });
  }
  { // 13
    const s = contenido(2, "Cuatro bases de datos, cada una para lo suyo", "Cada servicio usa la base que mejor le conviene: PostGIS para geografía, MySQL para datos ordenados de la flota, Redis para posiciones que cambian cada segundo y MongoDB para el perfil flexible del pasajero.");
    tabla(s, [["Servicio", "Base de datos", "Por qué"],
      ["ms-rutas-service", "PostgreSQL + PostGIS", "Guarda trazados y paraderos como geografía"],
      ["ms-flota-service", "MySQL", "Empresas, choferes y micros relacionados"],
      ["ms-seguimiento-service", "Redis", "Posición en vivo; expira sola a los 90 s"],
      ["ms-pasajeros-service", "MongoDB", "Perfil anónimo y favoritos; historial se borra a los 90 días"]],
      { x: 0.6, y: 1.4, w: 8.8, colW: [2.6, 2.3, 3.9], rowH: 0.6 });
    T(s, "Una micro guarda el número de su ruta, no una llave foránea: las bases no se mezclan.", { x: 0.6, y: 4.5, w: 8.8, h: 0.4, fontSize: 14, color: MUT });
  }
  { // 14
    const s = contenido(2, "Cómo se calcula el tiempo de llegada", "No se mide en línea recta: la micro se proyecta sobre el recorrido de su ruta y se miden los metros que le faltan hasta el paradero. Se descartan las micros que ya pasaron, las que van en otro sentido y las que el GPS ubica a más de 80 metros de la ruta. Tiempo igual a distancia entre velocidad; si está casi detenida se usa 18 km/h.");
    [["La micro envía su posición", "POST /seguimiento/posicion; se guarda en Redis"], ["Se proyecta sobre el trazado", "Metros de recorrido hasta el paradero, no en línea recta"], ["Se descartan las que no sirven", "Ya pasaron · otro sentido · a más de 80 m de la ruta"], ["Tiempo = distancia / velocidad", "18 km/h si está casi detenida; avisa si pasan de 20 min"]].forEach(([t, d], i) => {
      const y = 1.35 + i * 0.88; numero(s, i + 1, 0.6, y, i % 2 ? ORANGE : NAVY);
      T(s, t, { x: 1.4, y, w: 3.6, h: 0.55, fontSize: 16, bold: true, color: NAVY, valign: "middle" });
      T(s, d, { x: 5.1, y, w: 4.3, h: 0.55, fontSize: 14, color: MUT, valign: "middle" });
    });
  }
  { // 15
    const s = contenido(2, "Que no se caiga el sistema", "Eureka permite que los servicios se encuentren sin direcciones fijas. El LoadBalancer reparte entre dos copias de rutas. Feign llama a otros servicios y el Circuit Breaker evita que la caída de uno tumbe a los demás: si rutas cae, la micro dice Servicio no disponible y se recupera sola.");
    const it = [[fa.FaSitemap, "Eureka", "Registro: cada servicio se anuncia y se encuentra por nombre", NAVY], [fa.FaBalanceScale, "LoadBalancer", "Reparte entre las 2 copias de rutas (8081 y 8082)", ORANGE], [fa.FaPlug, "Feign", "Flota y seguimiento consultan a rutas", GREEN], [fa.FaShieldAlt, "Circuit Breaker", "Si rutas cae: «Servicio no disponible», sin romper nada", RED]];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + (i % 2) * 4.5, y = 1.4 + Math.floor(i / 2) * 1.6;
      await circulo(s, it[i][0], x, y, 0.8, it[i][3]);
      T(s, it[i][1], { x: x + 1.0, y, w: 3.3, h: 0.4, fontSize: 17, bold: true, color: NAVY });
      T(s, it[i][2], { x: x + 1.0, y: y + 0.42, w: 3.3, h: 0.9, fontSize: 13, color: MUT, valign: "top" });
    }
  }
  { // 16
    const s = contenido(2, "La página web y las pruebas", "La página está hecha con Angular 22 y Leaflet. El mapa no usa servidores de terceros: dibuja 5340 calles de Juliaca tomadas de OpenStreetMap. Hay tres temas de color y 33 pruebas automáticas.");
    foto(s, "mapa_oscuro.png", 4.6, 1.4, 4.8, 2.87, "Mapa en tema oscuro");
    stat(s, "33", "pruebas automáticas", 0.6, 1.3, 1.9, GREEN); stat(s, "5340", "calles dibujadas, sin terceros", 2.6, 1.3, 1.9, NAVY);
    lista(s, ["Angular 22 + Leaflet", "3 temas: Clásico, Oscuro, Claro", "Interceptores de carga y errores"], { x: 0.6, y: 3.3, w: 3.9, h: 1.6, fontSize: 14 });
  }

  // ───────── BLOQUE 4 · VERSIÓN MÓVIL ─────────
  { // 17
    const s = contenido(3, "Cómo se trabajó la versión móvil", "La versión móvil no es otra aplicación: es la misma página, adaptada. En pantallas angostas el panel sube desde abajo y el mapa queda arriba. Además es una aplicación web progresiva, con manifiesto y service worker, así que se instala. El mapa es liviano para celulares: calles menores solo al acercar y zoom limitado a Juliaca.");
    foto(s, "mapa_celular.png", 0.9, 1.15, 1.75, 3.68, "Pantalla del pasajero en el celular");
    lista(s, ["Misma página: el panel sube desde abajo", "PWA: manifiesto + service worker + íconos", "Mapa liviano: calles menores solo al acercar", "Zoom limitado a Juliaca (12–18)"], { x: 3.4, y: 1.5, w: 6.0, h: 3.2, fontSize: 17, paraSpaceAfter: 14 });
  }
  { // 18
    const s = contenido(3, "Instalar la aplicación en el celular", "En Android, Chrome ofrece Instalar aplicación. En iPhone, desde Safari con Agregar a pantalla de inicio. Hace falta abrir la dirección por HTTPS. Queda un ícono Rutas Juliaca y abre a pantalla completa.");
    panel(s, 0.6, 1.4, 4.3, 3.3); panel(s, 5.1, 1.4, 4.3, 3.3);
    await circulo(s, fa.FaAndroid, 0.85, 1.6, 0.8, GREEN); await circulo(s, fa.FaApple, 5.35, 1.6, 0.8, INK);
    T(s, "Android · Chrome", { x: 1.85, y: 1.6, w: 2.9, h: 0.8, fontSize: 18, bold: true, color: NAVY, valign: "middle" });
    T(s, "iPhone · Safari", { x: 6.35, y: 1.6, w: 2.9, h: 0.8, fontSize: 18, bold: true, color: NAVY, valign: "middle" });
    lista(s, ["Abrir la dirección HTTPS", "Menú de tres puntos", "«Instalar aplicación»"], { x: 0.85, y: 2.7, w: 3.8, h: 1.8, fontSize: 15 });
    lista(s, ["Abrir la dirección HTTPS", "Botón Compartir", "«Agregar a pantalla de inicio»"], { x: 5.35, y: 2.7, w: 3.8, h: 1.8, fontSize: 15 });
  }
  { // 19
    const s = contenido(3, "GPS, privacidad y seguridad", "El GPS del celular exige HTTPS. El pasajero no tiene cuenta y su ubicación no se guarda. Si activa «Ayudar a mejorar», se borra a los 90 días. El servidor valida el acceso del chofer y del administrador, limita las peticiones por IP y se protege con Cloudflare. Limitaciones: una sola cuenta de administrador y sin ingreso con Google.");
    const it = [[fa.FaMapMarkerAlt, "GPS", "Solo funciona por HTTPS; si no, se toca el mapa", NAVY], [fa.FaUserSecret, "Pasajero anónimo", "Sin cuenta; la ubicación no se guarda", GREEN], [fa.FaHistory, "Ayudar a mejorar", "Opcional y anónimo; se borra a los 90 días", ORANGE], [fa.FaShieldAlt, "Acceso protegido", "Login, límites por IP y Cloudflare contra DDoS", RED]];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + (i % 2) * 4.5, y = 1.4 + Math.floor(i / 2) * 1.6;
      await circulo(s, it[i][0], x, y, 0.8, it[i][3]);
      T(s, it[i][1], { x: x + 1.0, y, w: 3.3, h: 0.4, fontSize: 17, bold: true, color: NAVY });
      T(s, it[i][2], { x: x + 1.0, y: y + 0.42, w: 3.3, h: 0.9, fontSize: 13, color: MUT, valign: "top" });
    }
  }
  { // 20
    const s = contenido(3, "Azure y capacidad", "Para Azure se recomienda una máquina virtual de 4 vCPU y 16 GB; una de 4 GB no alcanza. Encendida 150 horas al mes cuesta entre 25 y 30 dólares aproximadamente; siempre encendida, unos 140. En una prueba local, 1 000 usuarios simulados no produjeron ningún error. En AWS todavía no se midió.");
    stat(s, "16 GB", "de RAM en la VM (4 GB no alcanza)", 0.6, 1.35, 2.7, NAVY);
    stat(s, "1 000", "usuarios simulados sin errores (local)", 3.5, 1.35, 2.7, GREEN);
    stat(s, "AWS", "sin medir: repetir desde otra máquina", 6.4, 1.35, 3.0, RED);
    panel(s, 0.6, 3.6, 8.8, 1.2);
    T(s, "Medido en una laptop (p95 de 10 ms con 1 000 usuarios; el límite está entre 1 500 y 2 500). Para ahorrar crédito en la nube: apagar la máquina cuando no se use. Precios estimados: verificar en el portal.", { x: 0.85, y: 3.6, w: 8.3, h: 1.2, fontSize: 15, color: NAVY, valign: "middle" });
  }
  { // 21
    const s = pres.addSlide({ masterName: "CIERRE" });
    s.addNotes("Cumplimos lo pedido: aplicativo web y móvil, código en GitHub, ejecución en Linux y tres manuales. Lo pendiente: ingreso con Google, varias cuentas de administrador y medir la capacidad en AWS. Gracias.");
    T(s, "Conclusiones", { x: 0.6, y: 0.35, w: 8.8, h: 0.6, fontFace: HEAD, fontSize: 32, bold: true, color: WHITE });
    ["Aplicativo web con 3 modos de acceso", "Aplicativo móvil (PWA)", "Código en GitHub", "Funciona en Linux", "Manual de instalación", "Manual de configuración", "Manual de uso"].forEach((t, i) => {
      const x = 0.6 + (i % 2) * 4.5, y = 1.15 + Math.floor(i / 2) * 0.5;
      T(s, [{ text: "✓  ", options: { color: ORANGE, bold: true } }, { text: t }], { x, y, w: 4.2, h: 0.4, fontSize: 16, color: WHITE });
    });
    T(s, [{ text: "Pendiente: ", options: { bold: true, color: ORANGE } }, { text: "ingreso con Google, varias cuentas de administrador y medir la capacidad en AWS." }], { x: 5.1, y: 2.65, w: 4.3, h: 1.0, fontSize: 14, color: "C9CCE6", valign: "top" });
    T(s, [
      { text: "Referencias", options: { bold: true, color: ORANGE, breakLine: true } },
      { text: "Docker. (s. f.). Docker Compose overview. https://docs.docker.com/compose/", options: { breakLine: true } },
      { text: "OpenStreetMap contributors. (s. f.). OpenStreetMap. https://www.openstreetmap.org", options: { breakLine: true } },
      { text: "Spring. (s. f.). Spring Cloud. https://spring.io/projects/spring-cloud" },
    ], { x: 0.6, y: 4.15, w: 8.8, h: 1.2, fontSize: 11, color: "C9CCE6", valign: "top", paraSpaceAfter: 2 });
  }

  const salida = path.join(RAIZ, "documentacion", "entrega", clave, "Diapositivas_Trafiqueishon.pptx");
  await pres.writeFile({ fileName: salida });
  console.log("OK", clave, "(21 láminas)");
}
(async () => { for (const k of Object.keys(CURSOS)) await construir(k); })();
