package com.ejemplo.msgatewayserver.seguridad;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ServerWebExchange;

import java.util.List;
import java.util.Map;

/** Inicio de sesion y administracion de los codigos de chofer. La autorizacion de /auth/codigos la hace AutorizacionFilter (solo ADMIN). */
@RestController
@RequestMapping("/auth")
public class AuthController {

    public record LoginRequest(String usuario, String clave, String codigo) { }
    public record CodigoRequest(String nombre) { }

    private final Autenticacion auth;
    private final CodigosChofer codigos;
    private final PropiedadesSeguridad props;

    public AuthController(Autenticacion auth, CodigosChofer codigos, PropiedadesSeguridad props) {
        this.auth = auth;
        this.codigos = codigos;
        this.props = props;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest req, ServerWebExchange ex) {
        String ip = ClienteIp.de(ex.getRequest(), props.isConfiarCloudflare());
        Autenticacion.Sesion s = (req.codigo() != null && !req.codigo().isBlank())
                ? auth.loginChofer(ip, req.codigo())
                : auth.loginAdmin(ip, req.usuario(), req.clave());
        return switch (s.resultado()) {
            case OK -> ResponseEntity.ok(Map.of("token", s.token(), "rol", s.rol(), "nombre", s.nombre()));
            case BLOQUEADO -> ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).header("Retry-After", String.valueOf(s.segundosBloqueo()))
                    .body(Map.of("error", "Demasiados intentos. Espere " + (s.segundosBloqueo() / 60 + 1) + " minuto(s)."));
            case INVALIDO -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Usuario, clave o codigo incorrectos."));
        };
    }

    @GetMapping("/yo")
    public ResponseEntity<Map<String, Object>> yo(@RequestHeader(value = "Authorization", required = false) String cab) {
        var c = (cab != null && cab.startsWith("Bearer ")) ? auth.validar(cab.substring(7).trim()) : java.util.Optional.<Jwt.Claims>empty();
        return c.<ResponseEntity<Map<String, Object>>>map(x -> ResponseEntity.ok(Map.of("rol", x.rol(), "sub", x.sub())))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @PostMapping("/codigos")
    public ResponseEntity<?> emitir(@RequestBody CodigoRequest req) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(codigos.emitir(req.nombre()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/codigos")
    public List<CodigosChofer.Codigo> listar() { return codigos.listar(); }

    @DeleteMapping("/codigos/{codigo}")
    public ResponseEntity<Void> revocar(@PathVariable String codigo) {
        return codigos.revocar(codigo) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }
}
