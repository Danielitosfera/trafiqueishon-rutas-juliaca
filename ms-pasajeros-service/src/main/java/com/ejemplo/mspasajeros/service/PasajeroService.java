package com.ejemplo.mspasajeros.service;

import com.ejemplo.mspasajeros.documento.Pasajero;
import com.ejemplo.mspasajeros.documento.Pasajero.Favorito;
import com.ejemplo.mspasajeros.documento.Viaje;
import com.ejemplo.mspasajeros.dto.Dtos.*;
import com.ejemplo.mspasajeros.repository.PasajeroRepository;
import com.ejemplo.mspasajeros.repository.ViajeRepository;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class PasajeroService {

    private final PasajeroRepository pasajeros;
    private final ViajeRepository viajes;

    public PasajeroService(PasajeroRepository pasajeros, ViajeRepository viajes) {
        this.pasajeros = pasajeros;
        this.viajes = viajes;
    }

    /** Si ya existe un pasajero con ese sub del proveedor, lo devuelve (iniciar sesion de nuevo no duplica). */
    public Pasajero alta(AltaRequest r) {
        String proveedor = r.proveedor() == null ? "anonimo" : r.proveedor();
        if ("google".equals(proveedor) && (r.subProveedor() == null || r.subProveedor().isBlank())) {
            throw new IllegalArgumentException("Con Google se necesita el identificador del proveedor");
        }
        if (r.subProveedor() != null && !r.subProveedor().isBlank()) {
            var existente = pasajeros.findBySubProveedor(r.subProveedor());
            if (existente.isPresent()) return existente.get();
        }
        if (pasajeros.existsByAlias(r.alias())) throw new IllegalArgumentException("El alias " + r.alias() + " ya esta en uso");
        Pasajero p = new Pasajero();
        p.setAlias(r.alias());
        p.setProveedor(proveedor);
        p.setSubProveedor(r.subProveedor() == null || r.subProveedor().isBlank() ? null : r.subProveedor());
        return pasajeros.save(p);
    }

    public Pasajero buscar(String id) {
        return pasajeros.findById(id).orElseThrow(() -> new NoSuchElementException("Pasajero " + id + " no existe"));
    }

    public Pasajero cambiarAlias(String id, String alias) {
        Pasajero p = buscar(id);
        if (!p.getAlias().equals(alias) && pasajeros.existsByAlias(alias)) {
            throw new IllegalArgumentException("El alias " + alias + " ya esta en uso");
        }
        p.setAlias(alias);
        return pasajeros.save(p);
    }

    public Pasajero agregarFavorito(String id, FavoritoRequest f) {
        Pasajero p = buscar(id);
        p.getFavoritos().removeIf(x -> x.rutaId().equals(f.rutaId()) && x.paraderoId().equals(f.paraderoId()));
        p.getFavoritos().add(new Favorito(f.rutaId(), f.paraderoId(), f.etiqueta()));
        return pasajeros.save(p);
    }

    public Pasajero quitarFavorito(String id, int rutaId, int paraderoId) {
        Pasajero p = buscar(id);
        p.getFavoritos().removeIf(x -> x.rutaId() == rutaId && x.paraderoId() == paraderoId);
        return pasajeros.save(p);
    }

    public Pasajero historial(String id, boolean guardar) {
        Pasajero p = buscar(id);
        p.setGuardarHistorial(guardar);
        if (!guardar) viajes.deleteByPasajeroId(id);     // al desactivarlo se borra lo ya guardado
        return pasajeros.save(p);
    }

    /** Solo se registra si el pasajero activo el historial; si no, no se guarda nada. */
    public boolean registrarViaje(String id, ViajeRequest r) {
        Pasajero p = buscar(id);
        if (!p.isGuardarHistorial()) return false;
        Viaje v = new Viaje();
        v.setPasajeroId(id);
        v.setRutaId(r.rutaId());
        v.setParaderoId(r.paraderoId());
        viajes.save(v);
        return true;
    }

    public List<Viaje> viajes(String id) {
        buscar(id);
        return viajes.findByPasajeroIdOrderByFechaDesc(id);
    }

    /** Derecho a borrar la cuenta: elimina el perfil y todo su historial. */
    public void eliminar(String id) {
        buscar(id);
        viajes.deleteByPasajeroId(id);
        pasajeros.deleteById(id);
    }
}
