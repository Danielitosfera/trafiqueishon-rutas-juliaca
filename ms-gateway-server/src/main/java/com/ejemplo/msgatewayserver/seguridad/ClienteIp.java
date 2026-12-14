package com.ejemplo.msgatewayserver.seguridad;

import org.springframework.http.server.reactive.ServerHttpRequest;

/** IP real del cliente. Solo se confia en CF-Connecting-IP cuando el gateway esta detras de Cloudflare (CONFIAR_CLOUDFLARE=true). */
public final class ClienteIp {
    private ClienteIp() { }

    public static String de(ServerHttpRequest req, boolean confiarCloudflare) {
        if (confiarCloudflare) {
            String cf = req.getHeaders().getFirst("CF-Connecting-IP");
            if (cf != null && !cf.isBlank()) return cf.trim();
        }
        return req.getRemoteAddress() != null && req.getRemoteAddress().getAddress() != null
                ? req.getRemoteAddress().getAddress().getHostAddress() : "desconocida";
    }
}
