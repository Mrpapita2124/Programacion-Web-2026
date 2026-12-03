<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

$metodo = $_SERVER['REQUEST_METHOD'];

try {
    requerirRol(['admin']);
    $pdo = conectar('admin');

    if ($metodo === 'POST') {
        $productoId = (int) ($_POST['producto_id'] ?? 0);
        if ($productoId <= 0) {
            responder(['error' => 'Falta el id del producto'], 400);
        }

        $existe = $pdo->prepare('SELECT id_producto FROM productos WHERE id_producto = :id');
        $existe->execute(['id' => $productoId]);
        if (!$existe->fetch()) {
            responder(['error' => 'Producto no encontrado'], 404);
        }

        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM producto_imagenes WHERE id_producto = :id');
        $countStmt->execute(['id' => $productoId]);
        $actuales = (int) $countStmt->fetchColumn();

        if ($actuales >= 5) {
            responder(['error' => 'Cada producto puede tener máximo 5 imágenes'], 422);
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

        $dirDestino = dirname(__DIR__) . '/img/productos';
        if (!is_dir($dirDestino)) {
            mkdir($dirDestino, 0775, true);
        }

        $nombreArchivo = 'prod_' . $productoId . '_' . uniqid() . '.' . $ext;
        $rutaDestino = $dirDestino . '/' . $nombreArchivo;

        if (!move_uploaded_file($archivo['tmp_name'], $rutaDestino)) {
            responder(['error' => 'No se pudo guardar la imagen en el servidor'], 500);
        }

        $maxOrdenStmt = $pdo->prepare('SELECT COALESCE(MAX(orden), 0) FROM producto_imagenes WHERE id_producto = :id');
        $maxOrdenStmt->execute(['id' => $productoId]);
        $nuevoOrden = (int) $maxOrdenStmt->fetchColumn() + 1;

        $ins = $pdo->prepare('INSERT INTO producto_imagenes (id_producto, url, orden) VALUES (:pid, :url, :orden)');
        $ins->execute(['pid' => $productoId, 'url' => $nombreArchivo, 'orden' => $nuevoOrden]);
        $nuevoId = (int) $pdo->lastInsertId();

        responder([
            'id' => $nuevoId,
            'url' => urlImagenProducto($nombreArchivo),
            'orden' => $nuevoOrden,
        ], 201);
    }

    if ($metodo === 'DELETE') {
        $imagenId = isset($_GET['id']) ? (int) $_GET['id'] : 0;
        if ($imagenId <= 0) {
            responder(['error' => 'Falta el id de la imagen'], 400);
        }

        $stmt = $pdo->prepare('SELECT id_producto_imagen AS id, url FROM producto_imagenes WHERE id_producto_imagen = :id');
        $stmt->execute(['id' => $imagenId]);
        $img = $stmt->fetch();
        if (!$img) {
            responder(['error' => 'Imagen no encontrada'], 404);
        }

        $del = $pdo->prepare('DELETE FROM producto_imagenes WHERE id_producto_imagen = :id');
        $del->execute(['id' => $imagenId]);

        $archivo = $img['url'];
        if ($archivo !== 'placeholder.png' && !preg_match('#^https?://#i', $archivo)) {
            $uso = $pdo->prepare('SELECT COUNT(*) FROM producto_imagenes WHERE url = :url');
            $uso->execute(['url' => $archivo]);
            if ((int) $uso->fetchColumn() === 0) {
                $ruta = dirname(__DIR__) . '/img/productos/' . basename($archivo);
                if (is_file($ruta)) {
                    @unlink($ruta);
                }
            }
        }

        http_response_code(204);
        exit;
    }

    responder(['error' => 'Método no permitido'], 405);
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'Error al gestionar las imágenes'], 500);
}
