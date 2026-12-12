package com.ejemplo.msrutas.geo;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.locationtech.jts.simplify.DouglasPeuckerSimplifier;
import java.util.ArrayList;
import java.util.List;

/** Conversion entre pares [lat, lon] y geometrias JTS (SRID 4326: x = longitud, y = latitud). */
public final class Geometrias {

    public static final int SRID = 4326;
    private static final GeometryFactory FABRICA = new GeometryFactory(new PrecisionModel(), SRID);

    private Geometrias() { }

    public static Point punto(double lat, double lon) {
        return FABRICA.createPoint(new Coordinate(lon, lat));
    }

    public static LineString linea(List<double[]> latLon) {
        Coordinate[] cs = latLon.stream().map(p -> new Coordinate(p[1], p[0])).toArray(Coordinate[]::new);
        return FABRICA.createLineString(cs);
    }

    /** Simplifica con Douglas-Peucker; tolerancia en grados (0,00005 grados son unos 5 m). 0 = sin simplificar. */
    public static List<double[]> aLatLon(LineString linea, double tolerancia) {
        LineString l = linea;
        if (tolerancia > 0 && linea.getNumPoints() > 2) {
            var simple = DouglasPeuckerSimplifier.simplify(linea, tolerancia);
            if (simple instanceof LineString ls && ls.getNumPoints() >= 2) l = ls;
        }
        List<double[]> salida = new ArrayList<>(l.getNumPoints());
        for (Coordinate c : l.getCoordinates()) salida.add(new double[]{c.y, c.x});
        return salida;
    }

    public static List<double[]> invertir(List<double[]> puntos) {
        List<double[]> r = new ArrayList<>(puntos);
        java.util.Collections.reverse(r);
        return r;
    }
}
