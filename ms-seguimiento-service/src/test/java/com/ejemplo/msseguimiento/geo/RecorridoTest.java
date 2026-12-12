package com.ejemplo.msseguimiento.geo;

import org.junit.jupiter.api.Test;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

class RecorridoTest {

    // Recorrido en "L": 1 km hacia el norte y luego ~1 km hacia el este (a la latitud de Juliaca).
    private static final double LAT0 = -15.49, LON0 = -70.12;
    private static final double GRADO_LAT = 111_320.0;

    private Recorrido enL() {
        double lat1 = LAT0 + 1000 / GRADO_LAT;
        double lon1 = LON0 + 1000 / (GRADO_LAT * Math.cos(Math.toRadians(LAT0)));
        return new Recorrido(List.of(new double[]{LAT0, LON0}, new double[]{lat1, LON0}, new double[]{lat1, lon1}));
    }

    @Test
    void longitudSumaLosTramos() {
        assertThat(enL().longitudM()).isCloseTo(2000, within(5.0));
    }

    @Test
    void proyectaUnPuntoSobreElPrimerTramo() {
        var p = enL().proyectar(LAT0 + 400 / GRADO_LAT, LON0);
        assertThat(p.metrosDesdeInicio()).isCloseTo(400, within(2.0));
        assertThat(p.distanciaALaRutaM()).isLessThan(1);
    }

    @Test
    void midePorLaRutaNoEnLineaRecta() {
        Recorrido r = enL();
        double lat1 = LAT0 + 1000 / GRADO_LAT;
        double lon1 = LON0 + 1000 / (GRADO_LAT * Math.cos(Math.toRadians(LAT0)));
        // el inicio y el final estan a ~1414 m en linea recta pero a 2000 m por la ruta
        assertThat(r.proyectar(lat1, lon1).metrosDesdeInicio() - r.proyectar(LAT0, LON0).metrosDesdeInicio())
                .isCloseTo(2000, within(5.0));
    }

    @Test
    void puntoFueraDeLaRutaTieneDistanciaGrande() {
        var p = enL().proyectar(LAT0 + 500 / GRADO_LAT, LON0 - 300 / (GRADO_LAT * Math.cos(Math.toRadians(LAT0))));
        assertThat(p.distanciaALaRutaM()).isCloseTo(300, within(3.0));
    }

    @Test
    void puntoEnDevuelveLaPosicionYSeLimitaALosExtremos() {
        Recorrido r = enL();
        double[] a = r.puntoEn(500);
        assertThat(a[0]).isCloseTo(LAT0 + 500 / GRADO_LAT, within(1e-6));
        assertThat(a[1]).isCloseTo(LON0, within(1e-6));
        assertThat(r.puntoEn(-10)[0]).isCloseTo(LAT0, within(1e-9));
        assertThat(r.puntoEn(1e9)[0]).isCloseTo(LAT0 + 1000 / GRADO_LAT, within(1e-6));
    }

    @Test
    void exigeAlMenosDosPuntos() {
        assertThatThrownBy(() -> new Recorrido(List.of(new double[]{0, 0}))).isInstanceOf(IllegalArgumentException.class);
    }
}
