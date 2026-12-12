package com.ejemplo.msmicros.feign;

import com.ejemplo.msmicros.dto.Ruta;
import org.springframework.stereotype.Component;

/** Respuesta cuando ms-rutas-service falla o el circuito esta abierto. */
@Component
public class RutaFeignFallback implements RutaFeign {

    @Override
    public Ruta buscarPorId(Integer id) {
        Ruta ruta = new Ruta();
        ruta.setId(id);
        ruta.setNombre("Servicio no disponible");
        return ruta;
    }
}
