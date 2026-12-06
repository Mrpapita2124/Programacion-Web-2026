<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

function cargarLineasPedido(PDO $pdo, int $pedidoId): array
{
    $stmtItems = $pdo->prepare(
        'SELECT id_producto, nombre, precio_unitario, cantidad
         FROM vista_pedido_items_detalle
         WHERE id_pedido = :pedido_id'
    );
    $stmtItems->execute(['pedido_id' => $pedidoId]);
    $items = array_map(fn($it) => [
        'id' => $it['id_producto'] !== null ? (int) $it['id_producto'] : null,
        'nombre' => $it['nombre'] ?? 'Producto desconocido',
        'precio' => (float) $it['precio_unitario'],
        'cantidad' => (int) $it['cantidad'],
        'subtotal' => (float) $it['precio_unitario'] * (int) $it['cantidad'],
    ], $stmtItems->fetchAll());

    $stmtPromos = $pdo->prepare(
        'SELECT id_pedido_promocion, id_promocion, nombre_promocion,
                precio_unitario, cantidad
         FROM vista_pedido_promociones_detalle
         WHERE id_pedido = :pedido_id'
    );
    $stmtPromos->execute(['pedido_id' => $pedidoId]);
    $promos = [];
    foreach ($stmtPromos->fetchAll() as $p) {
        $cantCombos = (int) $p['cantidad'];
        $precio = $p['precio_unitario'] !== null ? (float) $p['precio_unitario'] : 0.0;
        $promos[] = [
            'pedido_promocion_id' => (int) $p['id_pedido_promocion'],
            'id' => $p['id_promocion'] !== null ? (int) $p['id_promocion'] : null,
            'nombre' => $p['nombre_promocion'] ?? 'Promoción desconocida',
            'precio' => $precio,
            'cantidad' => $cantCombos,
            'subtotal' => $precio * $cantCombos,
        ];
    }

    if (count($promos) > 0) {
        $stmtDetalle = $pdo->prepare(
            'SELECT ppr.id_producto, pr.nombre, ppr.cantidad AS cantidad_por_combo
             FROM promocion_productos ppr
             LEFT JOIN productos pr ON pr.id_producto = ppr.id_producto
             WHERE ppr.id_promocion = :promocion_id
             ORDER BY pr.nombre ASC'
        );

        foreach ($promos as &$promo) {
            if ($promo['id'] === null) {
                $promo['productos'] = [];
                continue;
            }
            $cantCombos = $promo['cantidad'];
            $stmtDetalle->execute(['promocion_id' => $promo['id']]);
            $prods = [];
            foreach ($stmtDetalle->fetchAll() as $pr) {
                $cantPorCombo = (int) $pr['cantidad_por_combo'];
                $prods[] = [
                    'id' => $pr['id_producto'] !== null ? (int) $pr['id_producto'] : null,
                    'nombre' => $pr['nombre'] ?? 'Producto desconocido',
                    'cantidad_por_combo' => $cantPorCombo,
                    'cantidad_total' => $cantPorCombo * $cantCombos,
                ];
            }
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
            $sesion = requerirSesion();
            $stmt = $pdo->prepare('SELECT id_pedido, id_usuario, nombre, notas, total, fecha_realizacion FROM pedidos WHERE id_pedido = :id');
            $stmt->execute(['id' => (int) $_GET['id']]);
            $pedido = $stmt->fetch();

            if (!$pedido) {
                responder(['error' => 'Pedido no encontrado'], 404);
            }

            $esStaff = in_array($sesion['rol'] ?? '', ['admin', 'empleado'], true);
            $esDueno = $pedido['id_usuario'] !== null && (int) $pedido['id_usuario'] === (int) $sesion['id'];
            if (!$esStaff && !$esDueno) {
                responder(['error' => 'No tienes permisos para consultar este pedido'], 403);
            }

            $pedido['id'] = (int) $pedido['id_pedido'];
            unset($pedido['id_pedido'], $pedido['id_usuario']);
            $pedido['creado_en'] = $pedido['fecha_realizacion'];
            unset($pedido['fecha_realizacion']);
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
                'SELECT id_pedido, nombre, notas, total, estado, fecha_realizacion
                 FROM pedidos
                 WHERE id_usuario = :usuario_id
                 ORDER BY id_pedido DESC'
            );
            $stmt->execute(['usuario_id' => $usuarioId]);
            $pedidos = $stmt->fetchAll();

            foreach ($pedidos as &$p) {
                $p['id'] = (int) $p['id_pedido'];
                unset($p['id_pedido']);
                $p['creado_en'] = $p['fecha_realizacion'];
                unset($p['fecha_realizacion']);
                $p['total'] = (float) $p['total'];
                $detalle = cargarLineasPedido($pdo, $p['id']);
                $p['items'] = $detalle['items'];
                $p['promociones'] = $detalle['promociones'];
            }
            unset($p);

            responder($pedidos);
        }

        $sesion = requerirRol(['admin', 'empleado']);
        $pdoAdmin = conectar($sesion['rol']);
        $filas = $pdoAdmin->query(
            'SELECT id_pedido, id_usuario, nombre, notas, total, estado, fecha_realizacion,
                    usuario_email, usuario_nombre, usuario_apellidos
             FROM vista_pedidos_empleado
             ORDER BY id_pedido DESC'
        )->fetchAll(PDO::FETCH_NUM);

        $pedidos = [];
        foreach ($filas as $f) {
            $idPed = (int) $f[0];
            $uid = $f[1] !== null ? (int) $f[1] : null;
            $detalle = cargarLineasPedido($pdoAdmin, $idPed);
            $pedidos[] = [
                'id' => $idPed,
                'usuario_id' => $uid,
                'usuario_eliminado' => $uid === null,
                'nombre' => $f[2],
                'notas' => $f[3],
                'total' => (float) $f[4],
                'estado' => $f[5],
                'creado_en' => $f[6],
                'usuario_email' => $f[7],
                'usuario_nombre' => $f[8],
                'usuario_apellidos' => $f[9],
                'items' => $detalle['items'],
                'promociones' => $detalle['promociones'],
            ];
        }

        responder($pedidos);
    } catch (PDOException $e) {
        error_log($e->getMessage());
        responder(['error' => 'Error al consultar los pedidos'], 500);
    }
}

