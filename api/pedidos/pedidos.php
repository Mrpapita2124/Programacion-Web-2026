<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    try {
        $pdo = conectar();

        if (isset($_GET['id'])) {
            $stmt = $pdo->prepare('SELECT id, nombre, notas, total, creado_en FROM pedidos WHERE id = :id');
            $stmt->execute(['id' => (int) $_GET['id']]);
            $pedido = $stmt->fetch();

            if (!$pedido) {
                responder(['error' => 'Pedido no encontrado'], 404);
            }

            $stmtItems = $pdo->prepare(
                'SELECT pi.producto_id AS id, p.nombre, pi.precio_unitario AS precio, pi.cantidad,
                        (pi.precio_unitario * pi.cantidad) AS subtotal
                 FROM pedido_items pi
                 JOIN productos p ON p.id = pi.producto_id
                 WHERE pi.pedido_id = :pedido_id'
            );
            $stmtItems->execute(['pedido_id' => (int) $pedido['id']]);

            $pedido['id'] = (int) $pedido['id'];
            $pedido['total'] = (float) $pedido['total'];
            $pedido['items'] = $stmtItems->fetchAll();

            responder($pedido);
        }

        if (isset($_GET['usuario_id'])) {
            $usuarioId = (int) $_GET['usuario_id'];
            $sesion = requerirSesion();
            if ($sesion['id'] !== $usuarioId && $sesion['rol'] !== 'admin') {
                responder(['error' => 'No tienes permisos para consultar estos pedidos'], 403);
            }
            $stmt = $pdo->prepare(
                'SELECT id, nombre, notas, total, estado, creado_en
                 FROM pedidos
                 WHERE usuario_id = :usuario_id
                 ORDER BY id DESC'
            );
            $stmt->execute(['usuario_id' => $usuarioId]);
            $pedidos = $stmt->fetchAll();

            $stmtItems = $pdo->prepare(
                'SELECT pi.producto_id AS id, p.nombre, pi.precio_unitario AS precio, pi.cantidad,
                        (pi.precio_unitario * pi.cantidad) AS subtotal
                 FROM pedido_items pi
                 JOIN productos p ON p.id = pi.producto_id
                 WHERE pi.pedido_id = :pedido_id'
            );

            foreach ($pedidos as &$p) {
                $p['id'] = (int) $p['id'];
                $p['total'] = (float) $p['total'];
                $stmtItems->execute(['pedido_id' => $p['id']]);
                $p['items'] = $stmtItems->fetchAll();
            }
            unset($p);

            responder($pedidos);
        }

        requerirRol(['admin', 'empleado']);
        $pdoAdmin = conectar('admin');
        $pedidos = $pdoAdmin->query(
            "SELECT p.id, p.usuario_id, p.nombre, p.notas, p.total, p.estado, p.creado_en,
                    u.email AS usuario_email, u.nombre AS usuario_nombre, u.apellidos AS usuario_apellidos
             FROM pedidos p
             LEFT JOIN usuarios u ON u.id = p.usuario_id
             ORDER BY p.id DESC"
        )->fetchAll();

        $stmtItems = $pdoAdmin->prepare(
            'SELECT pi.producto_id AS id, pr.nombre, pi.precio_unitario AS precio, pi.cantidad,
                    (pi.precio_unitario * pi.cantidad) AS subtotal
             FROM pedido_items pi
             JOIN productos pr ON pr.id = pi.producto_id
             WHERE pi.pedido_id = :pedido_id'
        );

        foreach ($pedidos as &$p) {
            $p['id'] = (int) $p['id'];
            $p['usuario_id'] = $p['usuario_id'] !== null ? (int) $p['usuario_id'] : null;
            $p['usuario_eliminado'] = $p['usuario_id'] === null;
            $p['total'] = (float) $p['total'];
            $stmtItems->execute(['pedido_id' => $p['id']]);
            $p['items'] = $stmtItems->fetchAll();
        }
        unset($p);

        responder($pedidos);
    } catch (PDOException $e) {
        error_log($e->getMessage());
        responder(['error' => 'Error al consultar los pedidos'], 500);
    }
}

