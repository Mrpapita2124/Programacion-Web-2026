<?php
header('Content-Type: text/plain; charset=utf-8');
require_once __DIR__ . '/core/db.php';
try {
    $pdo = conectar('cliente');
    echo "CONEXION_OK\n";

    try {
        $cats = $pdo->query(
            'SELECT c.id, c.nombre, c.descripcion, c.icono
             FROM categorias c
             INNER JOIN producto_categoria pc ON pc.categoria_id = c.id
             INNER JOIN productos p ON p.id = pc.producto_id
             WHERE c.activo = TRUE AND p.activo = TRUE
             GROUP BY c.id, c.nombre, c.descripcion, c.icono
             ORDER BY c.id'
        )->fetchAll();
        echo "CATEGORIAS_QUERY_OK=" . count($cats) . "\n";
    } catch (Throwable $e) {
        echo "CATEGORIAS_ERROR=" . $e->getMessage() . "\n";
    }

    try {
        $prods = $pdo->query(
            "SELECT
              p.id, p.nombre, COALESCE(MIN(c.nombre), '') AS categoria,
              p.precio, p.unidad_medida, p.disponibles, p.descripcion, p.descripcion_larga,
              COALESCE(
                (SELECT pi.url FROM producto_imagenes pi WHERE pi.producto_id = p.id ORDER BY pi.orden ASC, pi.id ASC LIMIT 1),
                p.imagen
              ) AS imagen
             FROM productos p
             LEFT JOIN producto_categoria pc ON pc.producto_id = p.id
             LEFT JOIN categorias c ON c.id = pc.categoria_id AND c.activo = TRUE
             WHERE p.activo = TRUE
             GROUP BY p.id"
        )->fetchAll();
        echo "PRODUCTOS_QUERY_OK=" . count($prods) . "\n";
    } catch (Throwable $e) {
        echo "PRODUCTOS_ERROR=" . $e->getMessage() . "\n";
    }
} catch (Throwable $e) {
    echo "ERROR=" . $e->getMessage() . "\n";
}