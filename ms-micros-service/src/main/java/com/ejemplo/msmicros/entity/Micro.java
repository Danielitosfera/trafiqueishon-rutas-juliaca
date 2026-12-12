package com.ejemplo.msmicros.entity;

import com.ejemplo.msmicros.dto.Ruta;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Transient;
import lombok.Data;

/** Micro (unidad de transporte) que pertenece a una ruta de ms-rutas-service. */
@Entity
@Data
public class Micro {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private String placa;
    private String empresa;
    private Integer capacidad;
    private Integer rutaId;

    @Transient
    private Ruta ruta;
}
