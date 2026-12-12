package com.ejemplo.msrutas.service;

import com.ejemplo.msrutas.dto.ParaderoDto;
import java.util.List;

public interface ParaderoService {
    List<ParaderoDto> listar();
    ParaderoDto buscar(Integer id);
    ParaderoDto guardar(ParaderoDto dto);
    ParaderoDto actualizar(Integer id, ParaderoDto dto);
    void eliminar(Integer id);
    List<ParaderoDto> cercanos(double lat, double lon, double radioM, int max);
}
