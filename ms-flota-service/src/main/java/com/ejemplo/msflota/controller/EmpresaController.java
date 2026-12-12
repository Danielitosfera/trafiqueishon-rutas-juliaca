package com.ejemplo.msflota.controller;

import com.ejemplo.msflota.dto.Requests.EmpresaRequest;
import com.ejemplo.msflota.entity.Empresa;
import com.ejemplo.msflota.service.FlotaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/empresa")
@RequiredArgsConstructor
public class EmpresaController {

    private final FlotaService service;

    @GetMapping
    public List<Empresa> listar() { return service.empresas(); }

    @GetMapping("/{id}")
    public Empresa buscar(@PathVariable Integer id) { return service.empresa(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Empresa guardar(@Valid @RequestBody EmpresaRequest r) { return service.guardarEmpresa(r); }

    @PutMapping("/{id}")
    public Empresa actualizar(@PathVariable Integer id, @Valid @RequestBody EmpresaRequest r) {
        return service.actualizarEmpresa(id, r);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        service.eliminarEmpresa(id);
        return ResponseEntity.noContent().build();
    }
}
