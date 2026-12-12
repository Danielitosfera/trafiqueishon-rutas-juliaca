package com.ejemplo.msseguimiento.service;

import com.ejemplo.msseguimiento.dto.Dtos.EtaResponse;
import com.ejemplo.msseguimiento.dto.Dtos.MicroEnVivo;
import com.ejemplo.msseguimiento.dto.Dtos.Sentido;
import com.ejemplo.msseguimiento.geo.Recorrido;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EtaServiceTest {

    private static final double LAT0 = -15.49, LON = -70.12, M = 1.0 / 111_320.0;   // 1 metro en grados de latitud

    @Mock PosicionService posiciones;
    @Mock RecorridoCache recorridos;
    EtaService eta;

    /** Ruta recta de 5 km hacia el norte; el paradero esta en el km 3. */
    @BeforeEach
    void preparar() {
        eta = new EtaService(posiciones, recorridos, 18, 80, 1200);
        lenient().when(recorridos.de(1, Sentido.IDA)).thenReturn(Optional.of(new Recorrido(
                List.of(new double[]{LAT0, LON}, new double[]{LAT0 + 5000 * M, LON}))));
    }

    private static MicroEnVivo micro(String placa, double metrosAlNorte, double desvioLon, double vel) {
        return new MicroEnVivo(placa, 1, Sentido.IDA, LAT0 + metrosAlNorte * M, LON + desvioLon, vel, 2, null);
    }

    private EtaResponse consultar() {
        return eta.eta(1, Sentido.IDA, LAT0 + 3000 * M, LON);
    }

    @Test
    void calculaElTiempoPorLaDistanciaRestanteYLaVelocidad() {
        when(posiciones.enVivo(1, Sentido.IDA)).thenReturn(List.of(micro("A", 2000, 0, 36)));   // 1 km a 36 km/h = 100 s... falta 1000 m
        var r = consultar();
        assertThat(r.llegadas()).hasSize(1);
        assertThat(r.llegadas().get(0).distanciaM()).isCloseTo(1000, within(5.0));
        assertThat(r.llegadas().get(0).llegaEnSeg()).isCloseTo(100, within(2L));
    }

    @Test
    void ignoraLasMicrosQueYaPasaronElParadero() {
        when(posiciones.enVivo(1, Sentido.IDA)).thenReturn(List.of(micro("PASO", 3500, 0, 30), micro("VIENE", 1000, 0, 30)));
        var r = consultar();
        assertThat(r.llegadas()).extracting("placa").containsExactly("VIENE");
    }

    @Test
    void ignoraLasMicrosFueraDeLaRuta() {
        double lejos = 0.002;   // ~200 m al este del trazado
        when(posiciones.enVivo(1, Sentido.IDA)).thenReturn(List.of(micro("DESVIADA", 2000, lejos, 30)));
        var r = consultar();
        assertThat(r.llegadas()).isEmpty();
        assertThat(r.mensaje()).contains("No hay micros en camino");
    }

    @Test
    void ordenaPorTiempoDeLlegada() {
        when(posiciones.enVivo(1, Sentido.IDA)).thenReturn(List.of(micro("LEJOS", 500, 0, 30), micro("CERCA", 2500, 0, 30)));
        assertThat(consultar().llegadas()).extracting("placa").containsExactly("CERCA", "LEJOS");
    }

    @Test
    void siEstaCasiDetenidaUsaLaVelocidadTipica() {
        when(posiciones.enVivo(1, Sentido.IDA)).thenReturn(List.of(micro("PARADA", 2000, 0, 0)));   // 1000 m / 18 km/h = 200 s
        assertThat(consultar().llegadas().get(0).llegaEnSeg()).isCloseTo(200, within(3L));
    }

    @Test
    void avisaCuandoLaEsperaEsMuyLarga() {
        when(posiciones.enVivo(1, Sentido.IDA)).thenReturn(List.of(micro("LENTA", 0, 0, 5)));   // 3000 m a 5 km/h = 36 min
        assertThat(consultar().mensaje()).contains("mas de 20 min");
    }

    @Test
    void sinTrazadoRespondeQueNoEstaDisponible() {
        when(recorridos.de(2, Sentido.IDA)).thenReturn(Optional.empty());
        var r = eta.eta(2, Sentido.IDA, LAT0, LON);
        assertThat(r.llegadas()).isEmpty();
        assertThat(r.mensaje()).contains("no disponible");
    }
}
