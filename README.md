# Trafiqueishon – Rutas de Juliaca

Sistema para el pasajero de micros de Juliaca: **¿mi micro va a pasar y cuánto falta?** Muestra las 5 rutas más cercanas, el recorrido de ida y de vuelta, los paraderos y las micros en vivo con su tiempo de llegada, y avisa cuando no conviene esperar (no hay micros en camino o la próxima llega en más de 20 min).

Arquitectura de **microservicios**: 4 servicios de negocio, cada uno con su propia base de datos y un motor distinto.

```
Angular :4200 ──► ms-gateway-server :8080 ──► ms-rutas-service      :8081/:8082 ──► PostgreSQL + PostGIS
   (mapa +         (puerta única, CORS,   ├─► ms-flota-service      :8083 ──────► MySQL
    CRUD)           lb:// por Eureka)     ├─► ms-seguimiento-service :8084 ──────► Redis
                                          └─► ms-pasajeros-service  :8085 ──────► MongoDB
   ms-config-server :7070 (configuración desde Git)    ms-eureka-server :8761 (registro)
   Feign + Circuit Breaker + LoadBalancer:  flota → rutas   ·   seguimiento → rutas
```

| Servicio | Puerto | Base de datos | Qué hace |
|---|---|---|---|
| `ms-config-server` | 7070 | repo `trafiqueishon-rutas-juliaca-config` | Configuración centralizada |
| `ms-eureka-server` | 8761 | – | Registro y descubrimiento |
| `ms-gateway-server` | 8080 | – | Único punto de entrada, CORS, enrutamiento `lb://` |
| `ms-rutas-service` | 8081 (+8082) | **PostgreSQL + PostGIS** | Rutas, paraderos (por coordenadas), trazados de **ida y vuelta**, rutas y paraderos cercanos |
| `ms-flota-service` | 8083 | **MySQL** | Empresas, choferes, micros y asignaciones (normalizado); valida la ruta con Feign |
| `ms-seguimiento-service` | 8084 | **Redis** | Posición en vivo (GEO), micros cercanas y **ETA sobre el trazado** |
| `ms-pasajeros-service` | 8085 | **MongoDB** | Perfil anónimo (alias), favoritos e historial opcional con borrado a los 90 días |
| `ms-frontend` | 4200 | – | Angular 22: mapa del pasajero + CRUD de administración con interceptors |

Versiones: Java 17 · Spring Boot 4.1.2 · Spring Cloud 2025.1.4 · springdoc 3.2.0 · Angular 22 (Node ≥ 22.12).

## Modelo de datos
```
ms-rutas-service (PostGIS)               ms-flota-service (MySQL)
  ruta ──< ruta_paradero >── paradero      empresa ──< chofer
   │      (orden, sentido)   (punto 4326)  empresa ──< micro ── ruta_id (id lógico, sin FK entre bases)
   └──< trazado (LineString IDA/VUELTA)    micro >──< chofer  vía asignacion(fecha, turno)

ms-seguimiento-service (Redis)           ms-pasajeros-service (MongoDB)
  micro:{placa}      hash, expira solo     pasajero {alias, proveedor, sub, favoritos[], guardarHistorial}
  activos:{ruta}:{s} zset de señales       viaje {pasajeroId, rutaId, paraderoId, fecha}  ← índice TTL 90 días
  micros:geo         índice GEO
```

## Cómo funciona el "¿va a pasar?"
1. Cada micro envía su posición (`POST /seguimiento/posicion`); se guarda en Redis y **expira sola** si deja de transmitir (90 s).
2. El ETA **proyecta la micro sobre el trazado** de su ruta y mide los metros de recorrido hasta el paradero (no en línea recta).
3. Se **descartan** las micros que ya pasaron el paradero, las que van en otro sentido y las que el GPS ubica a más de 80 m de la ruta.
4. Tiempo = distancia / velocidad reportada (o 18 km/h si está casi detenida). Si no hay micros en camino, lo dice; si la primera tarda más de 20 min, lo avisa.

> **Demostración:** sin choferes reales, `ms-seguimiento-service` mueve 32 micros virtuales por los trazados (`SIMULACION=true`, activo por defecto). En producción: `SIMULACION=false`.

## API principal (todo por el Gateway :8080)
| Método y ruta | Qué hace |
|---|---|
| `GET /ruta/cercanas?lat&lon&n=5` | Las n rutas más cercanas con distancia (m) y trazados IDA/VUELTA simplificados |
| `GET /ruta/{id}/trazado?sentido=` · `/paraderos?sentido=` | Trazado y paraderos ordenados de un sentido |
| `GET /paradero/cercanos?lat&lon&radio=300` | Paraderos cercanos |
| `GET /seguimiento/eta?rutaId&sentido&lat&lon` | Cuánto falta para que llegue cada micro a ese paradero |
| `GET /seguimiento/micros?rutaId&sentido` · `/micros/cercanas?lat&lon&radio` | Micros en vivo |
| `POST /seguimiento/posicion` | El chofer envía su posición |
| `/ruta`, `/paradero`, `/empresa`, `/chofer`, `/micro`, `/asignacion` | CRUD |
| `POST /pasajero` · `/{id}/favoritos` · `/{id}/historial` · `/{id}/viajes` · `DELETE /{id}` | Perfil del pasajero |

