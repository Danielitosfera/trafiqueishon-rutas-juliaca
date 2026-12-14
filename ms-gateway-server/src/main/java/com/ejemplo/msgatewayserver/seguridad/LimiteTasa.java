package com.ejemplo.msgatewayserver.seguridad;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Limitador por clave (IP) con ventana de un minuto. Es la defensa de la aplicacion; contra ataques de volumen se usa Cloudflare delante. */
public class LimiteTasa {

    private record Ventana(long inicio, int cuenta) { }

    private final Map<String, Ventana> ventanas = new ConcurrentHashMap<>();
    private volatile long ultimaLimpieza = System.currentTimeMillis();

    /** @return true si la peticion se permite. */
    public boolean permitir(String clave, int maximoPorMinuto) {
        long ahora = System.currentTimeMillis();
        limpiar(ahora);
        Ventana v = ventanas.merge(clave, new Ventana(ahora, 1), (a, b) -> ahora - a.inicio() >= 60_000 ? new Ventana(ahora, 1) : new Ventana(a.inicio(), a.cuenta() + 1));
        return v.cuenta() <= maximoPorMinuto;
    }

    private void limpiar(long ahora) {
        if (ahora - ultimaLimpieza < 60_000) return;
        ultimaLimpieza = ahora;
        ventanas.entrySet().removeIf(e -> ahora - e.getValue().inicio() >= 120_000);   // evita que el mapa crezca sin fin
    }
}
