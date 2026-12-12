package com.ejemplo.msseguimiento.feign;

import com.ejemplo.msseguimiento.dto.Dtos.RutaDto;
import com.ejemplo.msseguimiento.dto.Dtos.Sentido;
import com.ejemplo.msseguimiento.dto.Dtos.TrazadoDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import java.util.List;

@FeignClient(name = "ms-rutas-service", path = "/ruta", fallbackFactory = RutaFeignFallbackFactory.class)
public interface RutaFeign {

    @GetMapping
    List<RutaDto> listar();

    @GetMapping("/{id}/trazado")
    TrazadoDto trazado(@PathVariable("id") Integer id, @RequestParam("sentido") Sentido sentido);
}
