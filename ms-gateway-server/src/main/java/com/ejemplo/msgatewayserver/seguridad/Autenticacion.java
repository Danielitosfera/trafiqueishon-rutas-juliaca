package com.ejemplo.msgatewayserver.seguridad;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Verifica credenciales (administrador: usuario y clave; chofer: codigo), emite el token y bloquea la IP tras varios fallos. */
public class Autenticacion {

    public enum Resultado { OK, INVALIDO, BLOQUEADO }

    public record Sesion(Resultado resultado, String token, String rol, String nombre, long segundosBloqueo) { }

    private record Fallos(int cuenta, long hasta) { }

    private static final int MAX_FALLOS = 5;
    private static final Duration BLOQUEO = Duration.ofMinutes(5);

    private final String adminUsuario;
    private final byte[] adminClaveHash;
    private final Jwt jwt;
    private final CodigosChofer codigos;
    private final long ttlSegundos;
    private final Map<String, Fallos> fallos = new ConcurrentHashMap<>();

    public Autenticacion(String adminUsuario, String adminClave, Jwt jwt, CodigosChofer codigos, long ttlSegundos) {
        this.adminUsuario = adminUsuario;
        this.adminClaveHash = sha256(adminClave);
        this.jwt = jwt;
        this.codigos = codigos;
        this.ttlSegundos = ttlSegundos;
    }

    public Sesion loginAdmin(String ip, String usuario, String clave) {
        Sesion bloqueo = bloqueada(ip);
        if (bloqueo != null) return bloqueo;
        // se comparan SIEMPRE ambos datos y en tiempo constante, para no revelar cual fallo
        boolean okUsuario = MessageDigest.isEqual(sha256(usuario), sha256(adminUsuario));
        boolean okClave = MessageDigest.isEqual(sha256(clave), adminClaveHash);
        if (!(okUsuario & okClave)) return fallar(ip);
        fallos.remove(ip);
        return new Sesion(Resultado.OK, jwt.crear(adminUsuario, "ADMIN", ttlSegundos), "ADMIN", adminUsuario, 0);
    }

    public Sesion loginChofer(String ip, String codigo) {
        Sesion bloqueo = bloqueada(ip);
        if (bloqueo != null) return bloqueo;
        CodigosChofer.Codigo c = codigos.buscar(codigo);
        if (c == null) return fallar(ip);
        fallos.remove(ip);
        return new Sesion(Resultado.OK, jwt.crear(c.codigo(), "CHOFER", ttlSegundos), "CHOFER", c.nombre(), 0);
    }

    public Optional<Jwt.Claims> validar(String token) {
        Optional<Jwt.Claims> c = jwt.validar(token);
        // un chofer cuyo codigo fue revocado pierde el acceso aunque su token no haya vencido
        if (c.isPresent() && "CHOFER".equals(c.get().rol()) && codigos.buscar(c.get().sub()) == null) return Optional.empty();
        return c;
    }

    private Sesion bloqueada(String ip) {
        Fallos f = fallos.get(ip);
        long ahora = System.currentTimeMillis();
        if (f != null && f.cuenta() >= MAX_FALLOS && f.hasta() > ahora) return new Sesion(Resultado.BLOQUEADO, null, null, null, (f.hasta() - ahora) / 1000 + 1);
        if (f != null && f.hasta() <= ahora) fallos.remove(ip);
        return null;
    }

    private Sesion fallar(String ip) {
        long hasta = System.currentTimeMillis() + BLOQUEO.toMillis();
        Fallos f = fallos.merge(ip, new Fallos(1, hasta), (a, b) -> new Fallos(a.cuenta() + 1, hasta));
        if (f.cuenta() >= MAX_FALLOS) return new Sesion(Resultado.BLOQUEADO, null, null, null, BLOQUEO.toSeconds());
        return new Sesion(Resultado.INVALIDO, null, null, null, 0);
    }

    private static byte[] sha256(String s) {
        try {
            return MessageDigest.getInstance("SHA-256").digest((s == null ? "" : s).getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
