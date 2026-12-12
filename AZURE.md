# Despliegue en Azure (Azure for Students)

## Opción recomendada: una VM con Docker Compose (la más simple y barata)
Todo corre junto, igual que en local; consume poco crédito y es fácil de explicar en la defensa.

1. **Crear la VM**: Ubuntu 24.04, tamaño `Standard_B2s` (2 vCPU / 4 GB; 8 contenedores Java necesitan ≥ 4 GB). Abrir los puertos **22**, **80** (frontend) y **8080** (Gateway) en el grupo de seguridad de red. Los demás puertos NO se exponen.
2. Instalar Docker y el plugin Compose:
   `curl -fsSL https://get.docker.com | sh && sudo usermod -aG docker $USER`
3. Clonar el repo y crear `.env` con claves reales (nunca `123456`):
   ```
   DB_PASSWORD=...  CONFIG_PASSWORD=...
   CONFIG_GIT_URI=https://github.com/Danielitosfera/trafiqueishon-rutas-config.git
   CONFIG_GIT_USER=Danielitosfera  CONFIG_GIT_TOKEN=<token de solo lectura>
   FRONTEND_URL=http://<IP-publica-de-la-VM>
   ```
4. El frontend se compila con la URL pública del Gateway:
   `docker compose build --build-arg API_URL=http://<IP-publica>:8080 ms-frontend` (o usa un dominio con HTTPS).
5. `docker compose up -d --build` → abrir `http://<IP-publica>`.

## Opción "cloud-native": Azure Container Apps (más puntos de arquitectura)
| Pieza local | En Azure |
|---|---|
| PostgreSQL | Azure Database for PostgreSQL – Flexible Server (tier Burstable) |
| MySQL | Azure Database for MySQL – Flexible Server (Burstable) |
| 5 servicios Java + frontend | 1 Container App cada uno (imágenes en Azure Container Registry) |
| `ms-config-server`, `ms-eureka-server` | Container Apps con ingress **interno** |
| Gateway y frontend | Ingress **externo** (HTTPS automático) |
| Claves | Secrets de Container Apps o Azure Key Vault |

Pasos: crear Resource Group → Container Registry (`az acr build`) → Container Apps Environment → las 2 bases → una Container App por servicio con las variables `CONFIG_HOST`, `EUREKA_HOST`, `DB_HOST`, `DB_PASSWORD`, `EUREKA_INSTANCE_HOST` (= nombre interno de la app).
Los servicios se descubren por Eureka, igual que en local; ms-rutas-service con 2 réplicas (`min-replicas: 2`) demuestra el LoadBalancer.

## Costos (orientativo, el crédito del paquete de estudiante es de USD 100)
- VM B2s: ~USD 30–35/mes si queda encendida (apágala/desasígnala cuando no la uses).
- Bases Flexible Server Burstable: ~USD 12–15/mes cada una (se pueden detener hasta 7 días).
- Container Apps: tiene capa gratuita, pero 6 apps + 2 bases salen más caras que la VM.
**Recomendación:** VM con Compose para entregar; Container Apps solo si la rúbrica pide servicios gestionados.

## Seguridad mínima antes de publicar
- Claves por variable de entorno/secretos; el repo de configuración queda **privado**.
- No exponer 7070, 8761, 5432 ni 3306 a Internet.
- HTTPS (dominio + Caddy o Container Apps) si hay GPS o datos reales.
