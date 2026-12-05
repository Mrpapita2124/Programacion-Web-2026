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

function eliminarArchivoUbicacionSiAplica(?string $archivo): void
{
    $nombre = trim($archivo ?? '');
    if ($nombre === '' || $nombre === 'placeholder.png' || preg_match('#^https?://#i', $nombre)) {
        return;
    }
    $ruta = dirname(__DIR__) . '/img/ubicaciones/' . basename($nombre);
    if (is_file($ruta)) {
        @unlink($ruta);
    }
}

$metodo = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    if ($metodo === 'GET') {
        $pdo = conectar('cliente');
        $filas = $pdo->query(
            'SELECT id_ubicacion, nombre, direccion, horario, telefono, mapa_url, imagen, fecha_creacion
             FROM ubicaciones
             WHERE activo = TRUE
             ORDER BY id_ubicacion ASC'
        )->fetchAll();

        foreach ($filas as &$u) {
            $u['id'] = (int) $u['id_ubicacion'];
            unset($u['id_ubicacion']);
            $u['creado_en'] = $u['fecha_creacion'];
            unset($u['fecha_creacion']);
            $u['imagen'] = urlImagenUbicacion($u['imagen'] ?? 'placeholder.png');
        }
        unset($u);

        responder($filas);
    }

    requerirRol(['admin']);
    $pdo = conectar('admin');

    if ($metodo === 'POST' && !empty($_GET['imagen'])) {
        $ubicacionId = (int) ($_POST['ubicacion_id'] ?? $id ?? 0);
        if ($ubicacionId <= 0) {
            responder(['error' => 'Falta el id de la ubicación'], 400);
        }

        $stmt = $pdo->prepare('SELECT id_ubicacion, imagen FROM ubicaciones WHERE id_ubicacion = :id AND activo = TRUE');
        $stmt->execute(['id' => $ubicacionId]);
        $actual = $stmt->fetch();
        if (!$actual) {
            responder(['error' => 'Ubicación no encontrada'], 404);
        }

        if (empty($_FILES['imagen']) || $_FILES['imagen']['error'] !== UPLOAD_ERR_OK) {
            responder(['error' => 'No se recibió una imagen válida'], 422);
        }

        $archivo = $_FILES['imagen'];
        $ext = strtolower(pathinfo($archivo['name'], PATHINFO_EXTENSION));
        $permitidas = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
        if (!in_array($ext, $permitidas, true)) {
            responder(['error' => 'Formato de imagen no permitido (usa PNG, JPG, WEBP o GIF)'], 422);
        }

        $dirDestino = dirname(__DIR__) . '/img/ubicaciones';
        if (!is_dir($dirDestino)) {
            mkdir($dirDestino, 0775, true);
        }

        $nombreArchivo = 'ubic_' . $ubicacionId . '_' . uniqid() . '.' . $ext;
        $rutaDestino = $dirDestino . '/' . $nombreArchivo;

        if (!move_uploaded_file($archivo['tmp_name'], $rutaDestino)) {
            responder(['error' => 'No se pudo guardar la imagen en el servidor'], 500);
        }

        $upd = $pdo->prepare('UPDATE ubicaciones SET imagen = :imagen WHERE id_ubicacion = :id');
        $upd->execute(['imagen' => $nombreArchivo, 'id' => $ubicacionId]);

        eliminarArchivoUbicacionSiAplica($actual['imagen'] ?? '');

        responder([
            'id' => $ubicacionId,
            'imagen' => urlImagenUbicacion($nombreArchivo),
        ]);
    }

    switch ($metodo) {
        case 'POST':
            $datos = validarUbicacion(leerJson());
            $ins = $pdo->prepare(
                'INSERT INTO ubicaciones (nombre, direccion, horario, telefono, mapa_url, imagen, activo)
                 VALUES (:nombre, :direccion, :horario, :telefono, :mapa_url, :imagen, TRUE)'
            );
            $ins->execute($datos + ['imagen' => 'placeholder.png']);
            $nuevoId = (int) $pdo->lastInsertId();

            responder([
                'id' => $nuevoId,
                'imagen' => urlImagenUbicacion('placeholder.png'),
            ] + $datos, 201);
            break;

        case 'PUT':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id de la ubicación'], 400);
            }

            $existe = $pdo->prepare('SELECT id_ubicacion, imagen FROM ubicaciones WHERE id_ubicacion = :id AND activo = TRUE');
            $existe->execute(['id' => $id]);
            $actual = $existe->fetch();
            if (!$actual) {
                responder(['error' => 'Ubicación no encontrada'], 404);
            }

            $datos = validarUbicacion(leerJson());
            $upd = $pdo->prepare(
                'UPDATE ubicaciones
                 SET nombre = :nombre, direccion = :direccion, horario = :horario,
                     telefono = :telefono, mapa_url = :mapa_url
                 WHERE id_ubicacion = :id'
            );
            $upd->execute($datos + ['id' => $id]);

            responder([
                'id' => $id,
                'imagen' => urlImagenUbicacion($actual['imagen'] ?? 'placeholder.png'),
            ] + $datos);
            break;

        case 'DELETE':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id de la ubicación'], 400);
            }

            $stmtImg = $pdo->prepare('SELECT imagen FROM ubicaciones WHERE id_ubicacion = :id');
            $stmtImg->execute(['id' => $id]);
            $actual = $stmtImg->fetch();
            if (!$actual) {
                responder(['error' => 'Ubicación no encontrada'], 404);
            }

            $del = $pdo->prepare('DELETE FROM ubicaciones WHERE id_ubicacion = :id');
            $del->execute(['id' => $id]);

            eliminarArchivoUbicacionSiAplica($actual['imagen'] ?? '');

            http_response_code(204);
            exit;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'Error al procesar las ubicaciones'], 500);
}
