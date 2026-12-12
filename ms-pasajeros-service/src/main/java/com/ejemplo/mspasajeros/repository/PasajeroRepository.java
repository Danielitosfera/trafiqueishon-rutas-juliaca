package com.ejemplo.mspasajeros.repository;

import com.ejemplo.mspasajeros.documento.Pasajero;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface PasajeroRepository extends MongoRepository<Pasajero, String> {
    boolean existsByAlias(String alias);
    Optional<Pasajero> findBySubProveedor(String subProveedor);
}
