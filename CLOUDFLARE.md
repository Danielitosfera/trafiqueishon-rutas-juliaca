# Cloudflare delante de Trafiqueishon (protección contra ataques DDoS)

**Qué hace y qué no.** Cloudflare absorbe el tráfico malicioso *antes* de que llegue al servidor. El límite por IP del gateway (`LIMITE_GENERAL`, `LIMITE_PASAJERO`) frena abusos pequeños, pero **no sirve contra un ataque de miles de IP**: para eso se necesita Cloudflare. No lo probamos con un ataque real; la configuración de abajo es la recomendada, y el plan gratuito incluye mitigación DDoS básica.

## Requisitos
- Un **dominio propio** (Cloudflare no protege una IP suelta ni `localhost`).
- Cuenta gratuita en cloudflare.com y el dominio apuntando a sus servidores de nombres.

## Pasos
1. **Agregar el sitio** en Cloudflare y cambiar los *nameservers* del dominio a los que indique.
2. **DNS** (modo *proxied*, nube naranja):
   - `rutas.tudominio.pe` → IP del servidor donde corre el frontend (puerto 80/443).
   - `api.tudominio.pe` → IP del servidor donde corre el gateway.
3. **SSL/TLS → modo «Full (strict)»** (instala un certificado en el servidor, por ejemplo Cloudflare Origin Certificate). Activar **Always Use HTTPS**. HTTPS es obligatorio para instalar la app en el celular y usar el GPS.
4. **Cerrar el servidor al mundo:** en el firewall del servidor (Azure NSG o `ufw`) permitir los puertos 80/443 **solo desde las IP de Cloudflare** (https://www.cloudflare.com/ips/) y bloquear el resto. Los puertos de bases de datos y microservicios no deben estar abiertos a Internet: en el Compose solo se publican 8080 y 4200.
5. En el `.env` del servidor poner **`CONFIAR_CLOUDFLARE=true`**. Así el gateway toma la IP real del visitante de la cabecera `CF-Connecting-IP`; sin esto todos los visitantes parecerían una sola IP (la de Cloudflare). ⚠️ Activarlo **solo si el puerto del gateway está cerrado a todo lo que no sea Cloudflare** (paso 4); si no, cualquiera podría falsificar esa cabecera y saltarse los límites.
6. En `.env` poner `FRONTEND_URL=https://rutas.tudominio.pe` (CORS) y en `ms-frontend/src/environments/environment.ts` el `apiUrl` público `https://api.tudominio.pe` antes de construir el frontend.

## Reglas recomendadas (panel Cloudflare → Seguridad → WAF)
| Regla | Acción |
|---|---|
| Ruta `/auth/login` | **Rate limiting**: 10 peticiones por minuto por IP → Bloquear 10 min |
| Método `POST` y ruta `/pasajero` | **Rate limiting**: 10 por minuto por IP → Bloquear |
| Todo `api.tudominio.pe` | Rate limiting amplio (p. ej. 300/min por IP) |
| País fuera de Perú (opcional) | *Managed Challenge* (no bloqueo total, por turistas y roaming) |
| Sitio completo | Activar **Bot Fight Mode** y, si hay ataque, **«Under Attack Mode»** |

Las pantallas de administrador se pueden proteger además con **Cloudflare Access** (gratis hasta 50 usuarios), que exige un correo autorizado antes de llegar a la página.

## Ataque en curso
1. Panel → *Seguridad → Eventos* para ver de dónde viene.
2. Activar *Under Attack Mode*.
3. Si es contra la API, subir el rigor de la regla de rate limiting.

## Lo que NO resuelve
- Un servidor demasiado pequeño para el tráfico legítimo (ver AZURE.md).
- Una `ADMIN_CLAVE` débil: use una larga y única.
