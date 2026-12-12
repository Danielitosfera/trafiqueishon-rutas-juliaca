#!/usr/bin/env bash
# Crea (si no existen) los 2 repositorios PRIVADOS en tu cuenta de GitHub y sube el proyecto.
#
#   export GITHUB_USER=Danielitosfera
#   export GITHUB_TOKEN=<token personal con permiso "repo">     # https://github.com/settings/tokens
#   ./herramientas/subir-a-github.sh
#
# El token se usa solo en esta ejecucion: no se guarda en .git/config ni en ningun archivo.
set -e
: "${GITHUB_USER:?Define GITHUB_USER}"; : "${GITHUB_TOKEN:?Define GITHUB_TOKEN}"
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
REPOS=("trafiqueishon-rutas-juliaca:$RAIZ:Trafiqueishon - Rutas de Juliaca: microservicios (Spring Boot 4, Eureka, Gateway, Angular)"
       "trafiqueishon-rutas-juliaca-config:$RAIZ/../trafiqueishon-rutas-juliaca-config:Configuracion centralizada (Spring Cloud Config)")

for entrada in "${REPOS[@]}"; do
  IFS=: read -r nombre carpeta descripcion <<<"$entrada"
  echo "== $nombre"
  codigo=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $GITHUB_TOKEN" "https://api.github.com/repos/$GITHUB_USER/$nombre")
  if [ "$codigo" = "404" ]; then
    curl -sf -X POST -H "Authorization: Bearer $GITHUB_TOKEN" -H "Accept: application/vnd.github+json" \
      https://api.github.com/user/repos -d "{\"name\":\"$nombre\",\"private\":true,\"description\":\"$descripcion\"}" >/dev/null \
      && echo "   repositorio privado creado"
  elif [ "$codigo" != "200" ]; then
    echo "   no se pudo consultar el repositorio (HTTP $codigo): revisa GITHUB_USER y el token"; exit 1
  else
    echo "   el repositorio ya existe"
  fi
  cd "$carpeta"
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$GITHUB_USER/$nombre.git"
  git branch -M main
  git push "https://$GITHUB_USER:$GITHUB_TOKEN@github.com/$GITHUB_USER/$nombre.git" main
  echo "   subido: https://github.com/$GITHUB_USER/$nombre"
done
