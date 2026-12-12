package com.ejemplo.msseguimiento.service;

import com.ejemplo.msseguimiento.dto.Dtos.Sentido;
import com.ejemplo.msseguimiento.dto.Dtos.TrazadoDto;
import com.ejemplo.msseguimiento.feign.RutaFeign;
import com.ejemplo.msseguimiento.geo.Recorrido;
import org.springframework.stereotype.Component;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Trazados de ms-rutas-service en memoria (se renuevan cada 10 min) para no pedirlos en cada consulta. */
@Component
public class RecorridoCache {

    private record Entrada(Recorrido recorrido, long cargadoEn) { }

    private static final long VIGENCIA_MS = Duration.ofMinutes(10).toMillis();

    private final RutaFeign rutas;
    private final Map<String, Entrada> cache = new ConcurrentHashMap<>();

    public RecorridoCache(RutaFeign rutas) {
        this.rutas = rutas;
    }

    public Optional<Recorrido> de(int rutaId, Sentido sentido) {
        String k = rutaId + ":" + sentido;
        Entrada e = cache.get(k);
        if (e != null && System.currentTimeMillis() - e.cargadoEn() < VIGENCIA_MS) return Optional.of(e.recorrido());
        TrazadoDto t = rutas.trazado(rutaId, sentido);   // fallback: null si ms-rutas-service no responde
        if (t == null || t.puntos() == null || t.puntos().size() < 2) {
            return Optional.ofNullable(e).map(Entrada::recorrido);   // si hay uno viejo, mejor que nada
        }
        Recorrido r = new Recorrido(t.puntos());
        cache.put(k, new Entrada(r, System.currentTimeMillis()));
        return Optional.of(r);
    }
}
