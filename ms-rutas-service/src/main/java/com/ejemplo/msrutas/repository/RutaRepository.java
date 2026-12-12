package com.ejemplo.msrutas.repository;

import com.ejemplo.msrutas.entity.Ruta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface RutaRepository extends JpaRepository<Ruta, Integer> {

    boolean existsByCodigo(String codigo);

    /** Id de la ruta y distancia en metros desde el punto al tramo mas cercano de su trazado (PostGIS, geography). */
    interface Cercana {
        Integer getId();
        Double getDistancia();
    }

    @Query(value = """
            SELECT r.id AS id,
                   MIN(ST_Distance(t.geometria::geography,
                                   ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography)) AS distancia
              FROM ruta r JOIN trazado t ON t.ruta_id = r.id
             WHERE r.activa
             GROUP BY r.id
             ORDER BY distancia
             LIMIT :n
            """, nativeQuery = true)
    List<Cercana> masCercanas(@Param("lat") double lat, @Param("lon") double lon, @Param("n") int n);
}
