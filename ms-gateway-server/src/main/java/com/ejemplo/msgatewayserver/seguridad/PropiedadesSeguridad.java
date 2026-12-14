package com.ejemplo.msgatewayserver.seguridad;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Set;

/** Valores de trafiqueishon.seguridad.* (se rellenan con variables de entorno, ver application.yml). */
@ConfigurationProperties(prefix = "trafiqueishon.seguridad")
public class PropiedadesSeguridad {
    private String adminUsuario = "admin";
    private String adminClave = "";
    private String jwtSecreto = "";
    private long ttlHoras = 8;
    private String datosDir = "datos";
    private boolean confiarCloudflare = false;
    private int limiteGeneral = 6000;
    private int limitePasajero = 10;
    private String frontendUrl = "http://localhost:4200";

    public String getFrontendUrl() { return frontendUrl; }
    public void setFrontendUrl(String v) { this.frontendUrl = v; }
    public Set<String> origenesPermitidos() { return new java.util.HashSet<>(java.util.List.of("http://localhost:4200", frontendUrl.replaceAll("/+$", ""))); }
    public String getAdminUsuario() { return adminUsuario; }
    public void setAdminUsuario(String v) { this.adminUsuario = v; }
    public String getAdminClave() { return adminClave; }
    public void setAdminClave(String v) { this.adminClave = v; }
    public String getJwtSecreto() { return jwtSecreto; }
    public void setJwtSecreto(String v) { this.jwtSecreto = v; }
    public long getTtlHoras() { return ttlHoras; }
    public void setTtlHoras(long v) { this.ttlHoras = v; }
    public String getDatosDir() { return datosDir; }
    public void setDatosDir(String v) { this.datosDir = v; }
    public boolean isConfiarCloudflare() { return confiarCloudflare; }
    public void setConfiarCloudflare(boolean v) { this.confiarCloudflare = v; }
    public int getLimiteGeneral() { return limiteGeneral; }
    public void setLimiteGeneral(int v) { this.limiteGeneral = v; }
    public int getLimitePasajero() { return limitePasajero; }
    public void setLimitePasajero(int v) { this.limitePasajero = v; }
}
