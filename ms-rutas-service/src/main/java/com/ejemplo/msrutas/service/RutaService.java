package com.ejemplo.msrutas.service;

import com.ejemplo.msrutas.dto.*;
import com.ejemplo.msrutas.entity.Sentido;
import java.util.List;

public interface RutaService {
    List<RutaDto> listar();
    RutaDto buscar(Integer id);
    RutaDto guardar(RutaDto dto);
    RutaDto actualizar(Integer id, RutaDto dto);
    void eliminar(Integer id);

    List<ParadaDeRutaDto> paraderos(Integer rutaId, Sentido sentido);
    void asignarParaderos(Integer rutaId, AsignarParaderosRequest req);

    TrazadoDto trazado(Integer rutaId, Sentido sentido, double tolerancia);
    void guardarTrazado(Integer rutaId, TrazadoDto dto);

    /** Las {@code n} rutas mas cercanas al punto, con sus trazados simplificados. */
    List<RutaCercanaDto> cercanas(double lat, double lon, int n, double tolerancia);
}
