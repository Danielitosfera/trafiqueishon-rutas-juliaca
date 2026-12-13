package com.ejemplo.msflota.dto;

import com.ejemplo.msflota.entity.*;
import java.time.LocalDate;

public final class Responses {

    private Responses() { }

    public record ChoferResponse(Integer id, Integer empresaId, String empresa, String codigo, String nombre,
                                 String licencia, boolean activo) {
        public static ChoferResponse de(Chofer c) {
            return new ChoferResponse(c.getId(), c.getEmpresa().getId(), c.getEmpresa().getNombre(), c.getCodigo(),
                    c.getNombre(), c.getLicencia(), c.isActivo());
        }
    }

    /** {@code ruta} se completa con ms-rutas-service (Feign); si ese servicio cae, trae el fallback. */
    public record MicroResponse(Integer id, String placa, Integer empresaId, String empresa, int capacidad,
                                EstadoMicro estado, Integer rutaId, RutaDto ruta, Apariencia apariencia) {
        public static MicroResponse de(Micro m, RutaDto ruta) {
            return new MicroResponse(m.getId(), m.getPlaca(), m.getEmpresa().getId(), m.getEmpresa().getNombre(),
                    m.getCapacidad(), m.getEstado(), m.getRutaId(), ruta, Apariencia.de(m));
        }
    }

    /** Como se ve la micro en el mapa. Nunca es nulo: lo que no se configuro llega con su valor por defecto. */
    public record Apariencia(TipoVehiculo tipo, Pintura pintura, String colorCarroceria, String colorFranja,
                             String cartel, String numeroLinea) {
        public static Apariencia de(Micro m) {
            return new Apariencia(m.getTipo() == null ? TipoVehiculo.BUS : m.getTipo(),
                    m.getPintura() == null ? Pintura.COMPLETO : m.getPintura(),
                    m.getColorCarroceria(), m.getColorFranja(), m.getCartel(), m.getNumeroLinea());
        }
    }

    public record AsignacionResponse(Integer id, Integer microId, String placa, Integer choferId,
                                     String chofer, LocalDate fecha, Turno turno) {
        public static AsignacionResponse de(Asignacion a) {
            return new AsignacionResponse(a.getId(), a.getMicro().getId(), a.getMicro().getPlaca(),
                    a.getChofer().getId(), a.getChofer().getNombre(), a.getFecha(), a.getTurno());
        }
    }
}
