package com.ejemplo.msrutas.geo;

import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.LineString;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class GeometriasTest {

    @Test
    void puntoGuardaLongitudComoXyLatitudComoY() {
        var p = Geometrias.punto(-15.4897, -70.1195);
        assertThat(p.getX()).isEqualTo(-70.1195);
        assertThat(p.getY()).isEqualTo(-15.4897);
        assertThat(p.getSRID()).isEqualTo(Geometrias.SRID);
    }

    @Test
    void ida_y_vuelta_son_inversas() {
        List<double[]> ida = List.of(new double[]{-15.0, -70.0}, new double[]{-15.1, -70.1}, new double[]{-15.2, -70.3});
        LineString linea = Geometrias.linea(ida);

        List<double[]> vuelta = Geometrias.invertir(Geometrias.aLatLon(linea, 0));

        assertThat(vuelta.get(0)).containsExactly(-15.2, -70.3);
        assertThat(vuelta.get(2)).containsExactly(-15.0, -70.0);
    }

    @Test
    void simplificarReduceLosPuntosSinPerderLosExtremos() {
        List<double[]> casiRecta = new ArrayList<>();
        for (int i = 0; i <= 100; i++) casiRecta.add(new double[]{-15.0 - i * 0.001, -70.0 + (i % 2) * 0.000001});
        LineString linea = Geometrias.linea(casiRecta);

        List<double[]> simple = Geometrias.aLatLon(linea, 0.0001);

        assertThat(simple.size()).isLessThan(10);
        assertThat(simple.get(0)).containsExactly(casiRecta.get(0));
        assertThat(simple.get(simple.size() - 1)).containsExactly(casiRecta.get(100));
    }

    @Test
    void sinToleranciaConservaTodosLosPuntos() {
        List<double[]> puntos = List.of(new double[]{0, 0}, new double[]{1, 1}, new double[]{2, 0});
        assertThat(Geometrias.aLatLon(Geometrias.linea(puntos), 0)).hasSize(3);
    }
}
