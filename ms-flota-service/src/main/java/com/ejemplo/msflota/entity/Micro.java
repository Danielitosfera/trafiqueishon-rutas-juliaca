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

    // ----- Apariencia en el mapa (personalizable) -----
    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private TipoVehiculo tipo = TipoVehiculo.BUS;

    @Enumerated(EnumType.STRING)
    @Column(length = 12)
    private Pintura pintura = Pintura.COMPLETO;

    /** Color de la carroceria (#rrggbb); si es nulo el mapa usa el color de la ruta. */
    @Column(length = 7)
    private String colorCarroceria;

    /** Color de la franja o del segundo tono (#rrggbb). */
    @Column(length = 7)
    private String colorFranja;

    /** Texto del cartel del parabrisas (destino o referencia). */
    @Column(length = 24)
    private String cartel;

    /** Numero de linea que se muestra; si es nulo se usa el codigo de la ruta. */
    @Column(length = 6)
    private String numeroLinea;
}
