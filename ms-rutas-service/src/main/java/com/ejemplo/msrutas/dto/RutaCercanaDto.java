package com.ejemplo.msrutas.dto;

import java.util.List;

/** Una ruta cercana al punto consultado, con su distancia y sus trazados (ida y vuelta) listos para dibujar. */
public record RutaCercanaDto(RutaDto ruta, double distanciaM, List<TrazadoDto> trazados) {
}
