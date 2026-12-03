<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

function normalizarFechaHora(string $valor): ?int
{
    $limpio = trim(str_replace('T', ' ', $valor));
    if ($limpio === '') {
        return null;
    }
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $limpio)) {
        $limpio .= ' 00:00:00';
    } elseif (preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/', $limpio)) {
        $limpio .= ':00';
    }
    $ts = strtotime($limpio);
    return $ts === false ? null : $ts;
}

function enriquecerPromociones(PDO $pdo, array $filas): array
{
    if (count($filas) === 0) {
        return [];
    }

    $stmtProd = $pdo->prepare(
        'SELECT pp.id_producto AS id, pp.cantidad, p.nombre, p.precio, p.unidad_medida, p.disponibles,
                COALESCE(
                  (SELECT pi.url FROM producto_imagenes pi WHERE pi.id_producto = p.id_producto ORDER BY pi.orden ASC, pi.id_producto_imagen ASC LIMIT 1),
                  p.imagen
                ) AS imagen
         FROM promocion_productos pp
         INNER JOIN productos p ON p.id_producto = pp.id_producto
         WHERE pp.id_promocion = :promo_id
         ORDER BY p.nombre ASC'
    );

    $ahora = time();
    $resultado = [];

    foreach ($filas as $f) {
        $promoId = (int) $f['id'];
        $stmtProd->execute(['promo_id' => $promoId]);
        $prodsRaw = $stmtProd->fetchAll();

        $productos = [];
        $precioIndividual = 0.0;
        $minCombos = null;

        foreach ($prodsRaw as $pr) {
            $cant = (int) $pr['cantidad'];
            $dispProd = (int) $pr['disponibles'];
            $precioProd = (float) $pr['precio'];
            $precioIndividual += $precioProd * $cant;

            $productos[] = [
                'id' => (int) $pr['id'],
                'nombre' => $pr['nombre'],
                'precio' => $precioProd,
                'unidad_medida' => $pr['unidad_medida'],
                'disponibles' => $dispProd,
                'cantidad' => $cant,
                'imagen' => urlImagenProducto($pr['imagen']),
            ];
        }

        $tsInicio = strtotime($f['fecha_inicio']);
        $tsFin = strtotime($f['fecha_fin']);
        if ($ahora < $tsInicio) {
            $estadoVigencia = 'proxima';
        } elseif ($ahora > $tsFin) {
            $estadoVigencia = 'expirada';
        } else {
            $estadoVigencia = 'vigente';
        }

        $precioCombo = (float) $f['precio'];
        $resultado[] = [
            'id' => $promoId,
            'nombre' => $f['nombre'],
            'descripcion' => $f['descripcion'],
            'descripcion_larga' => $f['descripcion_larga'] ?? '',
            'precio' => $precioCombo,
            'precio_individual' => round($precioIndividual, 2),
            'ahorro' => round(max(0, $precioIndividual - $precioCombo), 2),
            'fecha_inicio' => $f['fecha_inicio'],
            'fecha_fin' => $f['fecha_fin'],
            'estado_vigencia' => $estadoVigencia,
            'imagen' => urlImagenPromocion($f['imagen'] ?? 'placeholder.png'),
            'disponibles' => (int) ($f['disponibles'] ?? 0),
            'productos' => $productos,
        ];
    }

    return $resultado;
}

