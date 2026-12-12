package com.ejemplo.mscatalogo.controller;

import com.ejemplo.mscatalogo.entity.Ruta;
import com.ejemplo.mscatalogo.service.RutaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** La URL publica es /categoria (nombre de la guia); el dominio es Ruta. */
@Slf4j
@RestController
@RequestMapping("/categoria")
@RequiredArgsConstructor
public class RutaController {

    private final RutaService rutaService;

    @Value("${server.port}")
    private String puerto;

    @GetMapping
    public ResponseEntity<List<Ruta>> listar() {
        return ResponseEntity.ok(rutaService.listar());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Ruta> buscar(@PathVariable Integer id) {
        log.info("Ruta {} atendida por la instancia del puerto {}", id, puerto);
        return rutaService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Ruta> guardar(@RequestBody Ruta ruta) {
        return ResponseEntity.ok(rutaService.guardar(ruta));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Ruta> actualizar(@PathVariable Integer id, @RequestBody Ruta ruta) {
        return ResponseEntity.ok(rutaService.actualizar(id, ruta));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        rutaService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
