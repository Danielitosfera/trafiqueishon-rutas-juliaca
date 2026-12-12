package com.ejemplo.mscatalogo.service.impl;

import com.ejemplo.mscatalogo.entity.Ruta;
import com.ejemplo.mscatalogo.repository.RutaRepository;
import com.ejemplo.mscatalogo.service.RutaService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class RutaServiceImpl implements RutaService {

    private final RutaRepository rutaRepository;

    @Override
    public List<Ruta> listar() {
        return rutaRepository.findAll();
    }

    @Override
    public Optional<Ruta> buscarPorId(Integer id) {
        return rutaRepository.findById(id);
    }

    @Override
    public Ruta guardar(Ruta ruta) {
        ruta.setId(null);
        return rutaRepository.save(ruta);
    }

    @Override
    public Ruta actualizar(Integer id, Ruta ruta) {
        ruta.setId(id);
        return rutaRepository.save(ruta);
    }

    @Override
    public void eliminar(Integer id) {
        rutaRepository.deleteById(id);
    }
}
