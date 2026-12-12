package com.ejemplo.msseguimiento.geo;

import java.util.List;

/**
 * Trazado de una ruta en metros locales. Permite ubicar un punto "a lo largo de la ruta" (cuantos metros
 * desde el inicio) y calcular la distancia recorrida entre dos puntos siguiendo las calles, no en linea recta.
 */
public final class Recorrido {

    private static final double M_POR_GRADO_LAT = 111_320.0;

    private final double lat0, lon0;
    private final double mPorGradoLon;
    private final double[] x, y, acumulado;

    public record Proyeccion(double metrosDesdeInicio, double distanciaALaRutaM) { }

    /** @param puntos pares [lat, lon] en orden de recorrido (al menos 2) */
    public Recorrido(List<double[]> puntos) {
        if (puntos.size() < 2) throw new IllegalArgumentException("El trazado necesita al menos 2 puntos");
        this.lat0 = puntos.get(0)[0];
        this.lon0 = puntos.get(0)[1];
        this.mPorGradoLon = M_POR_GRADO_LAT * Math.cos(Math.toRadians(lat0));
        int n = puntos.size();
        x = new double[n];
        y = new double[n];
        acumulado = new double[n];
        for (int i = 0; i < n; i++) {
            y[i] = (puntos.get(i)[0] - lat0) * M_POR_GRADO_LAT;
            x[i] = (puntos.get(i)[1] - lon0) * mPorGradoLon;
            if (i > 0) acumulado[i] = acumulado[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
        }
    }

    public double longitudM() {
        return acumulado[acumulado.length - 1];
    }

    /** Proyecta el punto sobre la poligonal: metros desde el inicio del tramo mas cercano y distancia al trazado. */
    public Proyeccion proyectar(double lat, double lon) {
        double px = (lon - lon0) * mPorGradoLon, py = (lat - lat0) * M_POR_GRADO_LAT;
        double mejorDist = Double.MAX_VALUE, mejorPos = 0;
        for (int i = 0; i < x.length - 1; i++) {
            double dx = x[i + 1] - x[i], dy = y[i + 1] - y[i];
            double len2 = dx * dx + dy * dy;
            double t = len2 == 0 ? 0 : Math.max(0, Math.min(1, ((px - x[i]) * dx + (py - y[i]) * dy) / len2));
            double d = Math.hypot(px - (x[i] + t * dx), py - (y[i] + t * dy));
            if (d < mejorDist) {
                mejorDist = d;
                mejorPos = acumulado[i] + t * Math.sqrt(len2);
            }
        }
        return new Proyeccion(mejorPos, mejorDist);
    }

    /** Coordenadas [lat, lon] del punto situado a {@code metros} del inicio (se limita a los extremos). */
    public double[] puntoEn(double metros) {
        double m = Math.max(0, Math.min(metros, longitudM()));
        for (int i = 0; i < x.length - 1; i++) {
            if (m <= acumulado[i + 1]) {
                double seg = acumulado[i + 1] - acumulado[i];
                double t = seg == 0 ? 0 : (m - acumulado[i]) / seg;
                double px = x[i] + t * (x[i + 1] - x[i]), py = y[i] + t * (y[i + 1] - y[i]);
                return new double[]{lat0 + py / M_POR_GRADO_LAT, lon0 + px / mPorGradoLon};
            }
        }
        return new double[]{lat0 + y[y.length - 1] / M_POR_GRADO_LAT, lon0 + x[x.length - 1] / mPorGradoLon};
    }
}
