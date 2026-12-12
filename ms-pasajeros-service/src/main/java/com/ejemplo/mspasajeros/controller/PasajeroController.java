package com.ejemplo.mspasajeros.controller;

import com.ejemplo.mspasajeros.documento.Pasajero;
import com.ejemplo.mspasajeros.documento.Viaje;
import com.ejemplo.mspasajeros.dto.Dtos.*;
import com.ejemplo.mspasajeros.service.PasajeroService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/pasajero")
public class PasajeroController {

    private final PasajeroService service;

    public PasajeroController(PasajeroService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Pasajero alta(@Valid @RequestBody AltaRequest r) { return service.alta(r); }

    @GetMapping("/{id}")
    public Pasajero buscar(@PathVariable String id) { return service.buscar(id); }

    @PutMapping("/{id}/alias")
    public Pasajero alias(@PathVariable String id, @Valid @RequestBody AliasRequest r) {
        return service.cambiarAlias(id, r.alias());
    }

    @PostMapping("/{id}/favoritos")
    public Pasajero favorito(@PathVariable String id, @Valid @RequestBody FavoritoRequest r) {
        return service.agregarFavorito(id, r);
    }

    @DeleteMapping("/{id}/favoritos/{rutaId}/{paraderoId}")
    public Pasajero quitarFavorito(@PathVariable String id, @PathVariable int rutaId, @PathVariable int paraderoId) {
        return service.quitarFavorito(id, rutaId, paraderoId);
    }

    /** Activa o desactiva el historial de viajes (desactivarlo borra lo guardado). */
    @PutMapping("/{id}/historial")
    public Pasajero historial(@PathVariable String id, @RequestBody HistorialRequest r) {
        return service.historial(id, r.guardar());
    }

    @PostMapping("/{id}/viajes")
    public ResponseEntity<Void> viaje(@PathVariable String id, @Valid @RequestBody ViajeRequest r) {
        return service.registrarViaje(id, r) ? ResponseEntity.status(HttpStatus.CREATED).build() : ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/viajes")
    public List<Viaje> viajes(@PathVariable String id) { return service.viajes(id); }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable String id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
