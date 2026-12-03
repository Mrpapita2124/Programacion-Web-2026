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

function recalcularDisponiblesPromociones(PDO $pdo): void
{
    $pdo->exec(
        'UPDATE promociones pr
         SET pr.disponibles = COALESCE((
           SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
           FROM promocion_productos pp
           INNER JOIN productos p ON p.id_producto = pp.id_producto
           WHERE pp.id_promocion = pr.id_promocion
         ), 0)'
    );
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
            $pdoAdmin->beginTransaction();
            try {
                $stmt = $pdoAdmin->prepare('SELECT id_pedido AS id, estado FROM pedidos WHERE id_pedido = :id FOR UPDATE');
                $stmt->execute(['id' => $id]);
                $actual = $stmt->fetch();

                if (!$actual) {
                    $pdoAdmin->rollBack();
                    responder(['error' => 'Pedido no encontrado'], 404);
                }

                if (in_array($actual['estado'], ['entregado', 'cancelado'], true)) {
                    $pdoAdmin->rollBack();
                    responder(['error' => 'Este pedido ya finalizó y no puede cancelarse'], 422);
                }

                $stmtDev = $pdoAdmin->prepare(
                    'UPDATE productos p
                     INNER JOIN (
                       SELECT producto_id, SUM(cant) AS total_devolver
                       FROM (
                         SELECT pi.id_producto AS producto_id, pi.cantidad AS cant
                         FROM pedido_items pi
                         WHERE pi.id_pedido = :pid1
                         UNION ALL
                         SELECT ppi.id_producto AS producto_id, (pp.cantidad * ppi.cantidad_por_combo) AS cant
                         FROM pedido_promociones pp
                         INNER JOIN pedido_promocion_items ppi ON ppi.id_pedido_promocion = pp.id_pedido_promocion
                         WHERE pp.id_pedido = :pid2
                       ) dev_union
                       GROUP BY producto_id
                     ) dev ON dev.producto_id = p.id_producto
                     SET p.disponibles = p.disponibles + dev.total_devolver'
                );
                $stmtDev->execute(['pid1' => $id, 'pid2' => $id]);

                recalcularDisponiblesPromociones($pdoAdmin);

                $pdoAdmin->prepare("UPDATE pedidos SET estado = 'cancelado' WHERE id_pedido = :id")->execute(['id' => $id]);
                $pdoAdmin->commit();
            } catch (Throwable $e) {
                if ($pdoAdmin->inTransaction()) {
                    $pdoAdmin->rollBack();
                }
                throw $e;
            }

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

$productosCant = [];
$promosCant = [];
foreach ($items as $item) {
    $tipo = ($item['tipo'] ?? 'producto') === 'promocion' ? 'promocion' : 'producto';
    $refId = (int) ($item['id'] ?? 0);
    $cant = (int) ($item['cantidad'] ?? 0);
    if ($refId <= 0 || $cant <= 0) {
        responder(['error' => 'Cantidad inválida en el carrito'], 422);
    }
    if ($tipo === 'promocion') {
        $promosCant[$refId] = ($promosCant[$refId] ?? 0) + $cant;
    } else {
        $productosCant[$refId] = ($productosCant[$refId] ?? 0) + $cant;
    }
}

try {
    $pdo = conectar();
    $pdo->beginTransaction();

    $demandaProductos = $productosCant;
    $promosInfo = [];

    if (count($promosCant) > 0) {
        $promoIds = array_keys($promosCant);
        $ph = implode(',', array_fill(0, count($promoIds), '?'));
        $stmtPr = $pdo->prepare("SELECT id_promocion AS id, nombre, precio, fecha_inicio, fecha_fin, activo FROM promociones WHERE id_promocion IN ({$ph})");
        $stmtPr->execute($promoIds);
        $filasPr = $stmtPr->fetchAll();

        if (count($filasPr) !== count($promoIds)) {
            $pdo->rollBack();
            responder(['error' => 'Una o más promociones no existen'], 422);
        }

        $ahora = time();
        foreach ($filasPr as $pr) {
            $pid = (int) $pr['id'];
            if (!$pr['activo'] || strtotime($pr['fecha_inicio']) > $ahora || strtotime($pr['fecha_fin']) < $ahora) {
                $pdo->rollBack();
                responder(['error' => 'Una o más promociones no existen o no están vigentes'], 422);
            }
            $promosInfo[$pid] = $pr;
        }

        $stmtPP = $pdo->prepare("SELECT id_promocion, id_producto, cantidad FROM promocion_productos WHERE id_promocion IN ({$ph})");
        $stmtPP->execute($promoIds);
        $itemsPorPromo = [];
        foreach ($stmtPP->fetchAll() as $pp) {
            $promoId = (int) $pp['id_promocion'];
            $prodId = (int) $pp['id_producto'];
            $cantPorCombo = (int) $pp['cantidad'];
            $itemsPorPromo[$promoId][] = ['producto_id' => $prodId, 'cantidad' => $cantPorCombo];
            $demandaProductos[$prodId] = ($demandaProductos[$prodId] ?? 0) + ($promosCant[$promoId] * $cantPorCombo);
        }
    } else {
        $itemsPorPromo = [];
    }

    if (count($demandaProductos) === 0) {
        $pdo->rollBack();
        responder(['error' => 'El carrito no puede estar vacío'], 422);
    }

    $prodIds = array_keys($demandaProductos);
    $phProd = implode(',', array_fill(0, count($prodIds), '?'));
    $stmtProd = $pdo->prepare("SELECT id_producto AS id, precio, disponibles, activo FROM productos WHERE id_producto IN ({$phProd}) FOR UPDATE");
    $stmtProd->execute($prodIds);
    $prodsDb = [];
    foreach ($stmtProd->fetchAll() as $p) {
        $prodsDb[(int) $p['id']] = $p;
    }

    foreach ($demandaProductos as $prodId => $reqCant) {
        if (!isset($prodsDb[$prodId]) || !$prodsDb[$prodId]['activo'] || (int) $prodsDb[$prodId]['disponibles'] < $reqCant) {
            $pdo->rollBack();
            responder(['error' => 'No hay suficientes existencias para cubrir los productos o combos del pedido'], 422);
        }
    }

    $total = 0.0;
    foreach ($productosCant as $prodId => $cant) {
        $total += (float) $prodsDb[$prodId]['precio'] * $cant;
    }
    foreach ($promosCant as $promoId => $cant) {
        $total += (float) $promosInfo[$promoId]['precio'] * $cant;
    }

    $insPed = $pdo->prepare("INSERT INTO pedidos (id_usuario, nombre, notas, total, estado) VALUES (:uid, :nombre, :notas, :total, 'pendiente')");
    $insPed->execute([
        'uid' => $usuarioId,
        'nombre' => $nombre,
        'notas' => $notas,
        'total' => $total,
    ]);
    $pedidoId = (int) $pdo->lastInsertId();

    if (count($productosCant) > 0) {
        $insItem = $pdo->prepare('INSERT INTO pedido_items (id_pedido, id_producto, cantidad, precio_unitario) VALUES (:pid, :prod_id, :cant, :precio)');
        foreach ($productosCant as $prodId => $cant) {
            $insItem->execute([
                'pid' => $pedidoId,
                'prod_id' => $prodId,
                'cant' => $cant,
                'precio' => (float) $prodsDb[$prodId]['precio'],
            ]);
        }
    }

    if (count($promosCant) > 0) {
        $insPedPromo = $pdo->prepare('INSERT INTO pedido_promociones (id_pedido, id_promocion, nombre_promocion, cantidad, precio_unitario) VALUES (:pid, :promo_id, :nombre, :cant, :precio)');
        $insPedPromoItem = $pdo->prepare('INSERT INTO pedido_promocion_items (id_pedido_promocion, id_producto, cantidad_por_combo) VALUES (:pp_id, :prod_id, :cant)');

        foreach ($promosCant as $promoId => $cant) {
            $insPedPromo->execute([
                'pid' => $pedidoId,
                'promo_id' => $promoId,
                'nombre' => $promosInfo[$promoId]['nombre'],
                'cant' => $cant,
                'precio' => (float) $promosInfo[$promoId]['precio'],
            ]);
            $ppId = (int) $pdo->lastInsertId();
            foreach ($itemsPorPromo[$promoId] ?? [] as $comp) {
                $insPedPromoItem->execute([
                    'pp_id' => $ppId,
                    'prod_id' => $comp['producto_id'],
                    'cant' => $comp['cantidad'],
                ]);
            }
        }
    }

    $updStock = $pdo->prepare('UPDATE productos SET disponibles = disponibles - :cant WHERE id_producto = :id');
    foreach ($demandaProductos as $prodId => $reqCant) {
        $updStock->execute(['cant' => $reqCant, 'id' => $prodId]);
    }

    recalcularDisponiblesPromociones($pdo);

    $pdo->commit();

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
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage());
    responder(['error' => 'No se pudo guardar el pedido'], 500);
}
