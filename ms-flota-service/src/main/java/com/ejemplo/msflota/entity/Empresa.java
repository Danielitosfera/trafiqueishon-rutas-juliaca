package com.ejemplo.msflota.entity;

import jakarta.persistence.*;
import lombok.Data;

/** Empresa de transporte propietaria de micros y empleadora de choferes. */
@Entity
@Data
public class Empresa {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 120)
    private String nombre;

    @Column(nullable = false, unique = true, length = 11)
    private String ruc;

    @Column(length = 20)
    private String telefono;

    private boolean activa = true;
}
