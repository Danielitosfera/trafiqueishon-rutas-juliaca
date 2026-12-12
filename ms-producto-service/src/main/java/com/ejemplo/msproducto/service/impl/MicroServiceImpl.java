package com.ejemplo.msproducto.service.impl;

import com.ejemplo.msproducto.entity.Micro;
import com.ejemplo.msproducto.feign.RutaFeign;
import com.ejemplo.msproducto.repository.MicroRepository;
import com.ejemplo.msproducto.service.MicroService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class MicroServiceImpl implements MicroService {

    private final MicroRepository microRepository;
    private final RutaFeign rutaFeign;

    @Override
    public List<Micro> listar() {
        List<Micro> micros = microRepository.findAll();
        micros.forEach(this::completarRuta);
        return micros;
    }

    @Override
    public Optional<Micro> buscarPorId(Integer id) {
        return microRepository.findById(id).map(m -> {
            completarRuta(m);
            return m;
        });
    }

    @Override
    public Micro guardar(Micro micro) {
        micro.setId(null);
        return microRepository.save(micro);
    }

    @Override
    public Micro actualizar(Integer id, Micro micro) {
        micro.setId(id);
        return microRepository.save(micro);
    }

    @Override
    public void eliminar(Integer id) {
        microRepository.deleteById(id);
    }

    private void completarRuta(Micro micro) {
        if (micro.getRutaId() != null) {
            micro.setRuta(rutaFeign.buscarPorId(micro.getRutaId()));
        }
    }
}
