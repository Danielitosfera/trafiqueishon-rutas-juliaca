package com.ejemplo.msflota.dto;

import com.ejemplo.msflota.entity.EstadoMicro;
import com.ejemplo.msflota.entity.Pintura;
import com.ejemplo.msflota.entity.TipoVehiculo;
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
            Integer rutaId,
            TipoVehiculo tipo,
            Pintura pintura,
            @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "color con formato #rrggbb") String colorCarroceria,
            @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "color con formato #rrggbb") String colorFranja,
            @Size(max = 24) String cartel,
            @Size(max = 6) String numeroLinea) {

        /** Sin apariencia: la micro se dibuja como bus del color de su ruta. */
        public MicroRequest(String placa, Integer empresaId, Integer capacidad, EstadoMicro estado, Integer rutaId) {
            this(placa, empresaId, capacidad, estado, rutaId, null, null, null, null, null, null);
        }
    }

    public record AsignacionRequest(
            @NotNull Integer microId,
            @NotNull Integer choferId,
            @NotNull LocalDate fecha,
            @NotNull Turno turno) { }
}
