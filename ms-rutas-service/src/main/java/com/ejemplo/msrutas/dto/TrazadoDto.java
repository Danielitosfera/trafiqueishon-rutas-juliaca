package com.ejemplo.msrutas.dto;

import com.ejemplo.msrutas.entity.Sentido;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Trazado como pares [lat, lon] (el orden que usa Leaflet). */
public record TrazadoDto(@NotNull Sentido sentido, @NotNull @Size(min = 2) List<double[]> puntos) {
}
