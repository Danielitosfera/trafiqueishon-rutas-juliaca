package com.ejemplo.msflota.dto;

import lombok.Data;

/** Lo que devuelve ms-rutas-service (no es entidad de esta base de datos). */
@Data
public class RutaDto {
    private Integer id;
    private String codigo;
    private String nombre;
    private String color;
}
