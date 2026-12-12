package com.ejemplo.msflota.dto;

import com.ejemplo.msflota.entity.EstadoMicro;
import com.ejemplo.msflota.entity.Turno;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

/** Cuerpos de entrada: llevan ids de las relaciones, nunca entidades anidadas. */
public final class Requests {

    private Requests() { }

    public record EmpresaRequest(
            @NotBlank @Size(max = 120) String nombre,
            @NotBlank @Pattern(regexp = "\\d{11}", message = "el RUC tiene 11 digitos") String ruc,
            @Size(max = 20) String telefono,
            Boolean activa) { }

    public record ChoferRequest(
            @NotNull Integer empresaId,
            @NotBlank @Size(max = 20) String codigo,
            @NotBlank @Size(max = 120) String nombre,
            @NotBlank @Size(max = 20) String licencia,
            Boolean activo) { }

    public record MicroRequest(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9-]{6,10}", message = "placa de 6 a 10 caracteres") String placa,
            @NotNull Integer empresaId,
            @NotNull @Min(1) @Max(120) Integer capacidad,
            EstadoMicro estado,
            Integer rutaId) { }

    public record AsignacionRequest(
            @NotNull Integer microId,
            @NotNull Integer choferId,
            @NotNull LocalDate fecha,
            @NotNull Turno turno) { }
}
