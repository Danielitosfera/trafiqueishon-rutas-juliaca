package com.ejemplo.msflota.repository;

import com.ejemplo.msflota.entity.Empresa;
import org.springframework.data.jpa.repository.JpaRepository;


public interface EmpresaRepository extends JpaRepository<Empresa, Integer> {
    boolean existsByRuc(String ruc);
    java.util.Optional<Empresa> findByRuc(String ruc);
}
