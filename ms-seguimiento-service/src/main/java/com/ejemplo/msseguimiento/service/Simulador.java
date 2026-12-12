package com.ejemplo.msseguimiento.service;

import com.ejemplo.msseguimiento.dto.Dtos.*;
import com.ejemplo.msseguimiento.feign.RutaFeign;
import com.ejemplo.msseguimiento.geo.Recorrido;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.List;

/**
 * SOLO DEMOSTRACION: sin choferes reales, mueve micros virtuales por el trazado de cada ruta (2 por sentido,
 * desfasadas) y las publica como si fueran GPS. Se activa con trafiqueishon.simulacion.enabled=true y
 * NO debe estar activo en produccion.
 */
@Component
@ConditionalOnProperty(name = "trafiqueishon.simulacion.enabled", havingValue = "true")
public class Simulador {

    private static final Logger log = LoggerFactory.getLogger(Simulador.class);

    private static final class Bus {
        final String placa; final int rutaId; final Sentido sentido; double metros; final double velKmh;
        Bus(String placa, int rutaId, Sentido sentido, double metros, double velKmh) {
            this.placa = placa; this.rutaId = rutaId; this.sentido = sentido; this.metros = metros; this.velKmh = velKmh;
        }
    }

    private final RutaFeign rutas;
    private final RecorridoCache recorridos;
    private final PosicionService posiciones;
    private final long periodoSeg;
    private final List<Bus> buses = new ArrayList<>();
    private boolean iniciado;

    public Simulador(RutaFeign rutas, RecorridoCache recorridos, PosicionService posiciones,
                     @Value("${trafiqueishon.simulacion.periodo-seg:3}") long periodoSeg) {
        this.rutas = rutas;
        this.recorridos = recorridos;
        this.posiciones = posiciones;
        this.periodoSeg = periodoSeg;
    }

    @Scheduled(fixedRateString = "${trafiqueishon.simulacion.periodo-seg:3}000")
    public void avanzar() {
        if (!iniciado && !crearBuses()) return;     // ms-rutas-service aun no responde: reintenta en el proximo ciclo
        for (Bus b : buses) {
            var rec = recorridos.de(b.rutaId, b.sentido);
            if (rec.isEmpty()) continue;
            Recorrido r = rec.get();
            b.metros = (b.metros + b.velKmh / 3.6 * periodoSeg) % r.longitudM();
            double[] p = r.puntoEn(b.metros);
            posiciones.registrar(new PosicionRequest(b.placa, b.rutaId, b.sentido, p[0], p[1], b.velKmh));
        }
    }

    private boolean crearBuses() {
        List<RutaDto> lista = rutas.listar();
        if (lista.isEmpty()) return false;
        for (RutaDto ruta : lista) {
            for (Sentido s : Sentido.values()) {
                var rec = recorridos.de(ruta.id(), s);
                if (rec.isEmpty()) continue;
                double largo = rec.get().longitudM();
                for (int i = 0; i < 2; i++) {
                    buses.add(new Bus("SIM-" + ruta.codigo() + (s == Sentido.IDA ? "I" : "V") + (i + 1),
                            ruta.id(), s, largo * (i * 0.5 + 0.1), 16 + 4 * i));
                }
            }
        }
        iniciado = !buses.isEmpty();
        if (iniciado) log.warn("SIMULACION ACTIVA: {} micros virtuales (solo demostracion)", buses.size());
        return iniciado;
    }
}
