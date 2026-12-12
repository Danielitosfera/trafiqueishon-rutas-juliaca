package com.ejemplo.msproducto.controller;

import com.ejemplo.msproducto.entity.Micro;
import com.ejemplo.msproducto.service.MicroService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** La URL publica es /producto (nombre de la guia); el dominio es Micro. */
@RestController
@RequestMapping("/producto")
@RequiredArgsConstructor
public class MicroController {

    private final MicroService microService;

    @GetMapping
    public ResponseEntity<List<Micro>> listar() {
        return ResponseEntity.ok(microService.listar());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Micro> buscar(@PathVariable Integer id) {
        return microService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Micro> guardar(@RequestBody Micro micro) {
        return ResponseEntity.ok(microService.guardar(micro));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Micro> actualizar(@PathVariable Integer id, @RequestBody Micro micro) {
        return ResponseEntity.ok(microService.actualizar(id, micro));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        microService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
