package com.ejemplo.msflota.controller;

import com.ejemplo.msflota.dto.Requests.MicroRequest;
import com.ejemplo.msflota.dto.Responses.MicroResponse;
import com.ejemplo.msflota.service.FlotaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;
import com.ejemplo.msflota.dto.Responses;

@RestController
@RequestMapping("/micro")
@RequiredArgsConstructor
public class MicroController {

    private final FlotaService service;

    @GetMapping
    public List<MicroResponse> listar(@RequestParam(required = false) Integer empresaId,
                                      @RequestParam(required = false) Integer rutaId) {
        return service.micros(empresaId, rutaId);
    }

    /** Apariencia por placa: la usa el mapa de todos los pasajeros, por eso se cachea en navegador y gateway. */
    @GetMapping("/apariencias")
    public ResponseEntity<java.util.Map<String, Responses.Apariencia>> apariencias() {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(30, TimeUnit.SECONDS).cachePublic())
                .body(service.apariencias());
    }

    @GetMapping("/{id}")
    public MicroResponse buscar(@PathVariable Integer id) { return service.micro(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MicroResponse guardar(@Valid @RequestBody MicroRequest r) { return service.guardarMicro(r); }

    @PutMapping("/{id}")
    public MicroResponse actualizar(@PathVariable Integer id, @Valid @RequestBody MicroRequest r) {
        return service.actualizarMicro(id, r);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        service.eliminarMicro(id);
        return ResponseEntity.noContent().build();
    }
}
