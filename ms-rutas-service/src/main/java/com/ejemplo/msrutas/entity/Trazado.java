package com.ejemplo.msrutas.entity;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.locationtech.jts.geom.LineString;

/** Recorrido de una ruta sobre las calles, uno por sentido (ida y vuelta). */
@Entity
@Data
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"ruta_id", "sentido"}))
public class Trazado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "ruta_id")
    private Ruta ruta;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Sentido sentido;

    @JdbcTypeCode(SqlTypes.GEOMETRY)
    @Column(nullable = false, columnDefinition = "geometry(LineString,4326)")
    private LineString geometria;
}
