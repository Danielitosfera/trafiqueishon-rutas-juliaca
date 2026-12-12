#!/usr/bin/env bash
# Abre UNA VENTANA DE TERMINAL POR MICROSERVICIO, en el orden de las guias:
#   config -> eureka -> rutas -> flota -> seguimiento -> pasajeros -> gateway -> frontend
# Uso:  ./herramientas/2-ventanas.sh [--dos-instancias] [--sin-frontend]
#   --dos-instancias : levanta ms-rutas-service tambien en el 8082 (para ver el LoadBalancer)
# Requisito: haber ejecutado antes ./herramientas/1-bases.sh
set -e
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
# Sin GitHub: el Config Server lee la carpeta hermana trafiqueishon-rutas-juliaca-config.
# Con GitHub: export CONFIG_GIT_URI=https://github.com/<usuario>/trafiqueishon-rutas-juliaca-config.git CONFIG_GIT_USER=... CONFIG_GIT_TOKEN=...
if [ -z "$CONFIG_GIT_URI" ]; then
  CONFIG_GIT_URI="file://$(cd "$RAIZ/../trafiqueishon-rutas-juliaca-config" && pwd)"
fi
DOS=0; FRONT=1
for a in "$@"; do case $a in --dos-instancias) DOS=1;; --sin-frontend) FRONT=0;; esac; done

TERM_CMD=""
for t in gnome-terminal xfce4-terminal x-terminal-emulator xterm; do command -v $t >/dev/null && { TERM_CMD=$t; break; }; done
[ -z "$TERM_CMD" ] && { echo "No encontre un terminal grafico"; exit 1; }

abrir() { # titulo carpeta variables comando
  local cmd="cd '$RAIZ/$2'; export CONFIG_GIT_URI='$CONFIG_GIT_URI' CONFIG_GIT_USER='$CONFIG_GIT_USER' CONFIG_GIT_TOKEN='$CONFIG_GIT_TOKEN' $3; $4; echo; read -rp '[Terminado] Enter para cerrar '"
  case $TERM_CMD in
    gnome-terminal) gnome-terminal --title="$1" -- bash -lc "$cmd" ;;
    xfce4-terminal) xfce4-terminal --title="$1" -x bash -lc "$cmd" ;;
    *)              $TERM_CMD -T "$1" -e bash -lc "$cmd" ;;
  esac
  sleep 4   # el terminal pierde ventanas si se abren muy seguidas
}
esperar() { # url nombre
  echo -n "Esperando $2"; until curl -s -o /dev/null --max-time 2 ${3:+-u $3} "$1"; do echo -n .; sleep 3; done; echo " ok"
}

echo "== Config Server (7070)";   abrir "1 ms-config-server :7070" ms-config-server "" "mvn spring-boot:run"
esperar http://localhost:7070/ms-rutas-service/development "Config Server" root:123456
echo "== Eureka (8761)";          abrir "2 ms-eureka-server :8761" ms-eureka-server "" "mvn spring-boot:run"
esperar http://localhost:8761 "Eureka"
echo "== ms-rutas-service (8081)"; abrir "3 ms-rutas-service :8081" ms-rutas-service "DB_PORT=5433" "mvn spring-boot:run"
if [ $DOS = 1 ]; then
  echo "== ms-rutas-service (8082)"; abrir "3b ms-rutas-service :8082" ms-rutas-service "DB_PORT=5433 PORT=8082" "mvn spring-boot:run"
fi
echo "== ms-flota-service (8083)"; abrir "4 ms-flota-service :8083" ms-flota-service "DB_PORT=3307" "mvn spring-boot:run"
echo "== ms-seguimiento-service (8084)"; abrir "5 ms-seguimiento-service :8084" ms-seguimiento-service "REDIS_PORT=6380" "mvn spring-boot:run"
echo "== ms-pasajeros-service (8085)";   abrir "6 ms-pasajeros-service :8085" ms-pasajeros-service "MONGO_PORT=27018" "mvn spring-boot:run"
echo "== Gateway (8080)";          abrir "7 ms-gateway-server :8080" ms-gateway-server "" "mvn spring-boot:run"
if [ $FRONT = 1 ]; then
  echo "== Frontend (4200)"
  # Angular 22 pide Node >= 22.12: se usa una copia temporal de Node 22 sin tocar tu Node.
  abrir "8 ms-frontend :4200" ms-frontend "" "npm install && npx -y -p node@22 -p @angular/cli@22 ng serve"
fi
echo
echo "Listo. Espera ~1 minuto a que Eureka muestre todo y abre:"
echo "  Eureka   http://localhost:8761"
echo "  Gateway  http://localhost:8080/ruta"
echo "  Swagger  :8081 rutas · :8083 flota · :8084 seguimiento · :8085 pasajeros  (/doc/swagger-ui.html)"
echo "  Frontend http://localhost:4200   (el mapa del pasajero es la pagina de inicio)"
