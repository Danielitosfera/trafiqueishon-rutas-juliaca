package com.ejemplo.msseguimiento;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableFeignClients
@EnableScheduling
@OpenAPIDefinition(info = @Info(title = "API Seguimiento", version = "1.0",
        description = "Posicion en vivo de las micros (Redis) y tiempo estimado de llegada a un paradero"))
public class MsSeguimientoServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(MsSeguimientoServiceApplication.class, args);
    }
}
