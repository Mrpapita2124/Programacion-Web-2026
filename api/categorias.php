<?php
require __DIR__ . '/helpers.php';
require __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responder(['error' => 'Método no permitido'], 405);
}

try {
    $pdo = conectar();
    $stmt = $pdo->query('CALL obtenerSeccionesActivas()');
    $secciones = $stmt->fetchAll();
    $stmt->closeCursor();

    foreach ($secciones as &$s) {
        $s['id'] = (int) $s['id'];
    }
    unset($s);

    responder($secciones);
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'Error al consultar las secciones activas'], 500);
}
