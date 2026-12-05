<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

function normalizarIconoCategoria(?string $icono): string
{
    $limpio = strtolower(trim((string) $icono));
    if ($limpio === '' || !preg_match('/^[a-z0-9-]{1,50}$/', $limpio)) {
        return 'coffee';
    }
    return $limpio;
}

$metodo = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    if ($metodo === 'GET') {
        if (!empty($_GET['todas'])) {
            $sesion = requerirRol(['admin', 'empleado']);
            $pdo = conectar($sesion['rol']);
            $secciones = $pdo->query(
                'SELECT c.id_categoria, c.nombre, c.descripcion, c.icono, COUNT(pc.id_producto) AS total_productos
                 FROM categorias c
                 LEFT JOIN producto_categoria pc ON pc.id_categoria = c.id_categoria
                 WHERE c.activo = TRUE
                 GROUP BY c.id_categoria, c.nombre, c.descripcion, c.icono
                 ORDER BY c.id_categoria'
            )->fetchAll();

            foreach ($secciones as &$s) {
                $s['id'] = (int) $s['id_categoria'];
                unset($s['id_categoria']);
                $s['icono'] = normalizarIconoCategoria($s['icono'] ?? 'coffee');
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
            $s['id'] = (int) ($s['id_categoria'] ?? $s['id']);
            unset($s['id_categoria']);
            $s['icono'] = normalizarIconoCategoria($s['icono'] ?? 'coffee');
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
            $icono = normalizarIconoCategoria($datos['icono'] ?? 'coffee');

            if (mb_strlen($nombre, 'UTF-8') < 2 || mb_strlen($nombre, 'UTF-8') > 50) {
                responder(['error' => 'El nombre de la sección debe tener entre 2 y 50 caracteres'], 422);
            }

            $existe = $pdo->prepare('SELECT id_categoria FROM categorias WHERE LOWER(nombre) = LOWER(:nombre) LIMIT 1');
            $existe->execute(['nombre' => $nombre]);
            if ($existe->fetch()) {
                responder(['error' => 'Ya existe una sección con ese nombre'], 409);
            }

            $stmt = $pdo->prepare('INSERT INTO categorias (nombre, descripcion, icono, activo) VALUES (:nombre, :descripcion, :icono, TRUE)');
            $stmt->execute(['nombre' => $nombre, 'descripcion' => $descripcion, 'icono' => $icono]);

            responder([
                'id' => (int) $pdo->lastInsertId(),
                'nombre' => $nombre,
                'descripcion' => $descripcion,
                'icono' => $icono,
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
            $icono = normalizarIconoCategoria($datos['icono'] ?? 'coffee');

            if (mb_strlen($nombre, 'UTF-8') < 2 || mb_strlen($nombre, 'UTF-8') > 50) {
                responder(['error' => 'El nombre de la sección debe tener entre 2 y 50 caracteres'], 422);
            }

            $stmt = $pdo->prepare('UPDATE categorias SET nombre = :nombre, descripcion = :descripcion, icono = :icono WHERE id_categoria = :id');
            $stmt->execute(['nombre' => $nombre, 'descripcion' => $descripcion, 'icono' => $icono, 'id' => $id]);

            responder(['id' => $id, 'nombre' => $nombre, 'descripcion' => $descripcion, 'icono' => $icono]);
            break;

        case 'DELETE':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id'], 400);
            }

            $stmt = $pdo->prepare('DELETE FROM categorias WHERE id_categoria = :id');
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
