# Trafiqueishon – Rutas de Juliaca

Seguimiento de micros de Juliaca con arquitectura de **microservicios**, cada uno con su propia base de datos.
Objetivo del producto: que el pasajero sepa **si su micro va a pasar** y cuánto falta, en vez de esperar una que viene a media hora.

```
Angular :4200 ──► ms-gateway-server :8080 ──► ms-rutas-service :8081/:8082 ──► PostgreSQL + PostGIS (ms_rutas)
                       │  (lb://, CORS)  └──► ms-flota-service :8083 ──► MySQL (ms_flota)
                       │                          └── OpenFeign + Circuit Breaker ──► ms-rutas-service
         ms-eureka-server :8761 (registro)      ms-config-server :7070 (config desde GitHub)
```

| Servicio | Puerto | Base de datos | Función |
|---|---|---|---|
| `ms-config-server` | 7070 | repo Git `trafiqueishon-rutas-config` | Configuración centralizada |
| `ms-eureka-server` | 8761 | – | Registro y descubrimiento |
| `ms-gateway-server` | 8080 | – | Único punto de entrada, CORS, enrutamiento `lb://` |
| `ms-rutas-service` | 8081 (+8082) | PostgreSQL + PostGIS | Rutas, paraderos (por coordenadas), trazados de **ida y vuelta**, rutas y paraderos cercanos |
| `ms-flota-service` | 8083 | MySQL | Empresas, choferes, micros y asignaciones (normalizado); valida y consulta la ruta con Feign |
| `ms-frontend` | 4200 | – | Angular 22: CRUD con interceptors |

## Modelo de datos
```
ms-rutas-service (PostGIS)                 ms-flota-service (MySQL)
  ruta ──< ruta_paradero >── paradero         empresa ──< chofer
   │         (orden, sentido)  (punto 4326)    empresa ──< micro >── ruta_id  (id lógico, sin FK entre bases)
   └──< trazado (LineString, IDA/VUELTA)       micro >──< chofer  vía asignacion(fecha, turno)
```

## API principal (todo por el Gateway :8080)
| Método y ruta | Qué hace |
|---|---|
| `GET /ruta/cercanas?lat&lon&n=5&tolerancia=0.00005` | Las n rutas más cercanas con su distancia (m) y trazados IDA/VUELTA simplificados |
| `GET /ruta/{id}/trazado?sentido=IDA\|VUELTA` · `PUT` | Trazado de un sentido como pares `[lat, lon]` |
| `GET /ruta/{id}/paraderos?sentido=` · `PUT` | Paraderos ordenados de un sentido |
| `GET /paradero/cercanos?lat&lon&radio=300` | Paraderos a menos de `radio` metros, del más cercano al más lejano |
| `/ruta`, `/paradero` | CRUD |
| `/empresa`, `/chofer`, `/micro`, `/asignacion` | CRUD de la flota (`GET /micro?rutaId=` filtra por ruta) |

Reglas: la placa y el RUC son únicos; una asignación exige chofer y micro de la misma empresa; la micro valida su `rutaId` contra `ms-rutas-service` (404 → se rechaza; servicio caído → se acepta y se muestra "Servicio no disponible").
Al arrancar con la base vacía, `ms-rutas-service` carga 8 líneas y 28 paraderos reales de Juliaca (la vuelta es el mismo camino en sentido contrario; se corrige con `PUT /ruta/{id}/trazado`).

Versiones: Java 17 · Spring Boot 4.1.2 · Spring Cloud 2025.1.4 · springdoc 3.2.0 · Angular 22 (Node ≥ 22.12).

## Ejecutar en local (sin Docker para los servicios)
1. Bases de datos: PostgreSQL **con PostGIS** (`ms_rutas`) y MySQL (`ms_flota`) (usuario/clave de desarrollo `postgres`/`root` + `123456`).
   Con Docker: `docker run -d -e POSTGRES_DB=ms_rutas -e POSTGRES_PASSWORD=123456 -p 5432:5432 postgis/postgis:16-3.4-alpine` y
   `docker run -d -e MYSQL_DATABASE=ms_flota -e MYSQL_ROOT_PASSWORD=123456 -p 3306:3306 mysql:8.4`.
2. Orden: config → eureka → rutas → flota → gateway (`mvn spring-boot:run` en cada carpeta).
   El Config Server lee `https://github.com/Danielitosfera/trafiqueishon-rutas-config` (privado: `CONFIG_GIT_USER` y `CONFIG_GIT_TOKEN`).
   Para probar sin GitHub: `CONFIG_GIT_URI=file:///ruta/a/trafiqueishon-rutas-config`.
3. Segunda instancia de ms-rutas-service (LoadBalancer): `PORT=8082 mvn spring-boot:run`.
4. Frontend: `cd ms-frontend && npm install && ng serve` → http://localhost:4200

## Ejecutar todo con Docker Compose
```bash
cp .env.example .env      # edita las claves
docker compose up -d --build
```
Variante sin GitHub: `docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build`.

## Pruebas rápidas
```bash
G=localhost:8080; J='Content-Type: application/json'
curl "$G/ruta/cercanas?lat=-15.4897&lon=-70.1195&n=5"          # 5 rutas cercanas al Terminal Terrestre
curl "$G/paradero/cercanos?lat=-15.4897&lon=-70.1195&radio=400"
curl -XPOST $G/empresa -H "$J" -d '{"nombre":"Empresa Los Andes","ruc":"20123456789"}'
curl -XPOST $G/micro   -H "$J" -d '{"placa":"V2A-123","empresaId":1,"capacidad":30,"rutaId":3}'
curl $G/micro/1      # trae la ruta vía Feign; con ms-rutas-service caído: "Servicio no disponible"
```
Tests: `mvn test` en cada servicio. Swagger: http://localhost:8081/doc/swagger-ui.html · http://localhost:8083/doc/swagger-ui.html

Despliegue en Azure: ver [AZURE.md](AZURE.md).
