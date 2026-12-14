package com.ejemplo.msgatewayserver.seguridad;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.Base64;

import static com.ejemplo.msgatewayserver.seguridad.AutorizacionFilter.Requisito.*;
import com.ejemplo.msgatewayserver.seguridad.AutorizacionFilter.Requisito;
import static org.junit.jupiter.api.Assertions.*;

class SeguridadTest {

    private final Jwt jwt = new Jwt("secreto-de-prueba-123456");

    @Test
    void tokenValidoSeLee() {
        var c = jwt.validar(jwt.crear("admin", "ADMIN", 60));
        assertTrue(c.isPresent());
        assertEquals("ADMIN", c.get().rol());
        assertEquals("admin", c.get().sub());
    }

    @Test
    void tokenVencidoOManipuladoSeRechaza() {
        assertTrue(jwt.validar(jwt.crear("admin", "ADMIN", -5)).isEmpty());
        String t = jwt.crear("juan", "CHOFER", 60);
        String[] p = t.split("\\.");
        String carga = new String(Base64.getUrlDecoder().decode(p[1])).replace("CHOFER", "ADMIN");
        String falso = p[0] + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(carga.getBytes()) + "." + p[2];
        assertTrue(jwt.validar(falso).isEmpty(), "cambiar el rol invalida la firma");
        assertTrue(new Jwt("otro-secreto-distinto-1").validar(t).isEmpty());
        assertTrue(jwt.validar("basura").isEmpty());
        assertTrue(jwt.validar(null).isEmpty());
    }

    @Test
    void loginAdminYBloqueoPorFallos(@TempDir Path dir) {
        var codigos = new CodigosChofer(dir.resolve("c.txt"));
        var a = new Autenticacion("admin", "clave-larga-1", jwt, codigos, 60);
        assertEquals(Autenticacion.Resultado.OK, a.loginAdmin("1.1.1.1", "admin", "clave-larga-1").resultado());
        for (int i = 0; i < 4; i++) assertEquals(Autenticacion.Resultado.INVALIDO, a.loginAdmin("2.2.2.2", "admin", "mala").resultado());
        assertEquals(Autenticacion.Resultado.BLOQUEADO, a.loginAdmin("2.2.2.2", "admin", "mala").resultado());
        assertEquals(Autenticacion.Resultado.BLOQUEADO, a.loginAdmin("2.2.2.2", "admin", "clave-larga-1").resultado(), "bloqueado aunque acierte");
        assertEquals(Autenticacion.Resultado.OK, a.loginAdmin("3.3.3.3", "admin", "clave-larga-1").resultado(), "otra IP no se afecta");
    }

    @Test
    void choferConCodigoYRevocacion(@TempDir Path dir) {
        var codigos = new CodigosChofer(dir.resolve("c.txt"));
        var a = new Autenticacion("admin", "clave-larga-1", jwt, codigos, 60);
        var cod = codigos.emitir("Juan Perez");
        var s = a.loginChofer("1.1.1.1", cod.codigo().toLowerCase());
        assertEquals(Autenticacion.Resultado.OK, s.resultado());
        assertEquals("CHOFER", s.rol());
        assertTrue(a.validar(s.token()).isPresent());
        codigos.revocar(cod.codigo());
        assertTrue(a.validar(s.token()).isEmpty(), "codigo revocado = sin acceso");
        assertEquals(Autenticacion.Resultado.INVALIDO, a.loginChofer("1.1.1.1", "NOEXISTE").resultado());
        assertEquals(8, cod.codigo().length());
    }

    @Test
    void codigosSePersisten(@TempDir Path dir) {
        var f = dir.resolve("sub/c.txt");
        var c = new CodigosChofer(f).emitir("Maria|Quispe");
        var otra = new CodigosChofer(f);
        assertNotNull(otra.buscar(c.codigo()));
        assertThrows(IllegalArgumentException.class, () -> otra.emitir("  "));
    }

    @Test
    void limitadorCortaAlPasarElMaximo() {
        var l = new LimiteTasa();
        for (int i = 0; i < 3; i++) assertTrue(l.permitir("ip", 3));
        assertFalse(l.permitir("ip", 3));
        assertTrue(l.permitir("otra", 3));
    }

    @Test
    void quienPuedeHacerQue() {
        assertEquals(PUBLICO, Requisito.de("GET", "/ruta/cercanas"));
        assertEquals(PUBLICO, Requisito.de("GET", "/seguimiento/micros"));
        assertEquals(PUBLICO, Requisito.de("POST", "/pasajero"));
        assertEquals(PUBLICO, Requisito.de("POST", "/auth/login"));
        assertEquals(CHOFER_O_ADMIN, Requisito.de("POST", "/seguimiento/posicion"));
        assertEquals(AUTENTICADO_ADMIN, Requisito.de("POST", "/micro"));
        assertEquals(AUTENTICADO_ADMIN, Requisito.de("DELETE", "/empresa/3"));
        assertEquals(AUTENTICADO_ADMIN, Requisito.de("PUT", "/ruta/1"));
        assertEquals(AUTENTICADO_ADMIN, Requisito.de("GET", "/chofer"));
        assertEquals(AUTENTICADO_ADMIN, Requisito.de("GET", "/ms-flota-service/chofer"), "el descubrimiento no es una puerta trasera");
        assertEquals(AUTENTICADO_ADMIN, Requisito.de("GET", "/auth/codigos"));
        assertEquals(CHOFER_O_ADMIN, Requisito.de("GET", "/auth/yo"));
        assertEquals(AUTENTICADO_ADMIN, Requisito.de("GET", "/rutaX"), "prefijos parecidos no cuentan como publicos");
    }

    @Test
    void origenesPermitidosAceptaElValorPorDefecto() {
        var p = new PropiedadesSeguridad();
        assertTrue(p.origenesPermitidos().contains("http://localhost:4200"));
        p.setFrontendUrl("https://rutas.ejemplo.pe/");
        assertTrue(p.origenesPermitidos().contains("https://rutas.ejemplo.pe"));
    }
}