if ($metodo === 'PUT') {
    $sesion = requerirRol(['admin', 'empleado']);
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
        $pdoAdmin = conectar($sesion['rol']);

        if ($nuevoEstado === 'cancelado') {
            $stmtCancel = $pdoAdmin->prepare('CALL cancelar_pedido(:id)');
            $stmtCancel->execute(['id' => $id]);
            $stmtCancel->closeCursor();
            responder(['id' => $id, 'estado' => 'cancelado']);
        }

        $stmt = $pdoAdmin->prepare('SELECT id_pedido, estado FROM pedidos WHERE id_pedido = :id');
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

    $productosAgrupados = [];
    $promosAgrupadas = [];
    foreach ($items as $item) {
        $tipo = ($item['tipo'] ?? 'producto') === 'promocion' ? 'promocion' : 'producto';
        $itemId = (int) ($item['id'] ?? 0);
        $cantidad = (int) ($item['cantidad'] ?? 0);
        if ($itemId <= 0 || $cantidad <= 0) {
            responder(['error' => 'Uno o más productos, promociones o cantidades son inválidos'], 422);
        }
        if ($tipo === 'promocion') {
            $promosAgrupadas[$itemId] = ($promosAgrupadas[$itemId] ?? 0) + $cantidad;
        } else {
            $productosAgrupados[$itemId] = ($productosAgrupados[$itemId] ?? 0) + $cantidad;
        }
    }

    $carritoId = null;
    if ($usuarioId !== null) {
        $stmtCarrito = $pdo->prepare('SELECT id_carrito FROM carritos WHERE id_usuario = :uid LIMIT 1');
        $stmtCarrito->execute(['uid' => $usuarioId]);
        $existente = $stmtCarrito->fetchColumn();
        if ($existente !== false) {
            $carritoId = (int) $existente;
        } else {
            $pdo->prepare('INSERT INTO carritos (id_usuario) VALUES (:uid)')->execute(['uid' => $usuarioId]);
            $carritoId = (int) $pdo->lastInsertId();
        }
    } else {
        $pdo->exec('INSERT INTO carritos (id_usuario) VALUES (NULL)');
        $carritoId = (int) $pdo->lastInsertId();
    }

    $pdo->prepare('DELETE FROM carrito_items WHERE id_carrito = :cid')->execute(['cid' => $carritoId]);
    $pdo->prepare('DELETE FROM carrito_promociones WHERE id_carrito = :cid')->execute(['cid' => $carritoId]);

    $stmtInsProd = $pdo->prepare('INSERT INTO carrito_items (id_carrito, id_producto, cantidad) VALUES (:cid, :pid, :cant)');
    foreach ($productosAgrupados as $prodId => $cant) {
        $stmtInsProd->execute(['cid' => $carritoId, 'pid' => $prodId, 'cant' => $cant]);
    }

    $stmtInsPromo = $pdo->prepare('INSERT INTO carrito_promociones (id_carrito, id_promocion, cantidad) VALUES (:cid, :prid, :cant)');
    foreach ($promosAgrupadas as $promoId => $cant) {
        $stmtInsPromo->execute(['cid' => $carritoId, 'prid' => $promoId, 'cant' => $cant]);
    }

    $stmt = $pdo->prepare('CALL realizar_pedido(:cid, :uid, :nombre, :notas)');
    $stmt->execute([
        'cid' => $carritoId,
        'uid' => $usuarioId,
        'nombre' => $nombre,
        'notas' => $notas,
    ]);
    $res = $stmt->fetch();
    $stmt->closeCursor();

    $pedidoId = (int) $res['nuevo_pedido_id'];
    $total = (float) $res['total_calculado'];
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
    if ($usuarioId === null && isset($carritoId) && $carritoId > 0) {
        try {
            $pdo->prepare('DELETE FROM carritos WHERE id_carrito = :cid')->execute(['cid' => $carritoId]);
        } catch (Throwable) {
        }
    }
    if ($e->getCode() === '23000') {
        responder(['error' => 'Uno o más productos, promociones o cantidades son inválidos'], 422);
    }
    if ($e->getCode() === '45000') {
        $msg = $e->errorInfo[2] ?? 'No se pudo procesar el pedido';
        responder(['error' => $msg], 422);
    }
    error_log($e->getMessage());
    responder(['error' => 'No se pudo guardar el pedido'], 500);
}
