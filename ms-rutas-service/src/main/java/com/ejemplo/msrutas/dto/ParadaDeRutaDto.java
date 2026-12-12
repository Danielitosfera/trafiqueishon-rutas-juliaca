package com.ejemplo.msrutas.dto;

import com.ejemplo.msrutas.entity.Sentido;

/** Un paradero dentro del recorrido de una ruta. */
public record ParadaDeRutaDto(int orden, Sentido sentido, ParaderoDto paradero) {
}
