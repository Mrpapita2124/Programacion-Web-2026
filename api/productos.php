<?php
require __DIR__ . '/helpers.php';
require __DIR__ . '/db.php';

function generarNombreImagen(string $nombre): string
{
    $slug = strtolower(iconv('UTF-8', 'ASCII//TRANSLIT', $nombre) ?: $nombre);
    $slug = preg_replace('/\s+/', '_', trim($slug));
    return $slug . '.png';
}

function validarProducto(array $d): array
{
    $nombre = trim($d['nombre'] ?? '');
    $categoria = trim($d['categoria'] ?? '');
    $precio = $d['precio'] ?? null;
    $unidadMedida = trim($d['unidad_medida'] ?? '');
    $disponibles = $d['disponibles'] ?? 0;
    $descripcion = trim($d['descripcion'] ?? '');
    $descripcionLarga = trim($d['descripcion_larga'] ?? '');
    $imagen = trim($d['imagen'] ?? '');

    if (
        mb_strlen($nombre, 'UTF-8') < 3 ||
        mb_strlen($nombre, 'UTF-8') > 100 ||
        $categoria === '' ||
        mb_strlen($categoria, 'UTF-8') > 50 ||
        !is_numeric($precio) ||
        (float) $precio <= 0 ||
        !is_numeric($disponibles) ||
        (int) $disponibles < 0
    ) {
        responder(['error' => 'Datos de producto inválidos'], 422);
    }

    return [
        'nombre' => $nombre,
        'categoria' => $categoria,
        'precio' => (float) $precio,
        'unidad_medida' => $unidadMedida,
        'disponibles' => (int) $disponibles,
        'descripcion' => $descripcion,
        'descripcion_larga' => $descripcionLarga,
        'imagen' => $imagen !== '' ? $imagen : generarNombreImagen($nombre),
    ];
}

function obtenerOCrearCategoriaId(PDO $pdo, string $nombreCategoria): int
{
    $stmt = $pdo->prepare('SELECT id FROM categorias WHERE LOWER(nombre) = LOWER(:nombre) LIMIT 1');
    $stmt->execute(['nombre' => $nombreCategoria]);
    $id = $stmt->fetchColumn();
    if ($id !== false) {
        return (int) $id;
    }

    $ins = $pdo->prepare('INSERT INTO categorias (nombre, activo) VALUES (:nombre, TRUE)');
    $ins->execute(['nombre' => $nombreCategoria]);
    return (int) $pdo->lastInsertId();
}

