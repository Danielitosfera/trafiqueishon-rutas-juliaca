package com.ejemplo.msrutas.repository;

import com.ejemplo.msrutas.entity.Sentido;
import com.ejemplo.msrutas.entity.Trazado;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TrazadoRepository extends JpaRepository<Trazado, Integer> {

    List<Trazado> findByRutaId(Integer rutaId);

    Optional<Trazado> findByRutaIdAndSentido(Integer rutaId, Sentido sentido);

    List<Trazado> findByRutaIdIn(List<Integer> rutaIds);
}
