package com.ejemplo.msgatewayserver.seguridad;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** JWT minimo (HS256) sin dependencias: cabecera.carga.firma en Base64 URL. El contenido es solo sub, rol y exp. */
public final class Jwt {

    public record Claims(String sub, String rol, long exp) { }

    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final String CABECERA = B64.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
    private static final Pattern SUB = Pattern.compile("\"sub\":\"([^\"]*)\"");
    private static final Pattern ROL = Pattern.compile("\"rol\":\"([A-Z_]+)\"");
    private static final Pattern EXP = Pattern.compile("\"exp\":(\\d+)");

    private final byte[] secreto;

    public Jwt(String secreto) {
        if (secreto == null || secreto.length() < 16) throw new IllegalArgumentException("El secreto JWT debe tener al menos 16 caracteres");
        this.secreto = secreto.getBytes(StandardCharsets.UTF_8);
    }

    public String crear(String sub, String rol, long ttlSegundos) {
        String limpio = sub.replace("\\", "").replace("\"", "");
        String carga = "{\"sub\":\"" + limpio + "\",\"rol\":\"" + rol + "\",\"exp\":" + (Instant.now().getEpochSecond() + ttlSegundos) + "}";
        String cuerpo = CABECERA + "." + B64.encodeToString(carga.getBytes(StandardCharsets.UTF_8));
        return cuerpo + "." + B64.encodeToString(firmar(cuerpo));
    }

    /** Devuelve las claims si la firma es correcta y no vencio; vacio en cualquier otro caso. */
    public Optional<Claims> validar(String token) {
        try {
            if (token == null) return Optional.empty();
            String[] p = token.split("\\.");
            if (p.length != 3 || !p[0].equals(CABECERA)) return Optional.empty();
            byte[] esperada = firmar(p[0] + "." + p[1]);
            byte[] recibida = Base64.getUrlDecoder().decode(p[2]);
            if (!MessageDigest.isEqual(esperada, recibida)) return Optional.empty();   // comparacion en tiempo constante
            String carga = new String(Base64.getUrlDecoder().decode(p[1]), StandardCharsets.UTF_8);
            Matcher s = SUB.matcher(carga), r = ROL.matcher(carga), e = EXP.matcher(carga);
            if (!s.find() || !r.find() || !e.find()) return Optional.empty();
            long exp = Long.parseLong(e.group(1));
            if (exp < Instant.now().getEpochSecond()) return Optional.empty();
            return Optional.of(new Claims(s.group(1), r.group(1), exp));
        } catch (RuntimeException ex) {
            return Optional.empty();
        }
    }

    private byte[] firmar(String texto) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secreto, "HmacSHA256"));
            return mac.doFinal(texto.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }
}
