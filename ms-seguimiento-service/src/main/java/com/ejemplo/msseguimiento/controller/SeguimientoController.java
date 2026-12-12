package com.ejemplo.msseguimiento.controller;

import com.ejemplo.msseguimiento.dto.Dtos.*;
import com.ejemplo.msseguimiento.service.EtaService;
import com.ejemplo.msseguimiento.service.PosicionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/seguimiento")
public class SeguimientoController {

    private final PosicionService posiciones;
    private final EtaService eta;

    public SeguimientoController(PosicionService posiciones, EtaService eta) {
        this.posiciones = posiciones;
        this.eta = eta;
    }

    /** El chofer (o su app) envia su posicion cada pocos segundos. */
    @PostMapping("/posicion")
    public ResponseEntity<Void> posicion(@Valid @RequestBody PosicionRequest p) {
        posiciones.registrar(p);
        return ResponseEntity.accepted().build();
    }

    /** Micros con senal reciente de una ruta y sentido. */
    @GetMapping("/micros")
    public List<MicroEnVivo> micros(@RequestParam int rutaId, @RequestParam(defaultValue = "IDA") Sentido sentido) {
        return posiciones.enVivo(rutaId, sentido);
    }

    /** Micros de cualquier ruta cerca de un punto. */
    @GetMapping("/micros/cercanas")
    public List<MicroEnVivo> cercanas(@RequestParam double lat, @RequestParam double lon,
                                      @RequestParam(defaultValue = "500") double radio) {
        return posiciones.cercanas(lat, lon, Math.min(radio, 5000));
    }

    /** Cuanto falta para que llegue cada micro de la ruta al paradero (lat, lon) en ese sentido. */
    @GetMapping("/eta")
    public EtaResponse eta(@RequestParam int rutaId, @RequestParam(defaultValue = "IDA") Sentido sentido,
                           @RequestParam double lat, @RequestParam double lon) {
        return eta.eta(rutaId, sentido, lat, lon);
    }
}
