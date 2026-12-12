package com.ejemplo.msproducto.feign;

import com.ejemplo.msproducto.dto.Ruta;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** El nombre es el spring.application.name registrado en Eureka; el LoadBalancer reparte entre instancias. */
@FeignClient(name = "ms-catalogo-service", path = "/categoria", fallback = RutaFeignFallback.class)
public interface RutaFeign {

    @GetMapping("/{id}")
    Ruta buscarPorId(@PathVariable("id") Integer id);
}
