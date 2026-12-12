package com.ejemplo.msrutas.entity;

import jakarta.persistence.*;
import lombok.Data;

/** Tabla intermedia N:M: que paraderos tiene cada ruta, en que orden y en que sentido. */
@Entity
@Data
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"ruta_id", "sentido", "orden"}))
public class RutaParadero {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "ruta_id")
    private Ruta ruta;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "paradero_id")
    private Paradero paradero;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Sentido sentido;

    @Column(nullable = false)
    private int orden;
}
