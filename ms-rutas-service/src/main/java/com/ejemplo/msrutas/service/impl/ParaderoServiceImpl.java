package com.ejemplo.msrutas.service.impl;

import com.ejemplo.msrutas.dto.ParaderoDto;
import com.ejemplo.msrutas.entity.Paradero;
import com.ejemplo.msrutas.geo.Geometrias;
import com.ejemplo.msrutas.repository.ParaderoRepository;
import com.ejemplo.msrutas.service.ParaderoService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ParaderoServiceImpl implements ParaderoService {

    private final ParaderoRepository paraderos;

    @Override
    public List<ParaderoDto> listar() {
        return paraderos.findAll().stream().map(ParaderoDto::de).toList();
    }

    @Override
    public ParaderoDto buscar(Integer id) {
        return ParaderoDto.de(paradero(id));
    }

    @Override
    @Transactional
    public ParaderoDto guardar(ParaderoDto dto) {
        return ParaderoDto.de(paraderos.save(aplicar(new Paradero(), dto)));
    }

    @Override
    @Transactional
    public ParaderoDto actualizar(Integer id, ParaderoDto dto) {
        return ParaderoDto.de(paraderos.save(aplicar(paradero(id), dto)));
    }

    @Override
    @Transactional
    public void eliminar(Integer id) {
        paradero(id);
        paraderos.deleteById(id);
    }

    @Override
    public List<ParaderoDto> cercanos(double lat, double lon, double radioM, int max) {
        var cercanos = paraderos.cercanos(lat, lon, radioM, max);
        Map<Integer, Paradero> porId = paraderos.findAllById(cercanos.stream().map(ParaderoRepository.Cercano::getId).toList())
                .stream().collect(Collectors.toMap(Paradero::getId, Function.identity()));
        return cercanos.stream().map(c -> ParaderoDto.de(porId.get(c.getId()), c.getDistancia())).toList();
    }

    private Paradero paradero(Integer id) {
        return paraderos.findById(id).orElseThrow(() -> new EntityNotFoundException("Paradero " + id + " no existe"));
    }

    private static Paradero aplicar(Paradero p, ParaderoDto dto) {
        p.setNombre(dto.nombre());
        p.setReferencia(dto.referencia());
        p.setTipo(dto.tipo());
        p.setUbicacion(Geometrias.punto(dto.lat(), dto.lon()));
        p.setActivo(dto.activo() == null || dto.activo());
        return p;
    }
}
