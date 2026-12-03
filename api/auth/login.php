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
    $pdo->exec("SET SESSION block_encryption_mode = 'aes-256-ecb'");

    $stmt = $pdo->prepare(
        "SELECT id_usuario AS id, nombre, apellidos, email, password,
                CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
                estado, rol, acepta_notificaciones, activo
         FROM usuarios
         WHERE email = :email
         LIMIT 1"
    );
    $stmt->execute(['email' => $email]);
    $fila = $stmt->fetch();

    if (!$fila) {
        responder(['error' => 'No existe una cuenta con ese correo electrónico'], 401);
    }

    if (!$fila['activo']) {
        responder(['error' => 'Esta cuenta está desactivada'], 401);
    }

    $hashIngresado = hash('sha256', $password);
    if (!hash_equals((string) $fila['password'], $hashIngresado)) {
        responder(['error' => 'Contraseña incorrecta'], 401);
    }

    unset($fila['password'], $fila['activo']);
    $fila['id'] = (int) $fila['id'];
    $fila['acepta_notificaciones'] = (bool) $fila['acepta_notificaciones'];

    guardarSesionPhp($fila['id'], (string) $fila['rol']);

    responder($fila);
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'No se pudo iniciar sesión'], 500);
}
