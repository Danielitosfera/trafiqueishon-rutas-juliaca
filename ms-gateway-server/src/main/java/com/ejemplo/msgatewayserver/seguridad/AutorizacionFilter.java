package com.ejemplo.msgatewayserver.seguridad;

import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.util.Optional;

/** Primer filtro (WebFilter, para cubrir tambien /auth/** y no solo las rutas proxy): limita la tasa por IP y exige el rol correcto segun la ruta y el metodo. */
public class AutorizacionFilter implements WebFilter, Ordered {

    private final Autenticacion auth;
    private final LimiteTasa limite;
    private final PropiedadesSeguridad props;

    public AutorizacionFilter(Autenticacion auth, LimiteTasa limite, PropiedadesSeguridad props) {
        this.auth = auth;
        this.limite = limite;
        this.props = props;
    }

    @Override
    public int getOrder() { return Ordered.HIGHEST_PRECEDENCE + 10; }

    @Override
    public Mono<Void> filter(ServerWebExchange ex, WebFilterChain chain) {
        HttpMethod metodo = ex.getRequest().getMethod();
        String path = ex.getRequest().getURI().getPath();
        if (HttpMethod.OPTIONS.equals(metodo)) {                                               // CORS previo
            if (!path.startsWith("/auth")) return chain.filter(ex);                           // las rutas proxy las atiende globalcors
            return preflight(ex);                                                              // /auth/** es del propio gateway: globalcors no lo cubre
        }
        if (path.startsWith("/auth")) permitirOrigen(ex);                                       // /auth/** no pasa por globalcors
        String ip = ClienteIp.de(ex.getRequest(), props.isConfiarCloudflare());

        if (!limite.permitir("g:" + ip, props.getLimiteGeneral())) return rechazar(ex, HttpStatus.TOO_MANY_REQUESTS);
        if (HttpMethod.POST.equals(metodo) && path.startsWith("/pasajero") && !limite.permitir("p:" + ip, props.getLimitePasajero()))
            return rechazar(ex, HttpStatus.TOO_MANY_REQUESTS);                                  // evita crear alias en masa

        switch (Requisito.de(metodo == null ? "GET" : metodo.name(), path)) {
            case PUBLICO: return chain.filter(ex);
            case AUTENTICADO_ADMIN: return exigir(ex, chain, "ADMIN");
            case CHOFER_O_ADMIN: return exigir(ex, chain, "CHOFER", "ADMIN");
            default: return exigir(ex, chain, "ADMIN");
        }
    }

    private void permitirOrigen(ServerWebExchange ex) {
        String origen = ex.getRequest().getHeaders().getOrigin();
        if (origen != null && props.origenesPermitidos().contains(origen)) {
            var h = ex.getResponse().getHeaders();
            h.set("Access-Control-Allow-Origin", origen);
            h.set("Access-Control-Allow-Credentials", "true");
            h.set("Vary", "Origin");
        }
    }

    private Mono<Void> preflight(ServerWebExchange ex) {
        String origen = ex.getRequest().getHeaders().getOrigin();
        if (origen != null && props.origenesPermitidos().contains(origen)) {
            var h = ex.getResponse().getHeaders();
            h.add("Access-Control-Allow-Origin", origen);
            h.add("Access-Control-Allow-Credentials", "true");
            h.add("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
            h.add("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Request-Id, X-Client");
            h.add("Access-Control-Max-Age", "3600");
            h.add("Vary", "Origin");
            ex.getResponse().setStatusCode(HttpStatus.OK);
        } else {
            ex.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
        }
        return ex.getResponse().setComplete();
    }

    private Mono<Void> exigir(ServerWebExchange ex, WebFilterChain chain, String... roles) {
        String cab = ex.getRequest().getHeaders().getFirst("Authorization");
        if (cab == null || !cab.startsWith("Bearer ")) return rechazar(ex, HttpStatus.UNAUTHORIZED);
        Optional<Jwt.Claims> c = auth.validar(cab.substring(7).trim());
        if (c.isEmpty()) return rechazar(ex, HttpStatus.UNAUTHORIZED);
        for (String r : roles) if (r.equals(c.get().rol())) return chain.filter(ex);
        return rechazar(ex, HttpStatus.FORBIDDEN);
    }

    private Mono<Void> rechazar(ServerWebExchange ex, HttpStatus estado) {
        ex.getResponse().setStatusCode(estado);
        String origen = ex.getRequest().getHeaders().getOrigin();     // sin esto el navegador ve un error de CORS en vez del 401/429
        if (origen != null && props.origenesPermitidos().contains(origen)) {
            ex.getResponse().getHeaders().set("Access-Control-Allow-Origin", origen);
            ex.getResponse().getHeaders().set("Access-Control-Allow-Credentials", "true");
            ex.getResponse().getHeaders().set("Vary", "Origin");
        }
        if (estado == HttpStatus.TOO_MANY_REQUESTS) ex.getResponse().getHeaders().add("Retry-After", "60");
        return ex.getResponse().setComplete();
    }

    /** Que se exige para cada metodo y ruta. Todo lo que no figura exige ADMIN (por ejemplo las rutas del descubrimiento /ms-xxx/**). */
    enum Requisito {
        PUBLICO, CHOFER_O_ADMIN, AUTENTICADO_ADMIN;

        static Requisito de(String metodo, String path) {
            boolean lectura = metodo.equals("GET") || metodo.equals("HEAD");
            if (path.equals("/auth/login")) return PUBLICO;
            if (path.startsWith("/auth/")) return path.equals("/auth/yo") ? CHOFER_O_ADMIN : AUTENTICADO_ADMIN;
            if (path.equals("/seguimiento/posicion") && metodo.equals("POST")) return CHOFER_O_ADMIN;
            if (startsWithAny(path, "/ruta", "/paradero", "/seguimiento", "/micro", "/empresa")) return lectura ? PUBLICO : AUTENTICADO_ADMIN;
            if (path.startsWith("/pasajero")) return PUBLICO;                                  // alias anonimo: sin cuenta
            return AUTENTICADO_ADMIN;                                                           // /chofer, /asignacion y lo desconocido
        }

        private static boolean startsWithAny(String path, String... prefijos) {
            for (String p : prefijos) if (path.equals(p) || path.startsWith(p + "/")) return true;
            return false;
        }
    }
}
