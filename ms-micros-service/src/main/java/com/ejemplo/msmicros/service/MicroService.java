package com.ejemplo.msmicros.service;

import com.ejemplo.msmicros.entity.Micro;
import java.util.List;
import java.util.Optional;

public interface MicroService {
    List<Micro> listar();
    Optional<Micro> buscarPorId(Integer id);
    Micro guardar(Micro micro);
    Micro actualizar(Integer id, Micro micro);
    void eliminar(Integer id);
}