try {
    $pdo = conectar();
    $metodo = $_SERVER['REQUEST_METHOD'];
    $id = isset($_GET['id']) ? (int) $_GET['id'] : null;

    $selectBase = "
        SELECT p.id, p.nombre, COALESCE(MIN(c.nombre), '') AS categoria,
               p.precio, p.unidad_medida, p.disponibles, p.descripcion, p.descripcion_larga,
               COALESCE(
                   (SELECT pi.url FROM producto_imagenes pi WHERE pi.producto_id = p.id ORDER BY pi.orden ASC, pi.id ASC LIMIT 1),
                   p.imagen
               ) AS imagen
        FROM productos p
        LEFT JOIN producto_categoria pc ON pc.producto_id = p.id
        LEFT JOIN categorias c ON c.id = pc.categoria_id AND c.activo = TRUE
    ";

    switch ($metodo) {
        case 'GET':
            if ($id !== null) {
                $stmt = $pdo->prepare("{$selectBase} WHERE p.id = :id AND p.activo = TRUE GROUP BY p.id");
                $stmt->execute(['id' => $id]);
                $producto = $stmt->fetch();

                if (!$producto) {
                    responder(['error' => 'Producto no encontrado'], 404);
                }

                $stmtImgs = $pdo->prepare('SELECT url FROM producto_imagenes WHERE producto_id = :id ORDER BY orden ASC, id ASC');
                $stmtImgs->execute(['id' => $id]);
                $urls = array_map('urlImagenProducto', $stmtImgs->fetchAll(PDO::FETCH_COLUMN));

                $resultado = formatearProducto($producto);
                $resultado['imagenes'] = count($urls) > 0
                    ? $urls
                    : ($resultado['imagen'] !== '' ? [$resultado['imagen']] : []);

                responder($resultado);
            }

            $condiciones = ['p.activo = TRUE'];
            $params = [];

            $categoria = trim($_GET['categoria'] ?? '');
            if ($categoria !== '' && strtolower($categoria) !== 'todas') {
                $condiciones[] = 'EXISTS (
                    SELECT 1 FROM producto_categoria pc2
                    JOIN categorias c2 ON c2.id = pc2.categoria_id
                    WHERE pc2.producto_id = p.id AND LOWER(c2.nombre) = LOWER(:categoria) AND c2.activo = TRUE
                )';
                $params['categoria'] = $categoria;
            }

            $buscar = trim($_GET['buscar'] ?? '');
            if ($buscar !== '') {
                $condiciones[] = '(p.nombre LIKE :buscarNombre OR p.descripcion LIKE :buscarDesc)';
                $params['buscarNombre'] = "%{$buscar}%";
                $params['buscarDesc'] = "%{$buscar}%";
            }

            $where = implode(' AND ', $condiciones);
            $stmt = $pdo->prepare("{$selectBase} WHERE {$where} GROUP BY p.id ORDER BY p.id");
            $stmt->execute($params);

            responder(array_map('formatearProducto', $stmt->fetchAll()));
            break;

        case 'POST':
            $datos = validarProducto(leerJson());
            $categoriaNombre = $datos['categoria'];
            unset($datos['categoria']);

            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare(
                    'INSERT INTO productos (nombre, precio, unidad_medida, disponibles, descripcion, descripcion_larga, imagen, activo)
                     VALUES (:nombre, :precio, :unidad_medida, :disponibles, :descripcion, :descripcion_larga, :imagen, TRUE)'
                );
                $stmt->execute($datos);
                $nuevoId = (int) $pdo->lastInsertId();

                $categoriaId = obtenerOCrearCategoriaId($pdo, $categoriaNombre);
                $stmtPc = $pdo->prepare('INSERT INTO producto_categoria (producto_id, categoria_id) VALUES (:producto_id, :categoria_id)');
                $stmtPc->execute(['producto_id' => $nuevoId, 'categoria_id' => $categoriaId]);

                $stmtImg = $pdo->prepare('INSERT INTO producto_imagenes (producto_id, url, orden) VALUES (:producto_id, :url, 1)');
                $stmtImg->execute(['producto_id' => $nuevoId, 'url' => $datos['imagen']]);

                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }

            responder(formatearProducto(['id' => $nuevoId, 'categoria' => $categoriaNombre] + $datos), 201);
            break;

        case 'PUT':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id'], 400);
            }

            $datos = validarProducto(leerJson());
            $categoriaNombre = $datos['categoria'];
            unset($datos['categoria']);

            $existe = $pdo->prepare('SELECT id FROM productos WHERE id = :id AND activo = TRUE');
            $existe->execute(['id' => $id]);
            if (!$existe->fetch()) {
                responder(['error' => 'Producto no encontrado'], 404);
            }

            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare(
                    'UPDATE productos
                     SET nombre = :nombre, precio = :precio,
                         unidad_medida = :unidad_medida, disponibles = :disponibles,
                         descripcion = :descripcion, descripcion_larga = :descripcion_larga,
                         imagen = :imagen
                     WHERE id = :id'
                );
                $stmt->execute($datos + ['id' => $id]);

                $categoriaId = obtenerOCrearCategoriaId($pdo, $categoriaNombre);
                $pdo->prepare('DELETE FROM producto_categoria WHERE producto_id = :id')->execute(['id' => $id]);
                $pdo->prepare('INSERT INTO producto_categoria (producto_id, categoria_id) VALUES (:producto_id, :categoria_id)')
                    ->execute(['producto_id' => $id, 'categoria_id' => $categoriaId]);

                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }

            responder(formatearProducto(['id' => $id, 'categoria' => $categoriaNombre] + $datos));
            break;

        case 'DELETE':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id'], 400);
            }

            try {
                $stmt = $pdo->prepare('DELETE FROM productos WHERE id = :id');
                $stmt->execute(['id' => $id]);
            } catch (PDOException $e) {
                if ($e->getCode() === '23000') {
                    responder(['error' => 'El producto ya está en pedidos y no se puede eliminar'], 409);
                }
                throw $e;
            }

            if ($stmt->rowCount() === 0) {
                responder(['error' => 'Producto no encontrado'], 404);
            }

            http_response_code(204);
            exit;

        default:
            responder(['error' => 'Método no permitido'], 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'Ocurrió un error en la base de datos'], 500);
}
