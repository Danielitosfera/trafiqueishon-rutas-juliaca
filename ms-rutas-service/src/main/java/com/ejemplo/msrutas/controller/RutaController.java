package com.ejemplo.msrutas.controller;

import com.ejemplo.msrutas.dto.*;
import com.ejemplo.msrutas.entity.Sentido;
import com.ejemplo.msrutas.service.RutaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/ruta")
@RequiredArgsConstructor
public class RutaController {

    private final RutaService service;

    @Value("${server.port}")
    private String puerto;

    @GetMapping
    public List<RutaDto> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public RutaDto buscar(@PathVariable Integer id) {
        log.info("Ruta {} atendida por la instancia del puerto {}", id, puerto);
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RutaDto guardar(@Valid @RequestBody RutaDto dto) {
        return service.guardar(dto);
    }

    @PutMapping("/{id}")
    public RutaDto actualizar(@PathVariable Integer id, @Valid @RequestBody RutaDto dto) {
        return service.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    /** Las n rutas mas cercanas al punto, con sus trazados de ida y vuelta (simplificados) para dibujarlas. */
    @GetMapping("/cercanas")
    public List<RutaCercanaDto> cercanas(@RequestParam double lat, @RequestParam double lon,
                                         @RequestParam(defaultValue = "5") int n,
                                         @RequestParam(defaultValue = "0.00005") double tolerancia) {
        return service.cercanas(lat, lon, Math.max(1, Math.min(n, 20)), tolerancia);
    }

    @GetMapping("/{id}/paraderos")
    public List<ParadaDeRutaDto> paraderos(@PathVariable Integer id, @RequestParam(defaultValue = "IDA") Sentido sentido) {
        return service.paraderos(id, sentido);
    }

    @PutMapping("/{id}/paraderos")
    public ResponseEntity<Void> asignarParaderos(@PathVariable Integer id, @Valid @RequestBody AsignarParaderosRequest req) {
        service.asignarParaderos(id, req);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/trazado")
    public TrazadoDto trazado(@PathVariable Integer id, @RequestParam(defaultValue = "IDA") Sentido sentido,
                              @RequestParam(defaultValue = "0") double tolerancia) {
        return service.trazado(id, sentido, tolerancia);
    }

    @PutMapping("/{id}/trazado")
    public ResponseEntity<Void> guardarTrazado(@PathVariable Integer id, @Valid @RequestBody TrazadoDto dto) {
        service.guardarTrazado(id, dto);
        return ResponseEntity.noContent().build();
    }
}
