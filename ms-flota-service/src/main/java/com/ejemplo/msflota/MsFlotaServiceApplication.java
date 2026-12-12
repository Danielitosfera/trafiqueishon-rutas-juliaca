package com.ejemplo.msflota;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients
@OpenAPIDefinition(info = @Info(title = "API Flota", version = "1.0",
        description = "Flota de Juliaca: empresas, choferes, micros y asignaciones; consulta la ruta a ms-rutas-service"))
public class MsFlotaServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(MsFlotaServiceApplication.class, args);
    }
}
