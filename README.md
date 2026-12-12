# Trafiqueishon – Rutas de Juliaca

Gestión de **rutas** y **micros** de transporte urbano de Juliaca con arquitectura de **microservicios** (cada servicio con su propia base de datos).

```
Angular :4200 ──► ms-gateway-server :8080 ──► ms-catalogo-service :8081/:8082 ──► PostgreSQL  (ms_catalogo)
                       │  (lb://, CORS)  └──► ms-producto-service :8083 ──► MySQL (ms_producto)
                       │                          └── OpenFeign + Circuit Breaker ──► catálogo
         ms-eureka-server :8761 (registro)      ms-config-server :7070 (config desde GitHub)
```

| Servicio | Puerto | Base de datos | Función |
|---|---|---|---|
| `ms-config-server` | 7070 | repo Git `trafiqueishon-rutas-config` | Configuración centralizada |
| `ms-eureka-server` | 8761 | – | Registro y descubrimiento |
| `ms-gateway-server` | 8080 | – | Único punto de entrada, CORS, enrutamiento `lb://` |
| `ms-catalogo-service` | 8081 (+8082) | PostgreSQL | CRUD de **Ruta** (`/categoria`) |
| `ms-producto-service` | 8083 | MySQL | CRUD de **Micro** (`/producto`); consulta la ruta con Feign |
| `ms-frontend` | 4200 | – | Angular 22: CRUD con interceptors |

> Las URLs `/categoria` y `/producto` conservan el nombre de las guías de práctica; en el dominio son Ruta y Micro.

Versiones: Java 17 · Spring Boot 4.1.2 · Spring Cloud 2025.1.4 · springdoc 3.2.0 · Angular 22 (Node ≥ 22.12).

## Ejecutar en local (sin Docker para los servicios)
1. Bases de datos: PostgreSQL con `ms_catalogo` y MySQL con `ms_producto` (usuario/clave de desarrollo `postgres`/`root` + `123456`).
   Con Docker: `docker run -d -e POSTGRES_DB=ms_catalogo -e POSTGRES_PASSWORD=123456 -p 5432:5432 postgres:16-alpine` y
   `docker run -d -e MYSQL_DATABASE=ms_producto -e MYSQL_ROOT_PASSWORD=123456 -p 3306:3306 mysql:8.4`.
2. Orden: config → eureka → catálogo → producto → gateway (`mvn spring-boot:run` en cada carpeta).
   El Config Server lee `https://github.com/Danielitosfera/trafiqueishon-rutas-config` (privado: `CONFIG_GIT_USER` y `CONFIG_GIT_TOKEN`).
   Para probar sin GitHub: `CONFIG_GIT_URI=file:///ruta/a/trafiqueishon-rutas-config`.
3. Segunda instancia del catálogo (LoadBalancer): `PORT=8082 mvn spring-boot:run`.
4. Frontend: `cd ms-frontend && npm install && ng serve` → http://localhost:4200

## Ejecutar todo con Docker Compose
```bash
cp .env.example .env      # edita las claves
docker compose up -d --build
```
Variante sin GitHub: `docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build`.

## Pruebas rápidas
```bash
curl -XPOST localhost:8080/categoria -H 'Content-Type: application/json' -d '{"nombre":"Línea 4"}'
curl -XPOST localhost:8080/producto  -H 'Content-Type: application/json' -d '{"placa":"V2A-123","empresa":"Los Andes","capacidad":30,"rutaId":1}'
curl localhost:8080/producto/1      # trae la ruta vía Feign; con el catálogo caído: "Servicio no disponible"
```
Swagger: http://localhost:8081/doc/swagger-ui.html · http://localhost:8083/doc/swagger-ui.html

Despliegue en Azure: ver [AZURE.md](AZURE.md).
