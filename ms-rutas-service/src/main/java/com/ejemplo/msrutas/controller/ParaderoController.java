package com.ejemplo.msrutas.controller;

import com.ejemplo.msrutas.dto.ParaderoDto;
import com.ejemplo.msrutas.service.ParaderoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/paradero")
@RequiredArgsConstructor
public class ParaderoController {

    private final ParaderoService service;

    @GetMapping
    public List<ParaderoDto> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public ParaderoDto buscar(@PathVariable Integer id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ParaderoDto guardar(@Valid @RequestBody ParaderoDto dto) {
        return service.guardar(dto);
    }

    @PutMapping("/{id}")
    public ParaderoDto actualizar(@PathVariable Integer id, @Valid @RequestBody ParaderoDto dto) {
        return service.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    /** Paraderos a menos de radio metros del punto (por defecto 300 m), del mas cercano al mas lejano. */
    @GetMapping("/cercanos")
    public List<ParaderoDto> cercanos(@RequestParam double lat, @RequestParam double lon,
                                      @RequestParam(defaultValue = "300") double radio,
                                      @RequestParam(defaultValue = "10") int max) {
        return service.cercanos(lat, lon, Math.min(radio, 5000), Math.max(1, Math.min(max, 50)));
    }
}
