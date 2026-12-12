package com.ejemplo.msseguimiento.feign;

import com.ejemplo.msseguimiento.dto.Dtos.RutaDto;
import com.ejemplo.msseguimiento.dto.Dtos.Sentido;
import com.ejemplo.msseguimiento.dto.Dtos.TrazadoDto;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;
import java.util.List;

/** Si ms-rutas-service no responde: sin rutas y sin trazado (el ETA responde "no disponible"). */
@Component
public class RutaFeignFallbackFactory implements FallbackFactory<RutaFeign> {

    @Override
    public RutaFeign create(Throwable causa) {
        return new RutaFeign() {
            @Override public List<RutaDto> listar() { return List.of(); }
            @Override public TrazadoDto trazado(Integer id, Sentido sentido) { return null; }
        };
    }
}
