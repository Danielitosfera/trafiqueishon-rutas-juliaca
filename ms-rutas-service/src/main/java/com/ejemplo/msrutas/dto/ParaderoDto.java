package com.ejemplo.msrutas.dto;

import com.ejemplo.msrutas.entity.Paradero;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ParaderoDto(
        Integer id,
        @NotBlank String nombre,
        String referencia,
        String tipo,
        @NotNull @DecimalMin("-90") @DecimalMax("90") Double lat,
        @NotNull @DecimalMin("-180") @DecimalMax("180") Double lon,
        Boolean activo,
        Double distanciaM) {

    public static ParaderoDto de(Paradero p) {
        return de(p, null);
    }

    public static ParaderoDto de(Paradero p, Double distanciaM) {
        return new ParaderoDto(p.getId(), p.getNombre(), p.getReferencia(), p.getTipo(),
                p.getUbicacion().getY(), p.getUbicacion().getX(), p.isActivo(), distanciaM);
    }
}
