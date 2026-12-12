package com.ejemplo.msproducto.repository;

import com.ejemplo.msproducto.entity.Micro;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MicroRepository extends JpaRepository<Micro, Integer> {
}