if ($metodo === 'PUT') {
    requerirRol(['admin', 'empleado']);
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        responder(['error' => 'ID de pedido inválido'], 422);
    }

    $entrada = leerJson();
    $nuevoEstado = trim($entrada['estado'] ?? '');
    $estadosValidos = ['pendiente', 'preparando', 'listo', 'entregado', 'cancelado'];

    if (!in_array($nuevoEstado, $estadosValidos, true)) {
        responder(['error' => 'Estado de pedido inválido'], 422);
    }

    try {
        $pdoAdmin = conectar('admin');

        if ($nuevoEstado === 'cancelado') {
            $stmtCancel = $pdoAdmin->prepare('CALL cancelar_pedido(:id)');
            $stmtCancel->execute(['id' => $id]);
            $stmtCancel->closeCursor();
            responder(['id' => $id, 'estado' => 'cancelado']);
        }

        $stmt = $pdoAdmin->prepare('SELECT id, estado FROM pedidos WHERE id = :id');
        $stmt->execute(['id' => $id]);
        $actual = $stmt->fetch();

        if (!$actual) {
            responder(['error' => 'Pedido no encontrado'], 404);
        }

        if (in_array($actual['estado'], ['entregado', 'cancelado'], true)) {
            responder(['error' => 'Este pedido ya finalizó y no puede modificarse'], 422);
        }

        $upd = $pdoAdmin->prepare('UPDATE pedidos SET estado = :estado WHERE id = :id');
        $upd->execute(['estado' => $nuevoEstado, 'id' => $id]);

        responder(['id' => $id, 'estado' => $nuevoEstado]);
    } catch (PDOException $e) {
        if ($e->getCode() === '45000') {
            $msg = $e->errorInfo[2] ?? 'No se pudo cancelar el pedido';
            $codigo = $msg === 'Pedido no encontrado' ? 404 : 422;
            responder(['error' => $msg], $codigo);
        }
        error_log($e->getMessage());
        responder(['error' => 'No se pudo actualizar el estado del pedido'], 500);
    }
}

if ($metodo !== 'POST') {
    responder(['error' => 'Método no permitido'], 405);
}

$entrada = leerJson();
$usuarioId = isset($entrada['usuario_id']) && (int) $entrada['usuario_id'] > 0 ? (int) $entrada['usuario_id'] : null;
$sesion = obtenerSesionPhp();
if ($usuarioId !== null && (!$sesion || $sesion['id'] !== $usuarioId)) {
    responder(['error' => 'No tienes permisos para asociar este pedido a otro usuario'], 403);
}
$nombre = trim($entrada['nombre'] ?? '');
$notas = trim($entrada['notas'] ?? '');
$items = $entrada['items'] ?? [];

if (mb_strlen($nombre, 'UTF-8') < 3) {
    responder(['error' => 'El nombre para el pedido debe tener al menos 3 caracteres'], 422);
}

if (!is_array($items) || count($items) === 0) {
    responder(['error' => 'El carrito no puede estar vacío'], 422);
}

try {
    $pdo = conectar();

    $itemsLimpios = array_map(fn($item) => [
        'id' => (int) ($item['id'] ?? 0),
        'cantidad' => (int) ($item['cantidad'] ?? 0),
    ], $items);

    $stmt = $pdo->prepare('CALL realizar_pedido(:uid, :nombre, :notas, :items)');
    $stmt->execute([
        'uid' => $usuarioId,
        'nombre' => $nombre,
        'notas' => $notas,
        'items' => json_encode($itemsLimpios, JSON_UNESCAPED_UNICODE),
    ]);
    $res = $stmt->fetch();
    $stmt->closeCursor();

    $pedidoId = (int) $res['id'];
    $total = (float) $res['total'];

    $stmtItems = $pdo->prepare(
        'SELECT pi.producto_id AS id, p.nombre, pi.precio_unitario AS precio, pi.cantidad,
                (pi.precio_unitario * pi.cantidad) AS subtotal
         FROM pedido_items pi
         JOIN productos p ON p.id = pi.producto_id
         WHERE pi.pedido_id = :pedido_id'
    );
    $stmtItems->execute(['pedido_id' => $pedidoId]);
    $lineas = $stmtItems->fetchAll();

    responder([
        'id' => $pedidoId,
        'nombre' => $nombre,
        'notas' => $notas,
        'items' => $lineas,
        'total' => $total,
        'creado' => date('c'),
    ], 201);
} catch (PDOException $e) {
    if ($e->getCode() === '45000') {
        $msg = $e->errorInfo[2] ?? 'No se pudo procesar el pedido';
        responder(['error' => $msg], 422);
    }
    error_log($e->getMessage());
    responder(['error' => 'No se pudo guardar el pedido'], 500);
}
