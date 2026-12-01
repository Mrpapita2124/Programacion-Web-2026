<?php
function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function leerJson(): array
{
    $datos = json_decode(file_get_contents('php://input'), true);
    return is_array($datos) ? $datos : [];
}

function urlImagenProducto(?string $imagen): string
{
    $archivo = trim($imagen ?? '');
    if ($archivo === '') {
        return '';
    }
    if (preg_match('#^https?://#i', $archivo) || str_starts_with($archivo, '/')) {
        return $archivo;
    }

    $esHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    $protocolo = $esHttps ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $baseApi = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api/productos.php')), '/');

    return "{$protocolo}://{$host}{$baseApi}/img/productos/" . rawurlencode($archivo);
}

function formatearProducto(array $p): array
{
    $p['id'] = (int) $p['id'];
    $p['precio'] = (float) $p['precio'];
    $p['disponibles'] = (int) $p['disponibles'];
    if (array_key_exists('imagen', $p)) {
        $p['imagen'] = urlImagenProducto($p['imagen']);
    }
    return $p;
}
