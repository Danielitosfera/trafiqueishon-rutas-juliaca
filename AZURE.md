# Despliegue en Azure (Azure for Students) y diseño para 10 000 usuarios

## 1. Qué se despliega
7 contenedores Java (config, eureka, gateway, rutas, flota, seguimiento, pasajeros), Angular (nginx) y 4 bases (PostGIS, MySQL, Redis, MongoDB).
`docker-compose.yml` ya define todo. **Una B2s (4 GB) no alcanza**: 7 JVM + 4 bases piden ≥ 8 GB.

## 2. Opción recomendada: una VM con Docker Compose
1. VM Ubuntu 24.04, **D4s_v5 (4 vCPU / 16 GB)** o B4ms. IP pública **estática**. Abrir 22, 80 y 8080; el resto cerrado.
2. `curl -fsSL https://get.docker.com | sh && sudo usermod -aG docker $USER`
3. Clonar el repo, `cp .env.example .env` y poner **claves reales** (`DB_PASSWORD`, `CONFIG_PASSWORD`), el token de solo lectura del repo de configuración y `SIMULACION=false` en producción.
4. Compilar el frontend con la URL pública del gateway: `docker compose build --build-arg API_URL=http://<IP>:8080 ms-frontend`.
5. `docker compose up -d --build` → `http://<IP>`.

### Encendido de 5 pm a 10 pm (ahorro)
Una VM **desasignada no cobra cómputo** (solo el disco). Apagado: *Auto-shutdown* de la VM a las 22:00. Encendido: Azure Automation o un Logic App a las 16:45 (la pila tarda 2–3 min y `restart: unless-stopped` la levanta sola). Con la IP estática no hay que recompilar el frontend.
Orden de magnitud: 150 h/mes de una D4s_v5 ≈ USD 25–30 (siempre encendida, ≈ USD 140). Verifica precios vigentes en el portal.

## 3. Diseño para 10 000 usuarios simultáneos (no medido)
El CRUD es liviano; lo que pesa es el **tiempo real**. Cambios necesarios antes de esa carga:
- **Ancho de banda:** hoy el mapa consulta cada 3 s por pasajero. Con 10 000 son ~3 300 consultas/s. Pasar a WebSocket con suscripción por ruta/zona, mensajes solo con lo que cambió y cada 3–5 s. Estimación: ~1 KB/s por pasajero (~10 MB/s en total); el tráfico saliente de Azure se cobra.
- **Escalar el seguimiento:** varias instancias de `ms-seguimiento-service` (el estado ya vive en Redis, no en memoria) detrás del gateway.
- **Caché:** rutas y trazados casi no cambian; caché en el navegador y en `ms-rutas-service`. El ETA ya cachea los trazados 10 min.
- **Frontend estático** en Azure Static Web Apps (gratis, con CDN) en vez de la VM.
- **Medir antes de afirmar:** repetir la prueba de carga (generador en otra máquina) con 2 000 y luego 10 000 conexiones. En local, con el generador compartiendo CPU, la pila resolvió ~250 consultas/s de extremo a extremo (3 saltos y 2 bases).

## 4. Alternativa gestionada (Container Apps)
| Pieza local | En Azure |
|---|---|
| PostGIS / MySQL | Azure Database for PostgreSQL (extensión PostGIS) / MySQL Flexible Server |
| Redis | Azure Cache for Redis |
| MongoDB | Azure Cosmos DB for MongoDB |
| Servicios y frontend | Container Apps (config/eureka con ingress interno; gateway y frontend externos) |
Más profesional, pero gasta bastante más del crédito de USD 100 y toma más tiempo. Úsala solo si la rúbrica pide servicios gestionados.

## 5. Seguridad mínima antes de publicar
- Claves por variable de entorno o secretos; repo de configuración **privado**; nunca `123456` en producción.
- No exponer 7070, 8761 ni los puertos de las bases.
- HTTPS (dominio + Caddy) antes de usar GPS real o login.
- `SIMULACION=false`. Integrar y validar el token de Google en el Gateway.
