package com.ejemplo.msgatewayserver.seguridad;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.security.SecureRandom;
import java.util.HexFormat;

@Configuration
@EnableConfigurationProperties(PropiedadesSeguridad.class)
public class SeguridadConfig {
    private static final Logger log = LoggerFactory.getLogger(SeguridadConfig.class);

    private static String aleatorio(int bytes) {
        byte[] b = new byte[bytes];
        new SecureRandom().nextBytes(b);
        return HexFormat.of().formatHex(b);
    }

    @Bean
    Jwt jwt(PropiedadesSeguridad p) {
        String s = p.getJwtSecreto();
        if (s == null || s.length() < 16) {
            s = aleatorio(32);
            log.warn("No hay JWT_SECRETO: se uso uno temporal; las sesiones se cierran al reiniciar el gateway. Defina JWT_SECRETO en produccion.");
        }
        return new Jwt(s);
    }

    @Bean
    CodigosChofer codigosChofer(PropiedadesSeguridad p) {
        return new CodigosChofer(Path.of(p.getDatosDir(), "codigos-chofer.txt"));
    }

    @Bean
    Autenticacion autenticacion(PropiedadesSeguridad p, Jwt jwt, CodigosChofer codigos) {
        String clave = p.getAdminClave();
        if (clave == null || clave.length() < 8) {
            clave = aleatorio(9);
            log.warn("No hay ADMIN_CLAVE: clave TEMPORAL del administrador (usuario '{}') = {}   (defina ADMIN_CLAVE en produccion)", p.getAdminUsuario(), clave);
        }
        return new Autenticacion(p.getAdminUsuario(), clave, jwt, codigos, p.getTtlHoras() * 3600);
    }

    @Bean
    LimiteTasa limiteTasa() { return new LimiteTasa(); }

    @Bean
    AutorizacionFilter autorizacionFilter(Autenticacion a, LimiteTasa l, PropiedadesSeguridad p) { return new AutorizacionFilter(a, l, p); }
}
