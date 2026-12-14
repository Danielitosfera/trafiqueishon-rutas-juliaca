package com.ejemplo.msgatewayserver.seguridad;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Codigos de acceso de los choferes. Los emite el administrador; se guardan en un archivo (una linea por codigo) y se pueden revocar. */
public class CodigosChofer {

    public record Codigo(String codigo, String nombre, String emitido) { }

    private static final String ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // sin 0/O/1/I para no confundir al teclear
    private final SecureRandom azar = new SecureRandom();
    private final Map<String, Codigo> codigos = new ConcurrentHashMap<>();
    private final Path archivo;

    public CodigosChofer(Path archivo) {
        this.archivo = archivo;
        cargar();
    }

    public synchronized Codigo emitir(String nombre) {
        String limpio = nombre == null ? "" : nombre.replaceAll("[|\\r\\n]", " ").trim();
        if (limpio.isEmpty() || limpio.length() > 60) throw new IllegalArgumentException("El nombre del chofer es obligatorio (maximo 60 caracteres)");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) sb.append(ALFABETO.charAt(azar.nextInt(ALFABETO.length())));
        Codigo c = new Codigo(sb.toString(), limpio, Instant.now().toString());
        codigos.put(c.codigo(), c);
        guardar();
        return c;
    }

    public Codigo buscar(String codigo) {
        return codigo == null ? null : codigos.get(codigo.trim().toUpperCase());
    }

    public List<Codigo> listar() {
        List<Codigo> l = new ArrayList<>(codigos.values());
        l.sort((a, b) -> a.emitido().compareTo(b.emitido()));
        return l;
    }

    public synchronized boolean revocar(String codigo) {
        boolean r = codigos.remove(codigo == null ? "" : codigo.trim().toUpperCase()) != null;
        if (r) guardar();
        return r;
    }

    private void cargar() {
        try {
            if (archivo == null || !Files.exists(archivo)) return;
            for (String linea : Files.readAllLines(archivo, StandardCharsets.UTF_8)) {
                String[] p = linea.split("\\|", 3);
                if (p.length == 3) codigos.put(p[0], new Codigo(p[0], p[1], p[2]));
            }
        } catch (IOException ignorado) { /* sin archivo previo: se empieza vacio */ }
    }

    private void guardar() {
        if (archivo == null) return;
        try {
            if (archivo.getParent() != null) Files.createDirectories(archivo.getParent());
            List<String> lineas = new ArrayList<>();
            for (Codigo c : listar()) lineas.add(c.codigo() + "|" + c.nombre() + "|" + c.emitido());
            Files.write(archivo, lineas, StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo guardar el archivo de codigos de chofer", e);
        }
    }
}
