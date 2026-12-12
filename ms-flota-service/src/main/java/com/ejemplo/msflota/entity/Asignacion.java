package com.ejemplo.msflota.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

/** Que chofer conduce que micro, en que fecha y turno (relacion N:M con atributos). */
@Entity
@Data
@Table(uniqueConstraints = {
        @UniqueConstraint(name = "uk_micro_fecha_turno", columnNames = {"micro_id", "fecha", "turno"}),
        @UniqueConstraint(name = "uk_chofer_fecha_turno", columnNames = {"chofer_id", "fecha", "turno"})})
public class Asignacion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "micro_id")
    private Micro micro;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "chofer_id")
    private Chofer chofer;

    @Column(nullable = false)
    private LocalDate fecha;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Turno turno;
}