function validarPromocion(PDO $pdo, array $entrada, ?string $fechaInicioExistente = null): array
{
    $nombre = trim($entrada['nombre'] ?? '');
    $descripcion = trim($entrada['descripcion'] ?? '');
    $descripcionLarga = trim($entrada['descripcion_larga'] ?? '');
    $precio = $entrada['precio'] ?? null;
    $fechaInicioRaw = trim($entrada['fecha_inicio'] ?? '');
    $fechaFinRaw = trim($entrada['fecha_fin'] ?? '');
    $productosRaw = $entrada['productos'] ?? [];

    if (mb_strlen($nombre, 'UTF-8') < 3 || mb_strlen($nombre, 'UTF-8') > 100) {
        responder(['error' => 'El nombre de la promoción debe tener entre 3 y 100 caracteres'], 422);
    }
    if (mb_strlen($descripcion, 'UTF-8') < 3 || mb_strlen($descripcion, 'UTF-8') > 255) {
        responder(['error' => 'La descripción corta debe tener entre 3 y 255 caracteres'], 422);
    }
    if (mb_strlen($descripcionLarga, 'UTF-8') < 5) {
        responder(['error' => 'La descripción larga debe tener al menos 5 caracteres'], 422);
    }
    if (!is_numeric($precio) || (float) $precio <= 0) {
        responder(['error' => 'El precio de la promoción debe ser mayor a 0'], 422);
    }

    $tsInicio = normalizarFechaHora($fechaInicioRaw);
    $tsFin = normalizarFechaHora($fechaFinRaw);
    if ($tsInicio === null || $tsFin === null) {
        responder(['error' => 'Ingresa fechas de inicio y fin válidas'], 422);
    }

    $fechaInicioSql = date('Y-m-d H:i:s', $tsInicio);
    $fechaFinSql = date('Y-m-d H:i:s', $tsFin);

    $cambioFechaInicio = $fechaInicioExistente === null
        || strtotime($fechaInicioExistente) !== $tsInicio;

    $minutoActual = (int) floor(time() / 60) * 60;
    if ($cambioFechaInicio && $tsInicio < $minutoActual) {
        responder(['error' => 'La fecha de inicio no puede ser anterior a la fecha y hora actual'], 422);
    }

    if ($tsFin <= $tsInicio) {
        responder(['error' => 'La fecha final debe ser posterior a la fecha de inicio'], 422);
    }

    if (!is_array($productosRaw) || count($productosRaw) === 0) {
        responder(['error' => 'Selecciona al menos un producto para el combo'], 422);
    }

    $mapaProductos = [];
    foreach ($productosRaw as $item) {
        $pid = (int) ($item['id'] ?? $item['producto_id'] ?? 0);
        $cant = (int) ($item['cantidad'] ?? 0);
        if ($pid <= 0 || $cant <= 0) {
            responder(['error' => 'Todos los productos de la promoción deben tener cantidad mayor a 0'], 422);
        }
        $mapaProductos[$pid] = ($mapaProductos[$pid] ?? 0) + $cant;
    }

    $ids = array_keys($mapaProductos);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmtCheck = $pdo->prepare("SELECT COUNT(*) FROM productos WHERE activo = TRUE AND id_producto IN ({$placeholders})");
    $stmtCheck->execute($ids);
    if ((int) $stmtCheck->fetchColumn() !== count($ids)) {
        responder(['error' => 'Uno o más productos seleccionados no existen'], 422);
    }

    return [
        'nombre' => $nombre,
        'descripcion' => $descripcion,
        'descripcion_larga' => $descripcionLarga,
        'precio' => (float) $precio,
        'fecha_inicio' => $fechaInicioSql,
        'fecha_fin' => $fechaFinSql,
        'productos' => $mapaProductos,
    ];
}

function eliminarArchivoPromocionSiAplica(?string $archivo): void
{
    $nombre = trim($archivo ?? '');
    if ($nombre === '' || $nombre === 'placeholder.png' || preg_match('#^https?://#i', $nombre)) {
        return;
    }
    $ruta = dirname(__DIR__) . '/img/promociones/' . basename($nombre);
    if (is_file($ruta)) {
        @unlink($ruta);
    }
}

