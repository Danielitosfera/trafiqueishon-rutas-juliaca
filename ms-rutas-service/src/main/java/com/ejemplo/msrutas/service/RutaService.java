package com.ejemplo.msrutas.service;

import com.ejemplo.msrutas.entity.Ruta;
import java.util.List;
import java.util.Optional;

public interface RutaService {
    List<Ruta> listar();
    Optional<Ruta> buscarPorId(Integer id);
    Ruta guardar(Ruta ruta);
    Ruta actualizar(Integer id, Ruta ruta);
    void eliminar(Integer id);
}
