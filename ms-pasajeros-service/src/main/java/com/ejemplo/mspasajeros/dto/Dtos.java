package com.ejemplo.mspasajeros.dto;

import jakarta.validation.constraints.*;

public final class Dtos {

    private Dtos() { }

    /** Alta de pasajero. {@code subProveedor} es el "sub" ya verificado (en produccion lo pone el Gateway). */
    public record AltaRequest(
            @NotBlank @Size(min = 3, max = 30) @Pattern(regexp = "[\\p{L}0-9_.-]+", message = "solo letras, numeros, _ . -") String alias,
            @Pattern(regexp = "google|anonimo", message = "google o anonimo") String proveedor,
            @Size(max = 100) String subProveedor) { }

    public record AliasRequest(
            @NotBlank @Size(min = 3, max = 30) @Pattern(regexp = "[\\p{L}0-9_.-]+") String alias) { }

    public record FavoritoRequest(@NotNull Integer rutaId, @NotNull Integer paraderoId, @Size(max = 40) String etiqueta) { }

    public record ViajeRequest(@NotNull Integer rutaId, @NotNull Integer paraderoId) { }

    public record HistorialRequest(boolean guardar) { }
}
