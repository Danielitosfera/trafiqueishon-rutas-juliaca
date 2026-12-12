package com.ejemplo.msflota.service;

import com.ejemplo.msflota.dto.Requests.AsignacionRequest;
import com.ejemplo.msflota.dto.Requests.MicroRequest;
import com.ejemplo.msflota.dto.RutaDto;
import com.ejemplo.msflota.entity.*;
import com.ejemplo.msflota.feign.RutaFeign;
import com.ejemplo.msflota.feign.RutaFeignFallbackFactory;
import com.ejemplo.msflota.repository.*;
import com.ejemplo.msflota.service.impl.FlotaServiceImpl;
import feign.FeignException;
import feign.Request;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FlotaServiceImplTest {

    @Mock EmpresaRepository empresas;
    @Mock ChoferRepository choferes;
    @Mock MicroRepository micros;
    @Mock AsignacionRepository asignaciones;
    @Mock RutaFeign rutaFeign;

    FlotaServiceImpl service;

    @BeforeEach
    void preparar() {
        service = new FlotaServiceImpl(empresas, choferes, micros, asignaciones, rutaFeign);
    }

    private static Empresa empresa(int id) {
        Empresa e = new Empresa();
        e.setId(id);
        e.setNombre("Empresa " + id);
        return e;
    }

    @Test
    void noPermiteAsignarChoferDeOtraEmpresa() {
        Micro m = new Micro();
        m.setId(1);
        m.setEmpresa(empresa(1));
        Chofer c = new Chofer();
        c.setId(2);
        c.setEmpresa(empresa(2));
        when(micros.findById(1)).thenReturn(Optional.of(m));
        when(choferes.findById(2)).thenReturn(Optional.of(c));

        assertThatThrownBy(() -> service.guardarAsignacion(new AsignacionRequest(1, 2, LocalDate.now(), Turno.TARDE)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("misma empresa");
        verify(asignaciones, never()).save(any());
    }

    @Test
    void rechazaMicroConRutaInexistente() {
        when(micros.existsByPlaca("V2A-123")).thenReturn(false);
        when(rutaFeign.buscarPorId(99)).thenReturn(null);   // el fallback devuelve null ante un 404

        assertThatThrownBy(() -> service.guardarMicro(new MicroRequest("V2A-123", 1, 30, null, 99)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("99");
        verify(micros, never()).save(any());
    }

    @Test
    void rechazaPlacaDuplicada() {
        when(micros.existsByPlaca("V2A-123")).thenReturn(true);

        assertThatThrownBy(() -> service.guardarMicro(new MicroRequest("V2A-123", 1, 30, null, null)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("placa");
    }

    @Test
    void guardaMicroEnMayusculasYConEstadoOperativoPorDefecto() {
        when(micros.existsByPlaca("v2a-123")).thenReturn(false);
        when(empresas.findById(1)).thenReturn(Optional.of(empresa(1)));
        when(micros.save(any(Micro.class))).thenAnswer(i -> i.getArgument(0));

        var r = service.guardarMicro(new MicroRequest("v2a-123", 1, 30, null, null));

        assertThat(r.placa()).isEqualTo("V2A-123");
        assertThat(r.estado()).isEqualTo(EstadoMicro.OPERATIVO);
        assertThat(r.ruta()).isNull();
    }

    @Test
    void noEliminaEmpresaConMicros() {
        when(empresas.findById(1)).thenReturn(Optional.of(empresa(1)));
        when(micros.findByEmpresaId(1)).thenReturn(java.util.List.of(new Micro()));

        assertThatThrownBy(() -> service.eliminarEmpresa(1)).isInstanceOf(IllegalArgumentException.class);
        verify(empresas, never()).deleteById(any());
    }

    @Test
    void fallbackDistingue404DeServicioCaido() {
        var fabrica = new RutaFeignFallbackFactory();
        Request req = Request.create(Request.HttpMethod.GET, "/ruta/5", new HashMap<>(), null, null, null);

        RutaDto noExiste = fabrica.create(new FeignException.NotFound("no existe", req, null, null)).buscarPorId(5);
        RutaDto caido = fabrica.create(new RuntimeException("conexion rechazada")).buscarPorId(5);

        assertThat(noExiste).isNull();
        assertThat(caido.getNombre()).isEqualTo(RutaFeignFallbackFactory.NO_DISPONIBLE);
        assertThat(caido.getId()).isEqualTo(5);
    }
}
