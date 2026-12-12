package com.ejemplo.msflota.entity;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Micro (unidad de transporte). La ruta vive en otro microservicio (ms-rutas-service), asi que aqui solo se
 * guarda su id: no hay llave foranea entre bases de datos.
 */
@Entity
@Data
public class Micro {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 10)
    private String placa;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "empresa_id")
    private Empresa empresa;

    @Column(nullable = false)
    private int capacidad;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private EstadoMicro estado = EstadoMicro.OPERATIVO;

    /** Ruta que cubre la micro (id en ms-rutas-service); puede no tener ruta asignada. */
    private Integer rutaId;
}
