package com.ejemplo.msseguimiento.service;

import com.ejemplo.msseguimiento.dto.Dtos.MicroEnVivo;
import com.ejemplo.msseguimiento.dto.Dtos.PosicionRequest;
import com.ejemplo.msseguimiento.dto.Dtos.Sentido;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.geo.Distance;
import org.springframework.data.geo.Point;
import org.springframework.data.redis.connection.RedisGeoCommands;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.domain.geo.GeoReference;
import org.springframework.stereotype.Service;
import java.time.Duration;
import java.util.*;

/**
 * Posicion en vivo de las micros en Redis:
 *   micro:{placa}              hash con la ultima posicion (expira solo si el chofer deja de transmitir)
 *   activos:{rutaId}:{sentido} zset placa -> instante de la ultima senal
 *   micros:geo                 indice geoespacial para "micros cercanas a un punto"
 */
@Service
public class PosicionService {

    static final String GEO = "micros:geo";

    private final StringRedisTemplate redis;
    private final Duration ttl;

    public PosicionService(StringRedisTemplate redis, @Value("${trafiqueishon.senal.ttl-seg:90}") long ttlSeg) {
        this.redis = redis;
        this.ttl = Duration.ofSeconds(ttlSeg);
    }

    public void registrar(PosicionRequest p) {
        long ahora = System.currentTimeMillis();
        String clave = "micro:" + p.placa();
        Map<String, String> h = new HashMap<>();
        h.put("rutaId", String.valueOf(p.rutaId()));
        h.put("sentido", p.sentido().name());
        h.put("lat", String.valueOf(p.lat()));
        h.put("lon", String.valueOf(p.lon()));
        h.put("vel", String.valueOf(p.velocidadKmh() == null ? 0 : p.velocidadKmh()));
        h.put("ts", String.valueOf(ahora));
        redis.opsForHash().putAll(clave, h);
        redis.expire(clave, ttl);
        redis.opsForZSet().add(activos(p.rutaId(), p.sentido()), p.placa(), ahora);
        redis.opsForGeo().add(GEO, new Point(p.lon(), p.lat()), p.placa());
    }

    /** Micros con senal reciente de una ruta y sentido (las que dejaron de transmitir se descartan). */
    public List<MicroEnVivo> enVivo(int rutaId, Sentido sentido) {
        String z = activos(rutaId, sentido);
        long ahora = System.currentTimeMillis();
        redis.opsForZSet().removeRangeByScore(z, 0, ahora - ttl.toMillis());
        Set<String> placas = redis.opsForZSet().range(z, 0, -1);
        List<MicroEnVivo> r = new ArrayList<>();
        if (placas == null) return r;
        for (String placa : placas) leer(placa, null).ifPresentOrElse(r::add, () -> redis.opsForZSet().remove(z, placa));
        return r;
    }

    /** Micros (de cualquier ruta) a menos de {@code radioM} metros del punto, de la mas cercana a la mas lejana. */
    public List<MicroEnVivo> cercanas(double lat, double lon, double radioM) {
        var res = redis.opsForGeo().search(GEO,
                GeoReference.fromCoordinate(lon, lat), new Distance(radioM, RedisGeoCommands.DistanceUnit.METERS),
                RedisGeoCommands.GeoSearchCommandArgs.newGeoSearchArgs().includeDistance().sortAscending().limit(30));
        List<MicroEnVivo> r = new ArrayList<>();
        if (res == null) return r;
        res.getContent().forEach(g -> leer(g.getContent().getName(), g.getDistance().getValue()).ifPresent(r::add));
        return r;
    }

    private Optional<MicroEnVivo> leer(String placa, Double distanciaM) {
        Map<Object, Object> h = redis.opsForHash().entries("micro:" + placa);
        if (h.isEmpty()) return Optional.empty();
        long haceSeg = Math.max(0, (System.currentTimeMillis() - Long.parseLong((String) h.get("ts"))) / 1000);
        return Optional.of(new MicroEnVivo(placa, Integer.parseInt((String) h.get("rutaId")),
                Sentido.valueOf((String) h.get("sentido")), Double.parseDouble((String) h.get("lat")),
                Double.parseDouble((String) h.get("lon")), Double.parseDouble((String) h.get("vel")), haceSeg, distanciaM));
    }

    private static String activos(int rutaId, Sentido s) {
        return "activos:" + rutaId + ":" + s;
    }
}
