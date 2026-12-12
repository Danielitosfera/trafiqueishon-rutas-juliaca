package com.ejemplo.msflota.entity;

import jakarta.persistence.*;
import lombok.Data;

/** Chofer de una empresa. Se identifica en la app por su codigo, no por su nombre. */
@Entity
@Data
public class Chofer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "empresa_id")
    private Empresa empresa;

    @Column(nullable = false, unique = true, length = 20)
    private String codigo;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, unique = true, length = 20)
    private String licencia;

    private boolean activo = true;
}
