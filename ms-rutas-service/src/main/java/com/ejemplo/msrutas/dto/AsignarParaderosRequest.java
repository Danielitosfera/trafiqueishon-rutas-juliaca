package com.ejemplo.msrutas.dto;

import com.ejemplo.msrutas.entity.Sentido;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

/** Reemplaza los paraderos de un sentido; el orden es el de la lista. */
public record AsignarParaderosRequest(@NotNull Sentido sentido, @NotEmpty List<Integer> paraderoIds) {
}
