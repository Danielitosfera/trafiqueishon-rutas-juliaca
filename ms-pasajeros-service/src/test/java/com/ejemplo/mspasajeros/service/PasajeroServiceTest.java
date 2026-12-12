package com.ejemplo.mspasajeros.service;

import com.ejemplo.mspasajeros.documento.Pasajero;
import com.ejemplo.mspasajeros.dto.Dtos.AltaRequest;
import com.ejemplo.mspasajeros.dto.Dtos.ViajeRequest;
import com.ejemplo.mspasajeros.repository.PasajeroRepository;
import com.ejemplo.mspasajeros.repository.ViajeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasajeroServiceTest {

    @Mock PasajeroRepository pasajeros;
    @Mock ViajeRepository viajes;
    PasajeroService service;

    @BeforeEach
    void preparar() {
        service = new PasajeroService(pasajeros, viajes);
    }

    private static Pasajero pasajero(String id, boolean historial) {
        Pasajero p = new Pasajero();
        p.setId(id);
        p.setAlias("cholo");
        p.setGuardarHistorial(historial);
        return p;
    }

    @Test
    void sinHistorialActivadoNoGuardaViajes() {
        when(pasajeros.findById("1")).thenReturn(Optional.of(pasajero("1", false)));
        assertThat(service.registrarViaje("1", new ViajeRequest(4, 1))).isFalse();
        verify(viajes, never()).save(any());
    }

    @Test
    void conHistorialActivadoGuardaElViaje() {
        when(pasajeros.findById("1")).thenReturn(Optional.of(pasajero("1", true)));
        assertThat(service.registrarViaje("1", new ViajeRequest(4, 1))).isTrue();
        verify(viajes).save(any());
    }

    @Test
    void desactivarElHistorialBorraLoGuardado() {
        when(pasajeros.findById("1")).thenReturn(Optional.of(pasajero("1", true)));
        when(pasajeros.save(any(Pasajero.class))).thenAnswer(i -> i.getArgument(0));
        service.historial("1", false);
        verify(viajes).deleteByPasajeroId("1");
    }

    @Test
    void iniciarSesionDeNuevoConElMismoSubNoDuplicaLaCuenta() {
        Pasajero existente = pasajero("9", false);
        when(pasajeros.findBySubProveedor("sub-1")).thenReturn(Optional.of(existente));
        assertThat(service.alta(new AltaRequest("otro_alias", "google", "sub-1"))).isSameAs(existente);
        verify(pasajeros, never()).save(any());
    }

    @Test
    void rechazaAliasRepetido() {
        when(pasajeros.existsByAlias("cholo")).thenReturn(true);
        assertThatThrownBy(() -> service.alta(new AltaRequest("cholo", null, null)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void googleExigeElIdentificadorDelProveedor() {
        assertThatThrownBy(() -> service.alta(new AltaRequest("cholo", "google", null)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void eliminarCuentaBorraTambienElHistorial() {
        when(pasajeros.findById("1")).thenReturn(Optional.of(pasajero("1", true)));
        service.eliminar("1");
        verify(viajes).deleteByPasajeroId("1");
        verify(pasajeros).deleteById("1");
    }
}
