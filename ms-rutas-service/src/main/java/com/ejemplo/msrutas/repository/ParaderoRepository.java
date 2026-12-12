package com.ejemplo.msrutas.repository;

import com.ejemplo.msrutas.entity.Paradero;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ParaderoRepository extends JpaRepository<Paradero, Integer> {

    Optional<Paradero> findByIdExterno(String idExterno);

    interface Cercano {
        Integer getId();
        Double getDistancia();
    }

    /** Paraderos activos a menos de {@code radio} metros del punto, del mas cercano al mas lejano. */
    @Query(value = """
            SELECT p.id AS id,
                   ST_Distance(p.ubicacion::geography,
                               ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography) AS distancia
              FROM paradero p
             WHERE p.activo
               AND ST_DWithin(p.ubicacion::geography,
                              ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography, :radio)
             ORDER BY distancia
             LIMIT :max
            """, nativeQuery = true)
    List<Cercano> cercanos(@Param("lat") double lat, @Param("lon") double lon,
                           @Param("radio") double radio, @Param("max") int max);
}
