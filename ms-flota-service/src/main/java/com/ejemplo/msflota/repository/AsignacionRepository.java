package com.ejemplo.msflota.repository;

import com.ejemplo.msflota.entity.Asignacion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;


public interface AsignacionRepository extends JpaRepository<Asignacion, Integer> {
    List<Asignacion> findByFecha(LocalDate fecha);
}