Reglas: placa y RUC únicos; una asignación exige chofer y micro de la misma empresa; la micro valida su `rutaId` contra `ms-rutas-service` (404 → se rechaza; servicio caído → se acepta y muestra "Servicio no disponible"). Al arrancar con la base vacía se cargan 8 líneas y 28 paraderos reales de Juliaca (la vuelta es el mismo camino al revés; se corrige con `PUT /ruta/{id}/trazado`).

## Entrega final (web + móvil, GitHub, Linux y manuales)
- **Aplicativo web y móvil:** la página Angular es una **PWA instalable** (manifiesto + service worker + íconos en `ms-frontend/public/`). Android: Chrome → *Instalar aplicación*; iPhone: Safari → *Agregar a pantalla de inicio*. Requiere abrirse por HTTPS. El service worker nunca guarda la API.
- **Linux:** toda la pila se levanta con Docker Compose o con los scripts de `herramientas/`.
- **Manuales (APA 7, LaTeX → PDF y DOCX):** `documentacion/entrega/formulacion/` con `Manual_Instalacion`, `Manual_Configuracion`, `Manual_Uso` y `Manual_Codigo_Fuente` (arquitectura, algoritmos y todo el código, generado leyendo el código real), y las **21 diapositivas** (`Diapositivas_Trafiqueishon.pptx/.pdf`). Se regeneran con `documentacion/latex/herramientas/construir_entrega.py` y `node herramientas/diapositivas.js`.
- **Prueba de carga:** `python3 herramientas/prueba_carga.py 300,600,1000 40` (ver resultados en AZURE.md). **Despliegue en AWS** paso a paso: sección «Despliegue y prueba en AWS» del manual de instalación. **Cloudflare:** CLOUDFLARE.md.
- **Guion y preguntas frecuentes** (material interno, no se publica): `python3 herramientas/construir_guion.py`.

## Probarlo en local (una ventana por microservicio)
Requisitos: JDK 17+, Maven, Docker y una terminal gráfica. Angular usa una copia temporal de Node 22 (no toca tu Node).
```bash
./herramientas/1-bases.sh                        # PostGIS :5433 · MySQL :3307 · Redis :6380 · MongoDB :27018 (Docker)
./herramientas/2-ventanas.sh --dos-instancias    # config → eureka → rutas(8081+8082) → flota → seguimiento → pasajeros → gateway → frontend
./herramientas/3-parar.sh --bases                # apagar todo
```
Espera ~2 minutos y abre: **http://localhost:4200** (mapa) · http://localhost:8761 (Eureka) · Swagger en `:8081 :8083 :8084 :8085` (`/doc/swagger-ui.html`).
Sin GitHub, el Config Server lee la carpeta hermana `../trafiqueishon-rutas-juliaca-config`. Para leer de GitHub: `CONFIG_GIT_URI`, `CONFIG_GIT_USER`, `CONFIG_GIT_TOKEN`.

En IntelliJ: abre cada carpeta y, en *Run → Edit Configurations*, agrega `CONFIG_GIT_URI=file:///ruta/trafiqueishon-rutas-juliaca-config` y el puerto de su base (`DB_PORT=5433` rutas · `DB_PORT=3307` flota · `REDIS_PORT=6380` · `MONGO_PORT=27018`).

### Qué mostrar
- **LoadBalancer:** llama varias veces a `/ruta/1` y mira cómo se alternan las ventanas 8081 y 8082.
- **Circuit Breaker:** cierra `ms-rutas-service` y consulta `/micro/1`: la ruta dice "Servicio no disponible"; al volver, se recupera.
- **ETA:** en el mapa elige una ruta; mira "Próxima micro en N min" y cómo avanzan las 🚌.
- **Privacidad:** `POST /viajes` no guarda nada hasta activar el historial; desactivarlo o borrar la cuenta elimina todo.

## Personalizar las micros
En **Micros** cada unidad se configura con vista previa en vivo del carrito del mapa (cuadrito de color con borde y el bus de lado): tipo (bus, custer, combi), pintura (completa, con franja, dos tonos), colores, cartel y número de línea. El mapa lo muestra a todos los pasajeros en menos de un minuto.

## Temas
Tres temas (botón 🎨 en el menú ⋯ del panel): **Clásico** (por defecto, como la web de TrafiTrack: mapa azul marino con avenidas naranjas y panel blanco flotante), **Oscuro** y **Claro**. Se recuerda en el navegador.

