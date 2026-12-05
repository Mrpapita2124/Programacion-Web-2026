<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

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
    $stmt = $pdo->prepare('SELECT id_categoria FROM categorias WHERE LOWER(nombre) = LOWER(:nombre) LIMIT 1');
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
    $metodo = $_SERVER['REQUEST_METHOD'];
    $id = isset($_GET['id']) ? (int) $_GET['id'] : null;

    switch ($metodo) {
        case 'GET':
            $pdo = conectar('cliente');
            if ($id !== null) {
                $stmt = $pdo->prepare('SELECT * FROM vista_catalogo_cliente WHERE id_producto = :id');
                $stmt->execute(['id' => $id]);
                $producto = $stmt->fetch();

                if (!$producto) {
                    responder(['error' => 'Producto no encontrado'], 404);
                }

                $stmtImgs = $pdo->prepare('SELECT id_producto_imagen, url, orden FROM producto_imagenes WHERE id_producto = :id ORDER BY orden ASC, id_producto_imagen ASC');
                $stmtImgs->execute(['id' => $id]);
                $filasImgs = $stmtImgs->fetchAll();

                $imagenesDetalle = array_map(fn($img) => [
                    'id' => (int) $img['id_producto_imagen'],
                    'url' => urlImagenProducto($img['url']),
                    'orden' => (int) $img['orden'],
                ], $filasImgs);

                $urls = array_column($imagenesDetalle, 'url');

                $resultado = formatearProducto($producto);
                $resultado['imagenes'] = count($urls) > 0
                    ? $urls
                    : ($resultado['imagen'] !== '' ? [$resultado['imagen']] : []);
                $resultado['imagenes_detalle'] = $imagenesDetalle;

                responder($resultado);
            }

            $condiciones = ['1 = 1'];
            $params = [];

            $categoria = trim($_GET['categoria'] ?? '');
            if ($categoria !== '' && strtolower($categoria) !== 'todas') {
                $condiciones[] = 'EXISTS (
                    SELECT 1 FROM producto_categoria pc2
                    JOIN categorias c2 ON c2.id_categoria = pc2.id_categoria
                    WHERE pc2.id_producto = vista_catalogo_cliente.id_producto AND LOWER(c2.nombre) = LOWER(:categoria) AND c2.activo = TRUE
                )';
                $params['categoria'] = $categoria;
            }

            $buscar = trim($_GET['buscar'] ?? '');
            if ($buscar !== '') {
                $condiciones[] = '(nombre LIKE :buscarNombre OR descripcion LIKE :buscarDesc)';
                $params['buscarNombre'] = "%{$buscar}%";
                $params['buscarDesc'] = "%{$buscar}%";
            }

            $where = implode(' AND ', $condiciones);
            $stmt = $pdo->prepare("SELECT * FROM vista_catalogo_cliente WHERE {$where} ORDER BY id_producto");
            $stmt->execute($params);

            responder(array_map('formatearProducto', $stmt->fetchAll()));
            break;

        case 'POST':
            requerirRol(['admin']);
            $pdo = conectar('admin');
            $datos = validarProducto(leerJson());
            $categoriaNombre = $datos['categoria'];
            $imagenPrincipal = $datos['imagen'];
            unset($datos['categoria'], $datos['imagen']);

            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare(
                    "INSERT INTO productos (nombre, precio, unidad_medida, disponibles, descripcion, descripcion_larga, estado)
                     VALUES (:nombre, :precio, :unidad_medida, :disponibles, :descripcion, :descripcion_larga, 'activo')"
                );
                $stmt->execute($datos);
                $nuevoId = (int) $pdo->lastInsertId();

                $categoriaId = obtenerOCrearCategoriaId($pdo, $categoriaNombre);
                $stmtPc = $pdo->prepare('INSERT INTO producto_categoria (id_producto, id_categoria) VALUES (:producto_id, :categoria_id)');
                $stmtPc->execute(['producto_id' => $nuevoId, 'categoria_id' => $categoriaId]);

                $stmtImg = $pdo->prepare('INSERT INTO producto_imagenes (id_producto, url, orden) VALUES (:producto_id, :url, 1)');
                $stmtImg->execute(['producto_id' => $nuevoId, 'url' => $imagenPrincipal]);

                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }

            responder(formatearProducto(['id' => $nuevoId, 'categoria' => $categoriaNombre, 'imagen' => $imagenPrincipal] + $datos), 201);
            break;

        case 'PUT':
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id'], 400);
            }

            $entrada = leerJson();

            if (array_key_exists('disponibles', $entrada) && count($entrada) === 1) {
                $sesion = requerirRol(['admin', 'empleado']);
                $pdo = conectar($sesion['rol']);

                $existe = $pdo->prepare("SELECT id_producto FROM productos WHERE id_producto = :id AND estado = 'activo'");
                $existe->execute(['id' => $id]);
                if (!$existe->fetch()) {
                    responder(['error' => 'Producto no encontrado'], 404);
                }

                $disp = $entrada['disponibles'];
                if (!is_numeric($disp) || (int) $disp < 0) {
                    responder(['error' => 'La cantidad disponible debe ser 0 o mayor'], 422);
                }
                $stmt = $pdo->prepare('UPDATE productos SET disponibles = :disponibles WHERE id_producto = :id');
                $stmt->execute(['disponibles' => (int) $disp, 'id' => $id]);
                responder(['id' => $id, 'disponibles' => (int) $disp]);
            }

            requerirRol(['admin']);
            $pdo = conectar('admin');

            $existe = $pdo->prepare("SELECT id_producto FROM productos WHERE id_producto = :id AND estado = 'activo'");
            $existe->execute(['id' => $id]);
            if (!$existe->fetch()) {
                responder(['error' => 'Producto no encontrado'], 404);
            }
            $datos = validarProducto($entrada);
            $categoriaNombre = $datos['categoria'];
            $imagenEnviada = trim($entrada['imagen'] ?? '');
            unset($datos['categoria'], $datos['imagen']);

            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare(
                    'UPDATE productos
                     SET nombre = :nombre, precio = :precio,
                         unidad_medida = :unidad_medida, disponibles = :disponibles,
                         descripcion = :descripcion, descripcion_larga = :descripcion_larga
                     WHERE id_producto = :id'
                );
                $stmt->execute($datos + ['id' => $id]);

                $categoriaId = obtenerOCrearCategoriaId($pdo, $categoriaNombre);
                $pdo->prepare('DELETE FROM producto_categoria WHERE id_producto = :id')->execute(['id' => $id]);
                $pdo->prepare('INSERT INTO producto_categoria (id_producto, id_categoria) VALUES (:producto_id, :categoria_id)')
                    ->execute(['producto_id' => $id, 'categoria_id' => $categoriaId]);

                if ($imagenEnviada !== '') {
                    $stmtFirstImg = $pdo->prepare('SELECT id_producto_imagen FROM producto_imagenes WHERE id_producto = :id ORDER BY orden ASC, id_producto_imagen ASC LIMIT 1');
                    $stmtFirstImg->execute(['id' => $id]);
                    $firstImgId = $stmtFirstImg->fetchColumn();
                    if ($firstImgId !== false) {
                        $pdo->prepare('UPDATE producto_imagenes SET url = :url WHERE id_producto_imagen = :img_id')
                            ->execute(['url' => $imagenEnviada, 'img_id' => (int) $firstImgId]);
                    } else {
                        $pdo->prepare('INSERT INTO producto_imagenes (id_producto, url, orden) VALUES (:id, :url, 1)')
                            ->execute(['id' => $id, 'url' => $imagenEnviada]);
                    }
                }

                $stmtPrincipal = $pdo->prepare('SELECT url FROM producto_imagenes WHERE id_producto = :id ORDER BY orden ASC, id_producto_imagen ASC LIMIT 1');
                $stmtPrincipal->execute(['id' => $id]);
                $imagenPrincipal = $stmtPrincipal->fetchColumn() ?: '';

                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }

            responder(formatearProducto(['id' => $id, 'categoria' => $categoriaNombre, 'imagen' => $imagenPrincipal] + $datos));
            break;

        case 'DELETE':
            requerirRol(['admin']);
            $pdo = conectar('admin');
            if ($id === null || $id <= 0) {
                responder(['error' => 'Falta el id'], 400);
            }

            $stmt = $pdo->prepare("UPDATE productos SET estado = 'baja' WHERE id_producto = :id AND estado = 'activo'");
            $stmt->execute(['id' => $id]);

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
