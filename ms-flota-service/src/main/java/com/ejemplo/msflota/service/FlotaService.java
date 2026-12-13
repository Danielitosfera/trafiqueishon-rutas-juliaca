package com.ejemplo.msflota.service;

import com.ejemplo.msflota.dto.Requests.*;
import com.ejemplo.msflota.dto.Responses.*;
import com.ejemplo.msflota.entity.Empresa;
import java.time.LocalDate;
import java.util.List;

public interface FlotaService {
    List<Empresa> empresas();
    Empresa empresa(Integer id);
    Empresa guardarEmpresa(EmpresaRequest r);
    Empresa actualizarEmpresa(Integer id, EmpresaRequest r);
    void eliminarEmpresa(Integer id);

    List<ChoferResponse> choferes(Integer empresaId);
    ChoferResponse chofer(Integer id);
    ChoferResponse guardarChofer(ChoferRequest r);
    ChoferResponse actualizarChofer(Integer id, ChoferRequest r);
    void eliminarChofer(Integer id);

    List<MicroResponse> micros(Integer empresaId, Integer rutaId);
    MicroResponse micro(Integer id);
    /** Apariencia de todas las micros por placa (para el mapa); liviano y cacheable. */
    java.util.Map<String, com.ejemplo.msflota.dto.Responses.Apariencia> apariencias();
    MicroResponse guardarMicro(MicroRequest r);
    MicroResponse actualizarMicro(Integer id, MicroRequest r);
    void eliminarMicro(Integer id);

    List<AsignacionResponse> asignaciones(LocalDate fecha);
    AsignacionResponse guardarAsignacion(AsignacionRequest r);
    void eliminarAsignacion(Integer id);
}
