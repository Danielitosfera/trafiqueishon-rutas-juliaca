package com.ejemplo.msflota.controller;

import com.ejemplo.msflota.dto.Requests.ChoferRequest;
import com.ejemplo.msflota.dto.Responses.ChoferResponse;
import com.ejemplo.msflota.service.FlotaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/chofer")
@RequiredArgsConstructor
public class ChoferController {

    private final FlotaService service;

    @GetMapping
    public List<ChoferResponse> listar(@RequestParam(required = false) Integer empresaId) {
        return service.choferes(empresaId);
    }

    @GetMapping("/{id}")
    public ChoferResponse buscar(@PathVariable Integer id) { return service.chofer(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChoferResponse guardar(@Valid @RequestBody ChoferRequest r) { return service.guardarChofer(r); }

    @PutMapping("/{id}")
    public ChoferResponse actualizar(@PathVariable Integer id, @Valid @RequestBody ChoferRequest r) {
        return service.actualizarChofer(id, r);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        service.eliminarChofer(id);
        return ResponseEntity.noContent().build();
    }
}
