#!/usr/bin/env bash
# Apaga los microservicios, Angular y (con --bases) los contenedores de las bases de datos.
pkill -f 'com.ejemplo.ms[a-z]*\.Ms' 2>/dev/null
pkill -f 'ng serve' 2>/dev/null
[ "$1" = "--bases" ] && docker stop trafiqueishon-pg trafiqueishon-mysql trafiqueishon-redis trafiqueishon-mongo 2>/dev/null
echo "Servicios detenidos."
