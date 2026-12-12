package com.ejemplo.msrutas.service.impl;

import com.ejemplo.msrutas.dto.*;
import com.ejemplo.msrutas.entity.*;
import com.ejemplo.msrutas.geo.Geometrias;
import com.ejemplo.msrutas.repository.*;
import com.ejemplo.msrutas.service.RutaService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RutaServiceImpl implements RutaService {

    private final RutaRepository rutas;
    private final ParaderoRepository paraderos;
    private final RutaParaderoRepository rutaParaderos;
    private final TrazadoRepository trazados;

    @Override
    public List<RutaDto> listar() {
        return rutas.findAll().stream().map(RutaDto::de).toList();
    }

    @Override
    public RutaDto buscar(Integer id) {
        return RutaDto.de(ruta(id));
    }

    @Override
    @Transactional
    public RutaDto guardar(RutaDto dto) {
        if (rutas.existsByCodigo(dto.codigo())) {
            throw new IllegalArgumentException("Ya existe una ruta con el codigo " + dto.codigo());
        }
        return RutaDto.de(rutas.save(aplicar(new Ruta(), dto)));
    }

    @Override
    @Transactional
    public RutaDto actualizar(Integer id, RutaDto dto) {
        return RutaDto.de(rutas.save(aplicar(ruta(id), dto)));
    }

    @Override
    @Transactional
    public void eliminar(Integer id) {
        ruta(id);
        rutaParaderos.deleteAll(rutaParaderos.findAll().stream().filter(rp -> rp.getRuta().getId().equals(id)).toList());
        trazados.deleteAll(trazados.findByRutaId(id));
        rutas.deleteById(id);
    }

    @Override
    public List<ParadaDeRutaDto> paraderos(Integer rutaId, Sentido sentido) {
        ruta(rutaId);
        return rutaParaderos.delRecorrido(rutaId, sentido).stream()
                .map(rp -> new ParadaDeRutaDto(rp.getOrden(), rp.getSentido(), ParaderoDto.de(rp.getParadero())))
                .toList();
    }

    @Override
    @Transactional
    public void asignarParaderos(Integer rutaId, AsignarParaderosRequest req) {
        Ruta r = ruta(rutaId);
        Map<Integer, Paradero> encontrados = paraderos.findAllById(req.paraderoIds()).stream()
                .collect(Collectors.toMap(Paradero::getId, p -> p));
        for (Integer pid : req.paraderoIds()) {
            if (!encontrados.containsKey(pid)) throw new EntityNotFoundException("Paradero " + pid + " no existe");
        }
        rutaParaderos.deleteByRutaIdAndSentido(rutaId, req.sentido());
        rutaParaderos.flush();
        int orden = 1;
        List<RutaParadero> nuevos = new ArrayList<>();
        for (Integer pid : req.paraderoIds()) {
            RutaParadero rp = new RutaParadero();
            rp.setRuta(r);
            rp.setParadero(encontrados.get(pid));
            rp.setSentido(req.sentido());
            rp.setOrden(orden++);
            nuevos.add(rp);
        }
        rutaParaderos.saveAll(nuevos);
    }

    @Override
    public TrazadoDto trazado(Integer rutaId, Sentido sentido, double tolerancia) {
        Trazado t = trazados.findByRutaIdAndSentido(rutaId, sentido)
                .orElseThrow(() -> new EntityNotFoundException("La ruta " + rutaId + " no tiene trazado de " + sentido));
        return new TrazadoDto(sentido, Geometrias.aLatLon(t.getGeometria(), tolerancia));
    }

    @Override
    @Transactional
    public void guardarTrazado(Integer rutaId, TrazadoDto dto) {
        Ruta r = ruta(rutaId);
        Trazado t = trazados.findByRutaIdAndSentido(rutaId, dto.sentido()).orElseGet(Trazado::new);
        t.setRuta(r);
        t.setSentido(dto.sentido());
        t.setGeometria(Geometrias.linea(dto.puntos()));
        trazados.save(t);
    }

    @Override
    public List<RutaCercanaDto> cercanas(double lat, double lon, int n, double tolerancia) {
        List<RutaRepository.Cercana> masCercanas = rutas.masCercanas(lat, lon, n);
        if (masCercanas.isEmpty()) return List.of();
        List<Integer> ids = masCercanas.stream().map(RutaRepository.Cercana::getId).toList();
        Map<Integer, Ruta> porId = rutas.findAllById(ids).stream().collect(Collectors.toMap(Ruta::getId, r -> r));
        Map<Integer, List<TrazadoDto>> trazadosPorRuta = trazados.findByRutaIdIn(ids).stream()
                .collect(Collectors.groupingBy(t -> t.getRuta().getId(),
                        Collectors.mapping(t -> new TrazadoDto(t.getSentido(), Geometrias.aLatLon(t.getGeometria(), tolerancia)),
                                Collectors.toList())));
        return masCercanas.stream()
                .map(c -> new RutaCercanaDto(RutaDto.de(porId.get(c.getId())), c.getDistancia(),
                        trazadosPorRuta.getOrDefault(c.getId(), List.of())))
                .toList();
    }

    private Ruta ruta(Integer id) {
        return rutas.findById(id).orElseThrow(() -> new EntityNotFoundException("Ruta " + id + " no existe"));
    }

    private static Ruta aplicar(Ruta r, RutaDto dto) {
        r.setCodigo(dto.codigo());
        r.setNombre(dto.nombre());
        r.setColor(dto.color());
        r.setActiva(dto.activa() == null || dto.activa());
        return r;
    }
}
