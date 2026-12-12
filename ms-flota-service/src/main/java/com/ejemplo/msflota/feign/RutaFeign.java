package com.ejemplo.msflota.feign;

import com.ejemplo.msflota.dto.RutaDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** El nombre es el spring.application.name registrado en Eureka; el LoadBalancer reparte entre instancias. */
@FeignClient(name = "ms-rutas-service", path = "/ruta", fallbackFactory = RutaFeignFallbackFactory.class)
public interface RutaFeign {

    @GetMapping("/{id}")
    RutaDto buscarPorId(@PathVariable("id") Integer id);
}
