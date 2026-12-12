package com.ejemplo.msrutas;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@OpenAPIDefinition(info = @Info(title = "API de Rutas", version = "1.0",
        description = "Microservicio de rutas (lineas) de micros de Juliaca"))
public class MsRutasServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(MsRutasServiceApplication.class, args);
    }
}
