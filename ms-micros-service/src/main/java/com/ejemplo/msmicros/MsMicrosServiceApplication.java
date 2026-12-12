package com.ejemplo.msmicros;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients
@OpenAPIDefinition(info = @Info(title = "API Micros", version = "1.0",
        description = "Microservicio de micros (unidades) de Juliaca; consulta la ruta a ms-rutas-service"))
public class MsMicrosServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(MsMicrosServiceApplication.class, args);
    }
}
