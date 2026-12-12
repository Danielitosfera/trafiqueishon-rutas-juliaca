package com.ejemplo.mspasajeros.documento;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

/** Un viaje del pasajero (solo si activo el historial). Se borra solo a los 90 dias (indice TTL). */
@Document("viaje")
public class Viaje {

    @Id
    private String id;

    @Indexed
    private String pasajeroId;

    private Integer rutaId;
    private Integer paraderoId;

    @Indexed(expireAfterSeconds = 7_776_000)   // 90 dias
    private Instant fecha = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getPasajeroId() { return pasajeroId; }
    public void setPasajeroId(String pasajeroId) { this.pasajeroId = pasajeroId; }
    public Integer getRutaId() { return rutaId; }
    public void setRutaId(Integer rutaId) { this.rutaId = rutaId; }
    public Integer getParaderoId() { return paraderoId; }
    public void setParaderoId(Integer paraderoId) { this.paraderoId = paraderoId; }
    public Instant getFecha() { return fecha; }
    public void setFecha(Instant fecha) { this.fecha = fecha; }
}
