<?php
require __DIR__ . '/helpers.php';
require __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(['error' => 'Método no permitido'], 405);
}

$entrada = leerJson();
$nombre = trim($entrada['nombre'] ?? '');
$apellidos = trim($entrada['apellidos'] ?? '');
$email = trim($entrada['email'] ?? '');
$password = (string) ($entrada['password'] ?? '');
$estado = trim($entrada['estado'] ?? '');
$telefono = preg_replace('/\s+/', '', trim($entrada['telefono'] ?? ''));
$aceptaTerminos = !empty($entrada['terminos']);
$aceptaNotificaciones = !empty($entrada['notificaciones']) ? 1 : 0;

if (mb_strlen($nombre, 'UTF-8') < 2 || mb_strlen($apellidos, 'UTF-8') < 2) {
    responder(['error' => 'Nombre y apellidos son obligatorios'], 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    responder(['error' => 'El correo electrónico no es válido'], 422);
}

if (strlen($password) < 8 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
    responder(['error' => 'La contraseña debe tener al menos 8 caracteres, una letra y un número'], 422);
}

if ($estado === '' || $estado === 'Default text') {
    responder(['error' => 'Selecciona un estado válido'], 422);
}

if (!preg_match('/^\d{10}$/', $telefono)) {
    responder(['error' => 'El teléfono debe tener exactamente 10 dígitos'], 422);
}

if (!$aceptaTerminos) {
    responder(['error' => 'Debes aceptar los términos y condiciones'], 422);
}

try {
    $pdo = conectar();

    $existe = $pdo->prepare('SELECT id FROM usuarios WHERE email = :email LIMIT 1');
    $existe->execute(['email' => $email]);
    if ($existe->fetch()) {
        responder(['error' => 'Este correo electrónico ya está registrado'], 409);
    }

    $pdo->exec("SET SESSION block_encryption_mode = 'aes-256-ecb'");

    $stmt = $pdo->prepare(
        'INSERT INTO usuarios (nombre, apellidos, email, password, estado, telefono, rol, acepta_terminos, acepta_notificaciones)
         VALUES (:nombre, :apellidos, :email, :password, :estado, :telefono, :rol, 1, :notificaciones)'
    );
    $stmt->execute([
        'nombre' => $nombre,
        'apellidos' => $apellidos,
        'email' => $email,
        'password' => $password,
        'estado' => $estado,
        'telefono' => $telefono,
        'rol' => 'cliente',
        'notificaciones' => $aceptaNotificaciones,
    ]);

    responder([
        'id' => (int) $pdo->lastInsertId(),
        'nombre' => $nombre,
        'apellidos' => $apellidos,
        'email' => $email,
        'rol' => 'cliente',
    ], 201);
} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(['error' => 'No se pudo registrar el usuario'], 500);
}
