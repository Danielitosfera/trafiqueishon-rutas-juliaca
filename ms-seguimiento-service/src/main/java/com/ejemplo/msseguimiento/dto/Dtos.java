package com.ejemplo.msseguimiento.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public final class Dtos {

    private Dtos() { }

    public enum Sentido { IDA, VUELTA }

    /** Lo que envia el chofer (o el simulador) cada pocos segundos. */
    public record PosicionRequest(
            @NotBlank @Size(max = 10) String placa,
            @NotNull Integer rutaId,
            @NotNull Sentido sentido,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double lat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double lon,
            @DecimalMin("0") @DecimalMax("120") Double velocidadKmh) { }

    public record MicroEnVivo(String placa, int rutaId, Sentido sentido, double lat, double lon,
                              double velocidadKmh, long senalHaceSeg, Double distanciaM) { }

    public record Llegada(String placa, double distanciaM, long llegaEnSeg, double velocidadKmh, long senalHaceSeg) { }

    public record EtaResponse(int rutaId, Sentido sentido, String mensaje, List<Llegada> llegadas) { }

    /** Lo que devuelve ms-rutas-service. */
    public record RutaDto(Integer id, String codigo, String nombre, String color) { }

    public record TrazadoDto(Sentido sentido, List<double[]> puntos) { }
}
