<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

function validarUbicacion(array $entrada): array
{
    $nombre = trim($entrada['nombre'] ?? '');
    $direccion = trim($entrada['direccion'] ?? '');
    $horario = trim($entrada['horario'] ?? '');
    $telefono = preg_replace('/\s+/', '', trim($entrada['telefono'] ?? ''));
    $mapaUrl = trim($entrada['mapa_url'] ?? '');

    if (mb_strlen($nombre, 'UTF-8') < 3 || mb_strlen($nombre, 'UTF-8') > 100) {
        responder(['error' => 'El nombre de la sucursal debe tener entre 3 y 100 caracteres'], 422);
    }
    if (mb_strlen($direccion, 'UTF-8') < 5 || mb_strlen($direccion, 'UTF-8') > 255) {
        responder(['error' => 'La dirección debe tener entre 5 y 255 caracteres'], 422);
    }
    if (mb_strlen($horario, 'UTF-8') < 3 || mb_strlen($horario, 'UTF-8') > 150) {
        responder(['error' => 'El horario debe tener entre 3 y 150 caracteres'], 422);
    }
    if ($telefono !== '' && !preg_match('/^\d{10}$/', $telefono)) {
        responder(['error' => 'El teléfono debe contener exactamente 10 dígitos numéricos'], 422);
    }
    if (
        $mapaUrl === '' ||
        !filter_var($mapaUrl, FILTER_VALIDATE_URL) ||
        !preg_match('#^https?://([a-z0-9-]+\.)?(google\.[a-z.]+/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl/maps)#i', $mapaUrl)
    ) {
        responder(['error' => 'Debes ingresar un enlace válido de Google Maps'], 422);
    }

    return [
        'nombre' => $nombre,
        'direccion' => $direccion,
        'horario' => $horario,
        'telefono' => $telefono,
        'mapa_url' => $mapaUrl,
    ];
}

$metodo = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    if ($metodo === 'GET') {
        $pdo = conectar('cliente');
        $filas = $pdo->query(
            'SELECT id, nombre, direccion, horario, telefono, mapa_url, creado_en
             FROM ubicaciones
             WHERE activo = TRUE
             ORDER BY id ASC'
        )->fetchAll();

        foreach ($filas as &$u) {
            $u['id'] = (int) $u['id'];
        }
        unset($u);

        responder($filas);
    }

    requerirRol(['admin']);
    $pdo = conectar('admin');

    switch ($metodo) {
        case 'POST':
            $datos = validarUbicacion(leerJson());
            $ins = $pdo->prepare(
                'INSERT INTO ubicaciones (nombre, direccion, horario, telefono, mapa_url, activo)
                 VALUES (:nombre, :direccion, :horario, :telefono, :mapa_url, TRUE)'
            );
            $ins->execute($datos);
            $nuevoId = (int) $pdo->lastInsertId();

            responder(['id' => $nuevoId] + $datos, 201);
            break;

        case 'PUT':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id de la ubicación'], 400);
            }

            $existe = $pdo->prepare('SELECT id FROM ubicaciones WHERE id = :id AND activo = TRUE');
            $existe->execute(['id' => $id]);
            if (!$existe->fetch()) {
                responder(['error' => 'Ubicación no encontrada'], 404);
            }

            $datos = validarUbicacion(leerJson());
            $upd = $pdo->prepare(
                'UPDATE ubicaciones
                 SET nombre = :nombre, direccion = :direccion, horario = :horario,
                     telefono = :telefono, mapa_url = :mapa_url
                 WHERE id = :id'
            );
            $upd->execute($datos + ['id' => $id]);

            responder(['id' => $id] + $datos);
            break;

        case 'DELETE':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id de la ubicación'], 400);
            }

            $del = $pdo->prepare('DELETE FROM ubicaciones WHERE id = :id');
            $del->execute(['id' => $id]);
            if ($del->rowCount() === 0) {
                responder(['error' => 'Ubicación no encontrada'], 404);
            }

            http_response_code(204);
            exit;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'Error al procesar las ubicaciones'], 500);
}
