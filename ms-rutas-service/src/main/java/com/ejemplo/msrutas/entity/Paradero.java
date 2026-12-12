package com.ejemplo.msrutas.entity;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.locationtech.jts.geom.Point;

/** Punto de parada. La ubicacion es una columna geografica PostGIS (SRID 4326, x = longitud, y = latitud). */
@Entity
@Data
public class Paradero {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    /** Identificador externo (p. ej. OpenStreetMap); evita duplicados al cargar datos. */
    @Column(unique = true, length = 60)
    private String idExterno;

    @Column(nullable = false, length = 150)
    private String nombre;

    @Column(length = 200)
    private String referencia;

    @Column(length = 30)
    private String tipo;

    @JdbcTypeCode(SqlTypes.GEOMETRY)
    @Column(nullable = false, columnDefinition = "geometry(Point,4326)")
    private Point ubicacion;

    private boolean activo = true;
}
