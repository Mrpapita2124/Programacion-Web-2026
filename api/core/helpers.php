<?php
function responder($datos, $codigo = 200)
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function iniciarSesionPhp(): void
{
    if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
        session_set_cookie_params([
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function guardarSesionPhp(int $usuarioId, string $rol): void
{
    iniciarSesionPhp();
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
    }
    $_SESSION['usuario_id'] = $usuarioId;
    $_SESSION['rol'] = $rol;
}

function destruirSesionPhp(): void
{
    iniciarSesionPhp();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'] ?? '',
            $params['secure'] ?? false,
            $params['httponly'] ?? true
        );
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
}

function obtenerSesionPhp(): ?array
{
    iniciarSesionPhp();
    if (empty($_SESSION['usuario_id']) || empty($_SESSION['rol'])) {
        return null;
    }
    return [
        'id' => (int) $_SESSION['usuario_id'],
        'rol' => (string) $_SESSION['rol'],
    ];
}

function requerirSesion(): array
{
    $sesion = obtenerSesionPhp();
    if (!$sesion) {
        responder(['error' => 'Debes iniciar sesión para realizar esta acción'], 401);
    }
    return $sesion;
}

function requerirRol(array $rolesPermitidos): array
{
    $sesion = requerirSesion();
    if (!in_array($sesion['rol'], $rolesPermitidos, true)) {
        responder(['error' => 'No tienes permisos para realizar esta acción'], 403);
    }
    return $sesion;
}

function leerJson(): array
{
    $datos = json_decode(file_get_contents('php://input'), true);
    return is_array($datos) ? $datos : [];
}

function urlImagenCarpeta(?string $imagen, string $carpeta = 'productos'): string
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
    $scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/api/catalogo/productos.php');
    if (preg_match('#^(.*?/api)(?:/|$)#', $scriptName, $m)) {
        $baseApi = $m[1];
    } else {
        $baseApi = rtrim(dirname($scriptName), '/');
    }

    return "{$protocolo}://{$host}{$baseApi}/img/{$carpeta}/" . rawurlencode($archivo);
}

function urlImagenProducto(?string $imagen): string
{
    return urlImagenCarpeta($imagen, 'productos');
}

function urlImagenUbicacion(?string $imagen): string
{
    return urlImagenCarpeta($imagen ?: 'placeholder.png', 'ubicaciones');
}

function urlImagenPromocion(?string $imagen): string
{
    return urlImagenCarpeta($imagen ?: 'placeholder.png', 'promociones');
}

function formatearProducto(array $p): array
{
    $p['id'] = (int) ($p['id'] ?? $p['id_producto'] ?? 0);
    unset($p['id_producto']);
    if (array_key_exists('categoria', $p)) {
        $p['categoria'] = $p['categoria'] ?? '';
    }
    $p['precio'] = (float) $p['precio'];
    $p['disponibles'] = (int) $p['disponibles'];
    if (array_key_exists('imagen', $p)) {
        $p['imagen'] = urlImagenProducto($p['imagen'] ?? '');
    }
    return $p;
}
