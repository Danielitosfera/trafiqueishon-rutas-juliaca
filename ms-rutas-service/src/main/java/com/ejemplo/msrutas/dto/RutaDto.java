package com.ejemplo.msrutas.dto;

import com.ejemplo.msrutas.entity.Ruta;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RutaDto(
        Integer id,
        @NotBlank @Size(max = 20) String codigo,
        @NotBlank @Size(max = 150) String nombre,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "color hexadecimal, p. ej. #e6194b") String color,
        Boolean activa) {

    public static RutaDto de(Ruta r) {
        return new RutaDto(r.getId(), r.getCodigo(), r.getNombre(), r.getColor(), r.isActiva());
    }
}
