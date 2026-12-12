package com.ejemplo.mspasajeros.repository;

import com.ejemplo.mspasajeros.documento.Viaje;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ViajeRepository extends MongoRepository<Viaje, String> {
    List<Viaje> findByPasajeroIdOrderByFechaDesc(String pasajeroId);
    void deleteByPasajeroId(String pasajeroId);
}
