package com.ejemplo.msflota.repository;

import com.ejemplo.msflota.entity.Chofer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;


public interface ChoferRepository extends JpaRepository<Chofer, Integer> {
    List<Chofer> findByEmpresaId(Integer empresaId);
}
