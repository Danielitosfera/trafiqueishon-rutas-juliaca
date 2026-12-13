package com.ejemplo.msflota.service.impl;

import com.ejemplo.msflota.dto.Requests.*;
import com.ejemplo.msflota.dto.Responses.*;
import com.ejemplo.msflota.dto.RutaDto;
import com.ejemplo.msflota.entity.*;
import com.ejemplo.msflota.feign.RutaFeign;
import com.ejemplo.msflota.repository.*;
import com.ejemplo.msflota.service.FlotaService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FlotaServiceImpl implements FlotaService {

    private final EmpresaRepository empresas;
    private final ChoferRepository choferes;
    private final MicroRepository micros;
    private final AsignacionRepository asignaciones;
    private final RutaFeign rutaFeign;

    // ---------- Empresa ----------
    @Override
    public List<Empresa> empresas() {
        return empresas.findAll();
    }

    @Override
    public Empresa empresa(Integer id) {
        return empresas.findById(id).orElseThrow(() -> new EntityNotFoundException("Empresa " + id + " no existe"));
    }

    @Override
    @Transactional
    public Empresa guardarEmpresa(EmpresaRequest r) {
        if (empresas.existsByRuc(r.ruc())) throw new IllegalArgumentException("Ya existe una empresa con el RUC " + r.ruc());
        return empresas.save(aplicar(new Empresa(), r));
    }

    @Override
    @Transactional
    public Empresa actualizarEmpresa(Integer id, EmpresaRequest r) {
        return empresas.save(aplicar(empresa(id), r));
    }

    @Override
    @Transactional
    public void eliminarEmpresa(Integer id) {
        empresa(id);
        if (!micros.findByEmpresaId(id).isEmpty() || !choferes.findByEmpresaId(id).isEmpty()) {
            throw new IllegalArgumentException("La empresa tiene micros o choferes; elimínalos o reasígnalos primero");
        }
        empresas.deleteById(id);
    }

    // ---------- Chofer ----------
    @Override
    public List<ChoferResponse> choferes(Integer empresaId) {
        var lista = empresaId == null ? choferes.findAll() : choferes.findByEmpresaId(empresaId);
        return lista.stream().map(ChoferResponse::de).toList();
    }

    @Override
    public ChoferResponse chofer(Integer id) {
        return ChoferResponse.de(buscarChofer(id));
    }

    @Override
    @Transactional
    public ChoferResponse guardarChofer(ChoferRequest r) {
        return ChoferResponse.de(choferes.save(aplicar(new Chofer(), r)));
    }

    @Override
    @Transactional
    public ChoferResponse actualizarChofer(Integer id, ChoferRequest r) {
        return ChoferResponse.de(choferes.save(aplicar(buscarChofer(id), r)));
    }

    @Override
    @Transactional
    public void eliminarChofer(Integer id) {
        buscarChofer(id);
        choferes.deleteById(id);
    }

    // ---------- Micro ----------
    @Override
    public List<MicroResponse> micros(Integer empresaId, Integer rutaId) {
        List<Micro> lista = rutaId != null ? micros.findByRutaId(rutaId)
                : empresaId != null ? micros.findByEmpresaId(empresaId) : micros.findAll();
        return lista.stream().map(this::conRuta).toList();
    }

    @Override
    public java.util.Map<String, com.ejemplo.msflota.dto.Responses.Apariencia> apariencias() {
        return micros.findAll().stream().collect(java.util.stream.Collectors.toMap(
                Micro::getPlaca, Apariencia::de, (a, b) -> a));
    }

    @Override
    public MicroResponse micro(Integer id) {
        return conRuta(buscarMicro(id));
    }

    @Override
    @Transactional
    public MicroResponse guardarMicro(MicroRequest r) {
        if (micros.existsByPlaca(r.placa())) throw new IllegalArgumentException("Ya existe una micro con la placa " + r.placa());
        validarRuta(r.rutaId());
        return conRuta(micros.save(aplicar(new Micro(), r)));
    }

    @Override
    @Transactional
    public MicroResponse actualizarMicro(Integer id, MicroRequest r) {
        Micro m = buscarMicro(id);
        validarRuta(r.rutaId());
        return conRuta(micros.save(aplicar(m, r)));
    }

    @Override
    @Transactional
    public void eliminarMicro(Integer id) {
        buscarMicro(id);
        micros.deleteById(id);
    }

    // ---------- Asignacion ----------
    @Override
    public List<AsignacionResponse> asignaciones(LocalDate fecha) {
        var lista = fecha == null ? asignaciones.findAll() : asignaciones.findByFecha(fecha);
        return lista.stream().map(AsignacionResponse::de).toList();
    }

    @Override
    @Transactional
    public AsignacionResponse guardarAsignacion(AsignacionRequest r) {
        Micro m = buscarMicro(r.microId());
        Chofer c = buscarChofer(r.choferId());
        if (!m.getEmpresa().getId().equals(c.getEmpresa().getId())) {
            throw new IllegalArgumentException("El chofer y la micro deben ser de la misma empresa");
        }
        Asignacion a = new Asignacion();
        a.setMicro(m);
        a.setChofer(c);
        a.setFecha(r.fecha());
        a.setTurno(r.turno());
        return AsignacionResponse.de(asignaciones.save(a));
    }

    @Override
    @Transactional
    public void eliminarAsignacion(Integer id) {
        if (!asignaciones.existsById(id)) throw new EntityNotFoundException("Asignacion " + id + " no existe");
        asignaciones.deleteById(id);
    }

    // ---------- auxiliares ----------
    private Chofer buscarChofer(Integer id) {
        return choferes.findById(id).orElseThrow(() -> new EntityNotFoundException("Chofer " + id + " no existe"));
    }

    private Micro buscarMicro(Integer id) {
        return micros.findById(id).orElseThrow(() -> new EntityNotFoundException("Micro " + id + " no existe"));
    }

    /** La ruta vive en otro microservicio: se valida por Feign (404 = no existe; servicio caido = se acepta). */
    private void validarRuta(Integer rutaId) {
        if (rutaId != null && rutaFeign.buscarPorId(rutaId) == null) {
            throw new IllegalArgumentException("La ruta " + rutaId + " no existe en ms-rutas-service");
        }
    }

    private MicroResponse conRuta(Micro m) {
        RutaDto ruta = m.getRutaId() == null ? null : rutaFeign.buscarPorId(m.getRutaId());
        return MicroResponse.de(m, ruta);
    }

    private static Empresa aplicar(Empresa e, EmpresaRequest r) {
        e.setNombre(r.nombre());
        e.setRuc(r.ruc());
        e.setTelefono(r.telefono());
        e.setActiva(r.activa() == null || r.activa());
        return e;
    }

    private Chofer aplicar(Chofer c, ChoferRequest r) {
        c.setEmpresa(empresa(r.empresaId()));
        c.setCodigo(r.codigo());
        c.setNombre(r.nombre());
        c.setLicencia(r.licencia());
        c.setActivo(r.activo() == null || r.activo());
        return c;
    }

    private Micro aplicar(Micro m, MicroRequest r) {
        m.setPlaca(r.placa().toUpperCase());
        m.setEmpresa(empresa(r.empresaId()));
        m.setCapacidad(r.capacidad());
        m.setEstado(r.estado() == null ? EstadoMicro.OPERATIVO : r.estado());
        m.setRutaId(r.rutaId());
        m.setTipo(r.tipo() == null ? TipoVehiculo.BUS : r.tipo());
        m.setPintura(r.pintura() == null ? Pintura.COMPLETO : r.pintura());
        m.setColorCarroceria(r.colorCarroceria());
        m.setColorFranja(r.colorFranja());
        m.setCartel(r.cartel() == null || r.cartel().isBlank() ? null : r.cartel().trim().toUpperCase());
        m.setNumeroLinea(r.numeroLinea() == null || r.numeroLinea().isBlank() ? null : r.numeroLinea().trim().toUpperCase());
        return m;
    }
}