## Mapa de calles propio
El mapa no usa servidores de mosaicos de terceros: dibuja las calles de Juliaca desde `ms-frontend/public/mapas/juliaca-calles.geojson` (5 340 calles recortadas de los datos de OpenStreetMap que ya tenía TrafiTrack). Los datos son ODbL, que permite uso comercial **con atribución** (ya aparece en el mapa). Se descarga una vez (~250 KB comprimido). El zoom está limitado (12–18) y el desplazamiento a la zona de Juliaca; las calles menores solo se dibujan al acercarse, para que sea liviano en celulares.

## Pruebas automáticas
`mvn test` en cada servicio: **33 tests** (reglas de flota, geometría y simplificación, proyección sobre el trazado, ETA, privacidad del pasajero). Las consultas espaciales de PostGIS y el frontend se verificaron manualmente (no tienen test automático).

## Documentación (manuales para INDECOPI y la universidad)
En `documentacion/` están los tres manuales en **PDF** y **Word**: `Trafiqueishon_Manual_Usuario`, `Trafiqueishon_Manual_Ejecucion` y `Trafiqueishon_Codigo_Fuente`. Su fuente en LaTeX está en `documentacion/latex/` (ver `LEEME.md`; `./construir.sh` los regenera, incluido el código fuente, que se lee del proyecto).

## Docker Compose y Azure
Requiere el plugin `docker compose` (v2). Probado con Compose 5.8: las 8 imágenes se construyen, los 12 contenedores quedan estables y pasan las mismas pruebas que en local (ETA, Feign, Circuit Breaker, CORS).
```bash
cp .env.example .env && docker compose up -d --build     # toda la pila con un comando
```
Despliegue en Azure, costos y 10 000 usuarios simultáneos: ver **[AZURE.md](AZURE.md)**.

## Subir a GitHub
```bash
export GITHUB_USER=<usuario> GITHUB_TOKEN=<token personal con permiso repo>
./herramientas/subir-a-github.sh      # crea 2 repos PRIVADOS y sube trafiqueishon-rutas-juliaca y trafiqueishon-rutas-juliaca-config
```

## Acceso y seguridad (tres modos)
Pantalla `/ingresar` con tres modos:
| Modo | Cómo entra | Qué puede hacer |
|---|---|---|
| **Pasajero** | Sin cuenta. Recibe un **alias anónimo** (`pasajero-xxxxxx`) al elegir su primera línea | Ver mapa y tiempos. Opcional: «Ayudar a mejorar» guarda sin nombre qué líneas consulta (90 días); «Borrar mis datos» lo elimina |
| **Chofer** | Código de 8 caracteres que emite el administrador | Pantalla `/chofer`: elige su micro y comparte su GPS (`POST /seguimiento/posicion`) |
| **Administrador** | Usuario y clave (`ADMIN_USUARIO`, `ADMIN_CLAVE`) | Rutas, empresas, micros y códigos de chofer (`/choferes`) |

- El **Gateway** valida todo (token firmado HS256, 8 h). Sin token solo se puede **leer** (GET) rutas, paraderos, micros y seguimiento, y crear el alias del pasajero. Cualquier POST/PUT/DELETE de gestión exige administrador; la posición exige chofer o administrador. Lo que no figura exige administrador (también el descubrimiento `/ms-xxx/**`).
- 5 claves/códigos erróneos desde una IP la bloquean 5 minutos. Los códigos de chofer se pueden **revocar** y su sesión muere al instante.
- Límites por IP en el gateway: 6000 peticiones/min (`LIMITE_GENERAL`, alto a propósito: en redes móviles muchos celulares comparten una IP y cada usuario hace ~40/min) y 10 altas de alias/min (`LIMITE_PASAJERO`). El alias **no se crea al abrir la página** sino al usar una línea, para que un robot que solo carga la web no llene la base.
- **Variables** (en `.env`, nunca en Git): `ADMIN_USUARIO`, `ADMIN_CLAVE` (mín. 8; si falta se genera una temporal que sale en el log del gateway), `JWT_SECRETO` (`openssl rand -hex 32`), `CONFIAR_CLOUDFLARE`. Los códigos de chofer se guardan en el volumen `gatewaydata`.
- **Ataques de volumen (DDoS):** el límite por IP no basta contra miles de IP. En producción se pone **Cloudflare** delante: ver [CLOUDFLARE.md](CLOUDFLARE.md).

## Límites conocidos (honestos)
- El login con Google **no está integrado** (el pasajero usa alias anónimo). Administrador y chofer sí tienen acceso propio.
- Sin choferes reales, las posiciones son simuladas; el ETA con GPS real necesitará filtrar ruido.
- La capacidad para 10 000 usuarios simultáneos **no se midió**; el diseño está en AZURE.md.
- El administrador es **una sola cuenta** (usuario/clave por variable de entorno); no hay gestión de varios administradores. Los códigos de chofer no caducan hasta revocarlos. No hay pantalla de asignaciones. El id del alias está en el navegador del pasajero: quien lo conozca podría borrar ese alias. Los trazados de vuelta son el camino de ida al revés.
