package com.ejemplo.msflota.controller;

import com.ejemplo.msflota.dto.Requests.AsignacionRequest;
import com.ejemplo.msflota.dto.Responses.AsignacionResponse;
import com.ejemplo.msflota.service.FlotaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/asignacion")
@RequiredArgsConstructor
public class AsignacionController {

    private final FlotaService service;

    @GetMapping
    public List<AsignacionResponse> listar(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return service.asignaciones(fecha);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AsignacionResponse guardar(@Valid @RequestBody AsignacionRequest r) { return service.guardarAsignacion(r); }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        service.eliminarAsignacion(id);
        return ResponseEntity.noContent().build();
    }
}
