package com.ejemplo.msmicros.repository;

import com.ejemplo.msmicros.entity.Micro;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MicroRepository extends JpaRepository<Micro, Integer> {
}
