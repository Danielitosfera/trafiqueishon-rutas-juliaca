package com.ejemplo.msrutas.entity;

import jakarta.persistence.*;
import lombok.Data;

/** Ruta (linea) de transporte urbano de Juliaca. */
@Entity
@Data
public class Ruta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 20)
    private String codigo;

    @Column(nullable = false, length = 150)
    private String nombre;

    /** Color hexadecimal para dibujarla en el mapa, p. ej. #e6194b. */
    @Column(length = 7)
    private String color;

    private boolean activa = true;
}
