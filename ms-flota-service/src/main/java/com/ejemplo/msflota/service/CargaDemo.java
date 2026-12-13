package com.ejemplo.msflota.service;

import com.ejemplo.msflota.entity.*;
import com.ejemplo.msflota.repository.EmpresaRepository;
import com.ejemplo.msflota.repository.MicroRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import org.springframework.transaction.annotation.Transactional;
import java.util.List;

/**
 * Solo demostracion: registra las micros virtuales que mueve el simulador de ms-seguimiento-service (placas SIM-...)
 * con tres cooperativas de ejemplo y distintas pinturas, para ver el personalizador en el mapa.
 * Se activa con {@code trafiqueishon.demo.micros-simulacion=true} y solo si aún no se cargaron.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "trafiqueishon.demo.micros-simulacion", havingValue = "true")
public class CargaDemo implements CommandLineRunner {

    private final EmpresaRepository empresas;
    private final MicroRepository micros;

    private record Estilo(String nombre, String ruc, TipoVehiculo tipo, Pintura pintura, String color, String franja,
                          String cartel) { }

    private static final List<Estilo> ESTILOS = List.of(
            new Estilo("Demo Cooperativa Juliaca Express", "20100000001", TipoVehiculo.BUS, Pintura.FRANJA, "#f5f5f5", "#e63946", "JULIACA"),
            new Estilo("Demo Transportes Los Andes", "20100000002", TipoVehiculo.CUSTER, Pintura.DOS_TONOS, "#1d3557", "#f1c40f", "CERCADO"),
            new Estilo("Demo Transportes Santa Rosa", "20100000003", TipoVehiculo.COMBI, Pintura.COMPLETO, "#2a9d8f", null, "CENTRO"));

    @Override
    @Transactional
    public void run(String... args) {
        if (micros.existsByPlaca("SIM-L1I1")) return;
        List<Empresa> creadas = ESTILOS.stream().map(e -> empresas.findByRuc(e.ruc()).orElseGet(() -> {
            Empresa x = new Empresa();
            x.setNombre(e.nombre());
            x.setRuc(e.ruc());
            return empresas.save(x);
        })).toList();
        int n = 0;
        for (int linea = 1; linea <= 8; linea++) {
            for (String sentido : new String[] {"I", "V"}) {
                for (int i = 1; i <= 2; i++) {
                    Estilo e = ESTILOS.get(n % ESTILOS.size());
                    Micro m = new Micro();
                    m.setPlaca("SIM-L" + linea + sentido + i);
                    m.setEmpresa(creadas.get(n % ESTILOS.size()));
                    m.setCapacidad(e.tipo() == TipoVehiculo.COMBI ? 15 : e.tipo() == TipoVehiculo.CUSTER ? 28 : 45);
                    m.setTipo(e.tipo());
                    m.setPintura(e.pintura());
                    m.setColorCarroceria(e.color());
                    m.setColorFranja(e.franja());
                    m.setCartel(e.cartel());
                    micros.save(m);
                    n++;
                }
            }
        }
        log.warn("DEMO: {} micros virtuales registradas con 3 empresas de ejemplo", n);
    }
}
