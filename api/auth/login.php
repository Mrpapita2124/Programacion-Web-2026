<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(['error' => 'Método no permitido'], 405);
}

$entrada = leerJson();
$email = trim($entrada['email'] ?? '');
$password = (string) ($entrada['password'] ?? '');

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
    responder(['error' => 'Ingresa un correo y contraseña válidos'], 422);
}

try {
    $pdo = conectar();
    $stmt = $pdo->prepare('CALL iniciar_sesion(:email, :password)');
    $stmt->execute([
        'email' => $email,
        'password' => $password,
    ]);
    $fila = $stmt->fetch();
    $stmt->closeCursor();

    if (!$fila || $fila['resultado'] !== 'OK') {
        $mensaje = $fila['resultado'] ?? 'Credenciales inválidas';
        responder(['error' => $mensaje], 401);
    }

    unset($fila['resultado']);
    $fila['id'] = (int) $fila['id_usuario'];
    unset($fila['id_usuario']);
    if (array_key_exists('fecha_creacion', $fila)) {
        $fila['creado_en'] = $fila['fecha_creacion'];
        unset($fila['fecha_creacion']);
    }
    $fila['acepta_notificaciones'] = (bool) $fila['acepta_notificaciones'];

    guardarSesionPhp($fila['id'], (string) $fila['rol']);

    responder($fila);
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'No se pudo iniciar sesión'], 500);
}
