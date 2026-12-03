<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

function cargarLineasPedido(PDO $pdo, int $pedidoId): array
{
    $stmtItems = $pdo->prepare(
        "SELECT pi.id_producto AS id, COALESCE(p.nombre, 'Producto desconocido') AS nombre,
                pi.precio_unitario AS precio, pi.cantidad,
                (pi.precio_unitario * pi.cantidad) AS subtotal
         FROM pedido_items pi
         LEFT JOIN productos p ON p.id_producto = pi.id_producto
         WHERE pi.id_pedido = :pedido_id"
    );
    $stmtItems->execute(['pedido_id' => $pedidoId]);
    $items = $stmtItems->fetchAll();

    $stmtPromos = $pdo->prepare(
        'SELECT pp.id_pedido_promocion AS pedido_promocion_id, pp.id_promocion AS id, pp.nombre_promocion AS nombre,
                pp.precio_unitario AS precio, pp.cantidad,
                (pp.precio_unitario * pp.cantidad) AS subtotal
         FROM pedido_promociones pp
         WHERE pp.id_pedido = :pedido_id'
    );
    $stmtPromos->execute(['pedido_id' => $pedidoId]);
    $promos = $stmtPromos->fetchAll();

    if (count($promos) > 0) {
        $stmtDetalle = $pdo->prepare(
            "SELECT ppi.id_producto AS id, COALESCE(pr.nombre, 'Producto desconocido') AS nombre, ppi.cantidad_por_combo
             FROM pedido_promocion_items ppi
             LEFT JOIN productos pr ON pr.id_producto = ppi.id_producto
             WHERE ppi.id_pedido_promocion = :pp_id
             ORDER BY nombre ASC"
        );

        foreach ($promos as &$promo) {
            $ppId = (int) $promo['pedido_promocion_id'];
            $cantCombos = (int) $promo['cantidad'];
            $stmtDetalle->execute(['pp_id' => $ppId]);
            $prods = $stmtDetalle->fetchAll();
            foreach ($prods as &$pr) {
                $pr['id'] = (int) $pr['id'];
                $pr['cantidad_por_combo'] = (int) $pr['cantidad_por_combo'];
                $pr['cantidad_total'] = $pr['cantidad_por_combo'] * $cantCombos;
            }
            unset($pr);

            $promo['pedido_promocion_id'] = $ppId;
            $promo['id'] = $promo['id'] !== null ? (int) $promo['id'] : null;
            $promo['cantidad'] = $cantCombos;
            $promo['precio'] = (float) $promo['precio'];
            $promo['subtotal'] = (float) $promo['subtotal'];
            $promo['productos'] = $prods;
        }
        unset($promo);
    }

    return [
        'items' => $items,
        'promociones' => $promos,
    ];
}

$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    try {
        $pdo = conectar();

        if (isset($_GET['id'])) {
            $stmt = $pdo->prepare('SELECT id_pedido AS id, nombre, notas, total, fecha_realizacion AS creado_en FROM pedidos WHERE id_pedido = :id');
            $stmt->execute(['id' => (int) $_GET['id']]);
            $pedido = $stmt->fetch();

            if (!$pedido) {
                responder(['error' => 'Pedido no encontrado'], 404);
            }

            $pedido['id'] = (int) $pedido['id'];
            $pedido['total'] = (float) $pedido['total'];
            $detalle = cargarLineasPedido($pdo, $pedido['id']);
            $pedido['items'] = $detalle['items'];
            $pedido['promociones'] = $detalle['promociones'];

            responder($pedido);
        }

        if (isset($_GET['usuario_id'])) {
            $usuarioId = (int) $_GET['usuario_id'];
            $sesion = requerirSesion();
            if ($sesion['id'] !== $usuarioId && $sesion['rol'] !== 'admin') {
                responder(['error' => 'No tienes permisos para consultar estos pedidos'], 403);
            }
            $stmt = $pdo->prepare(
                'SELECT id_pedido AS id, nombre, notas, total, estado, fecha_realizacion AS creado_en
                 FROM pedidos
                 WHERE id_usuario = :usuario_id
                 ORDER BY id_pedido DESC'
            );
            $stmt->execute(['usuario_id' => $usuarioId]);
            $pedidos = $stmt->fetchAll();

            foreach ($pedidos as &$p) {
                $p['id'] = (int) $p['id'];
                $p['total'] = (float) $p['total'];
                $detalle = cargarLineasPedido($pdo, $p['id']);
                $p['items'] = $detalle['items'];
                $p['promociones'] = $detalle['promociones'];
            }
            unset($p);

            responder($pedidos);
        }

        requerirRol(['admin', 'empleado']);
        $pdoAdmin = conectar('admin');
        $pedidos = $pdoAdmin->query(
            "SELECT p.id_pedido AS id, p.id_usuario AS usuario_id, p.nombre, p.notas, p.total, p.estado, p.fecha_realizacion AS creado_en,
                    u.email AS usuario_email, u.nombre AS usuario_nombre, u.apellidos AS usuario_apellidos
             FROM pedidos p
             LEFT JOIN usuarios u ON u.id_usuario = p.id_usuario
             ORDER BY p.id_pedido DESC"
        )->fetchAll();

        foreach ($pedidos as &$p) {
            $p['id'] = (int) $p['id'];
            $p['usuario_id'] = $p['usuario_id'] !== null ? (int) $p['usuario_id'] : null;
            $p['usuario_eliminado'] = $p['usuario_id'] === null;
            $p['total'] = (float) $p['total'];
            $detalle = cargarLineasPedido($pdoAdmin, $p['id']);
            $p['items'] = $detalle['items'];
            $p['promociones'] = $detalle['promociones'];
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

        $stmt = $pdoAdmin->prepare('SELECT id_pedido AS id, estado FROM pedidos WHERE id_pedido = :id');
        $stmt->execute(['id' => $id]);
        $actual = $stmt->fetch();

        if (!$actual) {
            responder(['error' => 'Pedido no encontrado'], 404);
        }

        if (in_array($actual['estado'], ['entregado', 'cancelado'], true)) {
            responder(['error' => 'Este pedido ya finalizó y no puede modificarse'], 422);
        }

        $upd = $pdoAdmin->prepare('UPDATE pedidos SET estado = :estado WHERE id_pedido = :id');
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
if ($sesion && in_array($sesion['rol'] ?? '', ['admin', 'empleado'], true)) {
    responder(['error' => 'El personal administrativo no puede realizar pedidos en la tienda'], 403);
}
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

    $itemsLimpios = array_map(function ($item) {
        $tipo = ($item['tipo'] ?? 'producto') === 'promocion' ? 'promocion' : 'producto';
        return [
            'tipo' => $tipo,
            'id' => (int) ($item['id'] ?? 0),
            'cantidad' => (int) ($item['cantidad'] ?? 0),
        ];
    }, $items);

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
    $detalle = cargarLineasPedido($pdo, $pedidoId);

    responder([
        'id' => $pedidoId,
        'nombre' => $nombre,
        'notas' => $notas,
        'items' => $detalle['items'],
        'promociones' => $detalle['promociones'],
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
