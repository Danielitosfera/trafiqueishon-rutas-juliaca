package com.ejemplo.msflota.feign;

import com.ejemplo.msflota.dto.RutaDto;
import feign.FeignException;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

/**
 * Cuando la llamada falla: si ms-rutas-service responde 404, la ruta no existe (devuelve null);
 * si esta caido o el circuito esta abierto, devuelve una ruta "Servicio no disponible".
 */
@Component
public class RutaFeignFallbackFactory implements FallbackFactory<RutaFeign> {

    public static final String NO_DISPONIBLE = "Servicio no disponible";

    @Override
    public RutaFeign create(Throwable causa) {
        return id -> {
            if (causa instanceof FeignException.NotFound) return null;
            RutaDto ruta = new RutaDto();
            ruta.setId(id);
            ruta.setNombre(NO_DISPONIBLE);
            return ruta;
        };
    }
}
