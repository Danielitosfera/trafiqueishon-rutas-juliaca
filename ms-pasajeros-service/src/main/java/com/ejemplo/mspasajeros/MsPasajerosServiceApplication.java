package com.ejemplo.mspasajeros;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@OpenAPIDefinition(info = @Info(title = "API Pasajeros", version = "1.0",
        description = "Perfil anonimo del pasajero (alias), favoritos e historial opcional. MongoDB"))
public class MsPasajerosServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(MsPasajerosServiceApplication.class, args);
    }
}
