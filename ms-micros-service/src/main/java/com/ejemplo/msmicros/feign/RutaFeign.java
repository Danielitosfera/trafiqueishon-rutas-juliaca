package com.ejemplo.msmicros.feign;

import com.ejemplo.msmicros.dto.Ruta;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** El nombre es el spring.application.name registrado en Eureka; el LoadBalancer reparte entre instancias. */
@FeignClient(name = "ms-rutas-service", path = "/ruta", fallback = RutaFeignFallback.class)
public interface RutaFeign {

    @GetMapping("/{id}")
    Ruta buscarPorId(@PathVariable("id") Integer id);
}