$metodo = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    if ($metodo === 'GET') {
        $todas = !empty($_GET['todas']);
        if ($todas) {
            requerirRol(['admin', 'empleado']);
            $pdo = conectar('admin');
        } else {
            $pdo = conectar('cliente');
        }

        if ($id !== null && $id > 0) {
            $stmt = $pdo->prepare('SELECT *, id_promocion AS id FROM promociones WHERE id_promocion = :id AND activo = TRUE');
            $stmt->execute(['id' => $id]);
            $fila = $stmt->fetch();
            if (!$fila) {
                responder(['error' => 'Promoción no encontrada'], 404);
            }
            $lista = enriquecerPromociones($pdo, [$fila]);
            responder($lista[0]);
        }

        if ($todas) {
            $filas = $pdo->query('SELECT *, id_promocion AS id FROM promociones WHERE activo = TRUE ORDER BY id_promocion DESC')->fetchAll();
        } else {
            $filas = $pdo->query('SELECT *, id_promocion AS id FROM promociones WHERE activo = TRUE AND fecha_fin >= NOW() ORDER BY fecha_inicio ASC, id_promocion DESC')->fetchAll();
        }

        responder(enriquecerPromociones($pdo, $filas));
    }

    requerirRol(['admin']);
    $pdo = conectar('admin');

    if ($metodo === 'POST' && !empty($_GET['imagen'])) {
        $promoId = (int) ($_POST['promocion_id'] ?? $id ?? 0);
        if ($promoId <= 0) {
            responder(['error' => 'Falta el id de la promoción'], 400);
        }

        $stmt = $pdo->prepare('SELECT id_promocion AS id, imagen FROM promociones WHERE id_promocion = :id AND activo = TRUE');
        $stmt->execute(['id' => $promoId]);
        $actual = $stmt->fetch();
        if (!$actual) {
            responder(['error' => 'Promoción no encontrada'], 404);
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

        $dirDestino = dirname(__DIR__) . '/img/promociones';
        if (!is_dir($dirDestino)) {
            mkdir($dirDestino, 0775, true);
        }

        $nombreArchivo = 'promo_' . $promoId . '_' . uniqid() . '.' . $ext;
        $rutaDestino = $dirDestino . '/' . $nombreArchivo;

        if (!move_uploaded_file($archivo['tmp_name'], $rutaDestino)) {
            responder(['error' => 'No se pudo guardar la imagen en el servidor'], 500);
        }

        $upd = $pdo->prepare('UPDATE promociones SET imagen = :imagen WHERE id_promocion = :id');
        $upd->execute(['imagen' => $nombreArchivo, 'id' => $promoId]);

        eliminarArchivoPromocionSiAplica($actual['imagen'] ?? '');

        responder([
            'id' => $promoId,
            'imagen' => urlImagenPromocion($nombreArchivo),
        ]);
    }

    switch ($metodo) {
        case 'POST':
            $datos = validarPromocion($pdo, leerJson());

            $pdo->beginTransaction();
            try {
                $ins = $pdo->prepare(
                    'INSERT INTO promociones (nombre, descripcion, descripcion_larga, precio, fecha_inicio, fecha_fin, activo)
                     VALUES (:nombre, :descripcion, :descripcion_larga, :precio, :fecha_inicio, :fecha_fin, TRUE)'
                );
                $ins->execute([
                    'nombre' => $datos['nombre'],
                    'descripcion' => $datos['descripcion'],
                    'descripcion_larga' => $datos['descripcion_larga'],
                    'precio' => $datos['precio'],
                    'fecha_inicio' => $datos['fecha_inicio'],
                    'fecha_fin' => $datos['fecha_fin'],
                ]);
                $nuevoId = (int) $pdo->lastInsertId();

                $insProd = $pdo->prepare('INSERT INTO promocion_productos (id_promocion, id_producto, cantidad) VALUES (:promo_id, :prod_id, :cantidad)');
                foreach ($datos['productos'] as $pid => $cant) {
                    $insProd->execute(['promo_id' => $nuevoId, 'prod_id' => $pid, 'cantidad' => $cant]);
                }

                
                $pdo->prepare('UPDATE promociones pr SET pr.disponibles = COALESCE((SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad)) FROM promocion_productos pp INNER JOIN productos p ON p.id_producto = pp.id_producto WHERE pp.id_promocion = pr.id_promocion), 0) WHERE pr.id_promocion = :id')->execute(['id' => $nuevoId]);

                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }

            $stmt = $pdo->prepare('SELECT *, id_promocion AS id FROM promociones WHERE id_promocion = :id');
            $stmt->execute(['id' => $nuevoId]);
            $creada = enriquecerPromociones($pdo, [$stmt->fetch()])[0];
            responder($creada, 201);
            break;

        case 'PUT':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id de la promoción'], 400);
            }

            $stmtActual = $pdo->prepare('SELECT *, id_promocion AS id FROM promociones WHERE id_promocion = :id AND activo = TRUE');
            $stmtActual->execute(['id' => $id]);
            $actual = $stmtActual->fetch();
            if (!$actual) {
                responder(['error' => 'Promoción no encontrada'], 404);
            }

            $datos = validarPromocion($pdo, leerJson(), $actual['fecha_inicio']);

            $pdo->beginTransaction();
            try {
                $upd = $pdo->prepare(
                    'UPDATE promociones
                     SET nombre = :nombre, descripcion = :descripcion, descripcion_larga = :descripcion_larga,
                         precio = :precio, fecha_inicio = :fecha_inicio, fecha_fin = :fecha_fin
                     WHERE id_promocion = :id'
                );
                $upd->execute([
                    'nombre' => $datos['nombre'],
                    'descripcion' => $datos['descripcion'],
                    'descripcion_larga' => $datos['descripcion_larga'],
                    'precio' => $datos['precio'],
                    'fecha_inicio' => $datos['fecha_inicio'],
                    'fecha_fin' => $datos['fecha_fin'],
                    'id' => $id,
                ]);

                $pdo->prepare('DELETE FROM promocion_productos WHERE id_promocion = :id')->execute(['id' => $id]);
                $insProd = $pdo->prepare('INSERT INTO promocion_productos (id_promocion, id_producto, cantidad) VALUES (:promo_id, :prod_id, :cantidad)');
                foreach ($datos['productos'] as $pid => $cant) {
                    $insProd->execute(['promo_id' => $id, 'prod_id' => $pid, 'cantidad' => $cant]);
                }

                
                $pdo->prepare('UPDATE promociones pr SET pr.disponibles = COALESCE((SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad)) FROM promocion_productos pp INNER JOIN productos p ON p.id_producto = pp.id_producto WHERE pp.id_promocion = pr.id_promocion), 0) WHERE pr.id_promocion = :id')->execute(['id' => $id]);

                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }

            $stmt = $pdo->prepare('SELECT *, id_promocion AS id FROM promociones WHERE id_promocion = :id');
            $stmt->execute(['id' => $id]);
            $actualizada = enriquecerPromociones($pdo, [$stmt->fetch()])[0];
            responder($actualizada);
            break;

        case 'DELETE':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id de la promoción'], 400);
            }

            $stmtImg = $pdo->prepare('SELECT imagen FROM promociones WHERE id_promocion = :id');
            $stmtImg->execute(['id' => $id]);
            $actual = $stmtImg->fetch();
            if (!$actual) {
                responder(['error' => 'Promoción no encontrada'], 404);
            }

            $del = $pdo->prepare('DELETE FROM promociones WHERE id_promocion = :id');
            $del->execute(['id' => $id]);

            eliminarArchivoPromocionSiAplica($actual['imagen'] ?? '');

            http_response_code(204);
            exit;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'Error al procesar las promociones'], 500);
}
