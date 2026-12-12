#!/usr/bin/env bash
# Levanta las 4 bases en Docker: PostgreSQL+PostGIS (5433), MySQL (3307), Redis (6380) y MongoDB (27018).
# Usa puertos distintos a los normales para no chocar con un PostgreSQL/MySQL que ya tengas instalado.
CLAVE="${DB_PASSWORD:-123456}"

existe() { docker ps -a --format '{{.Names}}' | grep -qx "$1"; }

if existe trafiqueishon-pg; then docker start trafiqueishon-pg >/dev/null
else docker run -d --name trafiqueishon-pg -e POSTGRES_DB=ms_rutas -e POSTGRES_PASSWORD="$CLAVE" \
       -p 127.0.0.1:5433:5432 -v trafiqueishon-pg-datos:/var/lib/postgresql/data postgis/postgis:16-3.4-alpine >/dev/null
fi

if existe trafiqueishon-mysql; then docker start trafiqueishon-mysql >/dev/null
else docker run -d --name trafiqueishon-mysql -e MYSQL_DATABASE=ms_flota -e MYSQL_ROOT_PASSWORD="$CLAVE" \
       -p 127.0.0.1:3307:3306 -v trafiqueishon-mysql-datos:/var/lib/mysql mysql:8.4 >/dev/null
fi

if existe trafiqueishon-redis; then docker start trafiqueishon-redis >/dev/null
else docker run -d --name trafiqueishon-redis -p 127.0.0.1:6380:6379 -v trafiqueishon-redis-datos:/data redis:7-alpine >/dev/null
fi

if existe trafiqueishon-mongo; then docker start trafiqueishon-mongo >/dev/null
else docker run -d --name trafiqueishon-mongo -p 127.0.0.1:27018:27017 -v trafiqueishon-mongo-datos:/data/db mongo:7 >/dev/null
fi

echo -n "Esperando PostgreSQL"; until docker exec trafiqueishon-pg pg_isready -U postgres >/dev/null 2>&1; do echo -n .; sleep 2; done; echo " listo (5433)"
echo -n "Esperando MySQL";      until docker exec trafiqueishon-mysql mysqladmin ping -h 127.0.0.1 -p"$CLAVE" --silent >/dev/null 2>&1; do echo -n .; sleep 2; done; echo " listo (3307)"
echo -n "Esperando Redis";      until docker exec trafiqueishon-redis redis-cli ping 2>/dev/null | grep -q PONG; do echo -n .; sleep 2; done; echo " listo (6380)"
echo -n "Esperando MongoDB";    until docker exec trafiqueishon-mongo mongosh --quiet --eval "db.runCommand({ping:1}).ok" 2>/dev/null | grep -q 1; do echo -n .; sleep 2; done; echo " listo (27018)"
