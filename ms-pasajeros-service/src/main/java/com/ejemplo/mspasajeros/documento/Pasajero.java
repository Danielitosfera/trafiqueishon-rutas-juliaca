package com.ejemplo.mspasajeros.documento;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Perfil minimo del pasajero. NO se guarda contrasena (el acceso es con Google), ni nombre real ni correo:
 * solo un alias y el identificador estable del proveedor (el "sub" de Google).
 */
@Document("pasajero")
public class Pasajero {

    @Id
    private String id;

    @Indexed(unique = true)
    private String alias;

    private String proveedor;                 // "google" o "anonimo"

    @Indexed(unique = true, sparse = true)
    private String subProveedor;              // identificador del proveedor; nulo si es anonimo

    private boolean guardarHistorial;         // opt-in: por defecto NO se guarda donde viaja
    private Instant creadoEn = Instant.now();
    private List<Favorito> favoritos = new ArrayList<>();

    /** Un paradero que el pasajero usa seguido, con la ruta que espera ahi. */
    public record Favorito(Integer rutaId, Integer paraderoId, String etiqueta) { }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getAlias() { return alias; }
    public void setAlias(String alias) { this.alias = alias; }
    public String getProveedor() { return proveedor; }
    public void setProveedor(String proveedor) { this.proveedor = proveedor; }
    public String getSubProveedor() { return subProveedor; }
    public void setSubProveedor(String subProveedor) { this.subProveedor = subProveedor; }
    public boolean isGuardarHistorial() { return guardarHistorial; }
    public void setGuardarHistorial(boolean guardarHistorial) { this.guardarHistorial = guardarHistorial; }
    public Instant getCreadoEn() { return creadoEn; }
    public void setCreadoEn(Instant creadoEn) { this.creadoEn = creadoEn; }
    public List<Favorito> getFavoritos() { return favoritos; }
    public void setFavoritos(List<Favorito> favoritos) { this.favoritos = favoritos; }
}
