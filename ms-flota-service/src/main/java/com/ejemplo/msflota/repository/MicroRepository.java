package com.ejemplo.msflota.repository;

import com.ejemplo.msflota.entity.Micro;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;


public interface MicroRepository extends JpaRepository<Micro, Integer> {
    List<Micro> findByEmpresaId(Integer empresaId);
    List<Micro> findByRutaId(Integer rutaId);
    boolean existsByPlaca(String placa);
}
