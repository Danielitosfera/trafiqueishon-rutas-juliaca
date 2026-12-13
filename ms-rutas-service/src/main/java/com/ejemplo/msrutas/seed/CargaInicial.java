package com.ejemplo.msrutas.seed;

import com.ejemplo.msrutas.entity.*;
import com.ejemplo.msrutas.geo.Geometrias;
import com.ejemplo.msrutas.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Carga las lineas de ejemplo de Juliaca (generadas por TrafiTrack desde OpenStreetMap) si la base esta vacia.
 * La VUELTA es el mismo camino en sentido contrario: se puede reemplazar con PUT /ruta/{id}/trazado.
 * Se desactiva con trafiqueishon.seed.enabled=false.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(
        name = "trafiqueishon.seed.enabled", havingValue = "true", matchIfMissing = true)
public class CargaInicial implements ApplicationRunner {

    private static final String[] COLORES = {"#e11d48", "#059669", "#2563eb", "#d97706",
            "#7c3aed", "#0891b2", "#db2777", "#65a30d"};   // paleta de TrafiTrack: se lee con texto blanco

    private final RutaRepository rutas;
    private final ParaderoRepository paraderos;
    private final RutaParaderoRepository rutaParaderos;
    private final TrazadoRepository trazados;
    private final ObjectMapper json;

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        if (rutas.count() > 0) return;
        JsonNode lineas;
        try (InputStream in = new ClassPathResource("seed/lineas.json").getInputStream()) {
            lineas = json.readTree(in);
        }
        int n = 0;
        for (JsonNode l : lineas) {
            Ruta r = new Ruta();
            r.setCodigo("L" + l.get("id").asText());
            r.setNombre(l.get("nombre").asText());
            r.setColor(COLORES[n++ % COLORES.length]);
            r = rutas.save(r);

            List<Paradero> idaParadas = new ArrayList<>();
            for (JsonNode p : l.get("paradas")) idaParadas.add(paradero(p));
            guardarParadas(r, Sentido.IDA, idaParadas);
            List<Paradero> vuelta = new ArrayList<>(idaParadas);
            java.util.Collections.reverse(vuelta);
            guardarParadas(r, Sentido.VUELTA, vuelta);

            List<double[]> ida = new ArrayList<>();
            for (JsonNode pt : l.get("trazado")) ida.add(new double[]{pt.get(0).asDouble(), pt.get(1).asDouble()});
            guardarTrazado(r, Sentido.IDA, ida);
            guardarTrazado(r, Sentido.VUELTA, Geometrias.invertir(ida));
        }
        log.info("Carga inicial: {} rutas, {} paraderos", rutas.count(), paraderos.count());
    }

    private Paradero paradero(JsonNode p) {
        String idExterno = p.get("id").asText();
        return paraderos.findByIdExterno(idExterno).orElseGet(() -> {
            Paradero x = new Paradero();
            x.setIdExterno(idExterno);
            x.setNombre(p.get("nombre").asText());
            x.setTipo(p.path("tipo").asText(null));
            x.setUbicacion(Geometrias.punto(p.get("lat").asDouble(), p.get("lon").asDouble()));
            return paraderos.save(x);
        });
    }

    private void guardarParadas(Ruta r, Sentido s, List<Paradero> lista) {
        int orden = 1;
        for (Paradero p : lista) {
            RutaParadero rp = new RutaParadero();
            rp.setRuta(r);
            rp.setParadero(p);
            rp.setSentido(s);
            rp.setOrden(orden++);
            rutaParaderos.save(rp);
        }
    }

    private void guardarTrazado(Ruta r, Sentido s, List<double[]> puntos) {
        Trazado t = new Trazado();
        t.setRuta(r);
        t.setSentido(s);
        t.setGeometria(Geometrias.linea(puntos));
        trazados.save(t);
    }
}
