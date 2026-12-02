<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

$metodo = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    if ($metodo === 'GET') {
        if (!empty($_GET['todas'])) {
            requerirRol(['admin', 'empleado']);
            $pdo = conectar('admin');
            $secciones = $pdo->query(
                'SELECT c.id, c.nombre, c.descripcion, COUNT(pc.producto_id) AS total_productos
                 FROM categorias c
                 LEFT JOIN producto_categoria pc ON pc.categoria_id = c.id
                 WHERE c.activo = TRUE
                 GROUP BY c.id, c.nombre, c.descripcion
                 ORDER BY c.id'
            )->fetchAll();

            foreach ($secciones as &$s) {
                $s['id'] = (int) $s['id'];
                $s['total_productos'] = (int) $s['total_productos'];
            }
            unset($s);
            responder($secciones);
        }

        $pdo = conectar('cliente');
        $stmt = $pdo->query('CALL obtenerSeccionesActivas()');
        $secciones = $stmt->fetchAll();
        $stmt->closeCursor();

        foreach ($secciones as &$s) {
            $s['id'] = (int) $s['id'];
        }
        unset($s);

        responder($secciones);
    }

    requerirRol(['admin']);
    $pdo = conectar('admin');

    switch ($metodo) {
        case 'POST':
            $datos = leerJson();
            $nombre = trim($datos['nombre'] ?? '');
            $descripcion = trim($datos['descripcion'] ?? '');

            if (mb_strlen($nombre, 'UTF-8') < 2 || mb_strlen($nombre, 'UTF-8') > 50) {
                responder(['error' => 'El nombre de la sección debe tener entre 2 y 50 caracteres'], 422);
            }

            $existe = $pdo->prepare('SELECT id FROM categorias WHERE LOWER(nombre) = LOWER(:nombre) LIMIT 1');
            $existe->execute(['nombre' => $nombre]);
            if ($existe->fetch()) {
                responder(['error' => 'Ya existe una sección con ese nombre'], 409);
            }

            $stmt = $pdo->prepare('INSERT INTO categorias (nombre, descripcion, activo) VALUES (:nombre, :descripcion, TRUE)');
            $stmt->execute(['nombre' => $nombre, 'descripcion' => $descripcion]);

            responder([
                'id' => (int) $pdo->lastInsertId(),
                'nombre' => $nombre,
                'descripcion' => $descripcion,
                'total_productos' => 0,
            ], 201);
            break;

        case 'PUT':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id'], 400);
            }
            $datos = leerJson();
            $nombre = trim($datos['nombre'] ?? '');
            $descripcion = trim($datos['descripcion'] ?? '');

            if (mb_strlen($nombre, 'UTF-8') < 2 || mb_strlen($nombre, 'UTF-8') > 50) {
                responder(['error' => 'El nombre de la sección debe tener entre 2 y 50 caracteres'], 422);
            }

            $stmt = $pdo->prepare('UPDATE categorias SET nombre = :nombre, descripcion = :descripcion WHERE id = :id');
            $stmt->execute(['nombre' => $nombre, 'descripcion' => $descripcion, 'id' => $id]);

            responder(['id' => $id, 'nombre' => $nombre, 'descripcion' => $descripcion]);
            break;

        case 'DELETE':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id'], 400);
            }

            $stmt = $pdo->prepare('DELETE FROM categorias WHERE id = :id');
            $stmt->execute(['id' => $id]);
            if ($stmt->rowCount() === 0) {
                responder(['error' => 'Sección no encontrada'], 404);
            }

            http_response_code(204);
            exit;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'Error al procesar las secciones'], 500);
}
