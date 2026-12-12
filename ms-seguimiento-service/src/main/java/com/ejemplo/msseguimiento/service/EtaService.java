package com.ejemplo.msseguimiento.service;

import com.ejemplo.msseguimiento.dto.Dtos.*;
import com.ejemplo.msseguimiento.geo.Recorrido;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Tiempo estimado de llegada de las micros de una ruta a un paradero, medido SOBRE EL TRAZADO:
 *  - solo cuentan las micros que todavia no pasaron el paradero (en ese sentido) y que estan sobre la ruta;
 *  - distancia = metros de recorrido entre la micro y el paradero (no en linea recta);
 *  - tiempo = distancia / velocidad reportada (o una velocidad urbana tipica si esta casi detenida).
 */
@Service
public class EtaService {

    private final PosicionService posiciones;
    private final RecorridoCache recorridos;
    private final double velocidadTipicaKmh;
    private final double maxDesvioM;
    private final long umbralLargaEsperaSeg;

    public EtaService(PosicionService posiciones, RecorridoCache recorridos,
                      @Value("${trafiqueishon.eta.velocidad-tipica-kmh:18}") double velocidadTipicaKmh,
                      @Value("${trafiqueishon.eta.max-desvio-m:80}") double maxDesvioM,
                      @Value("${trafiqueishon.eta.espera-larga-seg:1200}") long umbralLargaEsperaSeg) {
        this.posiciones = posiciones;
        this.recorridos = recorridos;
        this.velocidadTipicaKmh = velocidadTipicaKmh;
        this.maxDesvioM = maxDesvioM;
        this.umbralLargaEsperaSeg = umbralLargaEsperaSeg;
    }

    public EtaResponse eta(int rutaId, Sentido sentido, double latParada, double lonParada) {
        Optional<Recorrido> rec = recorridos.de(rutaId, sentido);
        if (rec.isEmpty()) {
            return new EtaResponse(rutaId, sentido, "Trazado de la ruta no disponible por ahora", List.of());
        }
        Recorrido r = rec.get();
        double posParada = r.proyectar(latParada, lonParada).metrosDesdeInicio();

        List<Llegada> llegadas = posiciones.enVivo(rutaId, sentido).stream()
                .map(m -> {
                    var p = r.proyectar(m.lat(), m.lon());
                    if (p.distanciaALaRutaM() > maxDesvioM) return null;        // fuera de la ruta: no es confiable
                    double falta = posParada - p.metrosDesdeInicio();
                    if (falta < -30) return null;                               // ya paso el paradero
                    double v = m.velocidadKmh() >= 5 ? m.velocidadKmh() : velocidadTipicaKmh;
                    long seg = Math.round(Math.max(0, falta) / (v / 3.6));
                    return new Llegada(m.placa(), Math.max(0, falta), seg, m.velocidadKmh(), m.senalHaceSeg());
                })
                .filter(l -> l != null)
                .sorted(Comparator.comparingLong(Llegada::llegaEnSeg))
                .toList();

        String mensaje;
        if (llegadas.isEmpty()) {
            mensaje = "No hay micros en camino hacia este paradero; no esperes esta ruta por ahora";
        } else if (llegadas.get(0).llegaEnSeg() > umbralLargaEsperaSeg) {
            mensaje = "La proxima micro llega en mas de " + (umbralLargaEsperaSeg / 60) + " min";
        } else {
            mensaje = "Proxima micro en " + Math.max(1, Math.round(llegadas.get(0).llegaEnSeg() / 60.0)) + " min";
        }
        return new EtaResponse(rutaId, sentido, mensaje, llegadas);
    }
}
