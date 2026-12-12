package com.ejemplo.msrutas.repository;

import com.ejemplo.msrutas.entity.RutaParadero;
import com.ejemplo.msrutas.entity.Sentido;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface RutaParaderoRepository extends JpaRepository<RutaParadero, Integer> {

    @Query("select rp from RutaParadero rp join fetch rp.paradero where rp.ruta.id = :rutaId and rp.sentido = :sentido order by rp.orden")
    List<RutaParadero> delRecorrido(Integer rutaId, Sentido sentido);

    void deleteByRutaIdAndSentido(Integer rutaId, Sentido sentido);
}
