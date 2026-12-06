<?php
require_once dirname(__DIR__) . '/core/helpers.php';
require_once dirname(__DIR__) . '/core/db.php';

$metodo = $_SERVER['REQUEST_METHOD'];

if ($metodo === 'GET') {
    requerirRol(['admin']);
    try {
        $pdo = conectar('admin');
        $pdo->exec("SET SESSION block_encryption_mode = 'aes-256-ecb'");
        $email = trim($_GET['email'] ?? '');

        if ($email !== '') {
            $stmt = $pdo->prepare(
                "SELECT id_usuario, nombre, apellidos, email,
                        CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
                        estado, rol, activo, fecha_creacion
                 FROM usuarios
                 WHERE LOWER(email) LIKE LOWER(:email)
                 ORDER BY id_usuario"
            );
            $stmt->execute(['email' => "%{$email}%"]);
            $usuarios = $stmt->fetchAll();
        } else {
            $usuarios = $pdo->query(
                "SELECT id_usuario, nombre, apellidos, email,
                        CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
                        estado, rol, activo, fecha_creacion
                 FROM usuarios
                 ORDER BY id_usuario"
            )->fetchAll();
        }

        foreach ($usuarios as &$u) {
            $u['id'] = (int) $u['id_usuario'];
            unset($u['id_usuario']);
            $u['creado_en'] = $u['fecha_creacion'];
            unset($u['fecha_creacion']);
            $u['activo'] = (bool) $u['activo'];
        }
        unset($u);

        responder($usuarios);
    } catch (PDOException $e) {
        error_log($e->getMessage());
        responder(['error' => 'No se pudieron consultar los usuarios'], 500);
    }
}

if ($metodo === 'PUT') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        responder(['error' => 'Falta el id del usuario'], 400);
    }

    $entrada = leerJson();

    if (array_key_exists('rol', $entrada)) {
        requerirRol(['admin']);
        $nuevoRol = trim($entrada['rol'] ?? '');
        if (!in_array($nuevoRol, ['cliente', 'empleado'], true)) {
            responder(['error' => 'El rol solo puede cambiarse a cliente o empleado'], 422);
        }

        try {
            $pdo = conectar('admin');
            $stmt = $pdo->prepare('SELECT id_usuario, rol FROM usuarios WHERE id_usuario = :id');
            $stmt->execute(['id' => $id]);
            $actual = $stmt->fetch();

            if (!$actual) {
                responder(['error' => 'Usuario no encontrado'], 404);
            }

            if ($actual['rol'] === 'admin') {
                responder(['error' => 'No se puede modificar el rol de un administrador'], 422);
            }

            $upd = $pdo->prepare('UPDATE usuarios SET rol = :rol WHERE id_usuario = :id');
            $upd->execute(['rol' => $nuevoRol, 'id' => $id]);

            responder(['id' => $id, 'rol' => $nuevoRol]);
        } catch (PDOException $e) {
            error_log($e->getMessage());
            responder(['error' => 'No se pudo actualizar el rol'], 500);
        }
    }

    $sesion = requerirSesion();
    if ($sesion['id'] !== $id && $sesion['rol'] !== 'admin') {
        responder(['error' => 'No tienes permisos para modificar este perfil'], 403);
    }

    $nombre = trim($entrada['nombre'] ?? '');
    $apellidos = trim($entrada['apellidos'] ?? '');
    $estado = trim($entrada['estado'] ?? '');
    $telefono = preg_replace('/\s+/', '', trim($entrada['telefono'] ?? ''));
    $aceptaNotificaciones = !empty($entrada['notificaciones']) ? 1 : 0;

    if (mb_strlen($nombre, 'UTF-8') < 2 || mb_strlen($apellidos, 'UTF-8') < 2) {
        responder(['error' => 'Nombre y apellidos son obligatorios'], 422);
    }

    if ($estado === '' || $estado === 'Default text') {
        responder(['error' => 'Selecciona un estado válido'], 422);
    }

    if (!preg_match('/^\d{10}$/', $telefono)) {
        responder(['error' => 'El teléfono debe tener exactamente 10 dígitos'], 422);
    }

    try {
        $pdo = conectar('cliente');
        $pdo->exec("SET SESSION block_encryption_mode = 'aes-256-ecb'");

        $existeTel = $pdo->prepare('SELECT id_usuario FROM usuarios WHERE telefono = AES_ENCRYPT(:telefono, @aes_key) AND id_usuario <> :id LIMIT 1');
        $existeTel->execute(['telefono' => $telefono, 'id' => $id]);
        if ($existeTel->fetch()) {
            responder(['error' => 'Este número de teléfono ya está registrado'], 409);
        }

        $upd = $pdo->prepare(
            'UPDATE usuarios
             SET nombre = :nombre, apellidos = :apellidos, estado = :estado,
                 telefono = :telefono, acepta_notificaciones = :notificaciones
             WHERE id_usuario = :id'
        );
        $upd->execute([
            'nombre' => $nombre,
            'apellidos' => $apellidos,
            'estado' => $estado,
            'telefono' => $telefono,
            'notificaciones' => $aceptaNotificaciones,
            'id' => $id,
        ]);

        $stmt = $pdo->prepare(
            "SELECT id_usuario, nombre, apellidos, email,
                    CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
                    estado, rol, acepta_notificaciones, fecha_creacion
             FROM usuarios
             WHERE id_usuario = :id"
        );
        $stmt->execute(['id' => $id]);
        $usuario = $stmt->fetch();

        if (!$usuario) {
            responder(['error' => 'Usuario no encontrado'], 404);
        }

        $usuario['id'] = (int) $usuario['id_usuario'];
        unset($usuario['id_usuario']);
        $usuario['creado_en'] = $usuario['fecha_creacion'];
        unset($usuario['fecha_creacion']);
        $usuario['acepta_notificaciones'] = (bool) $usuario['acepta_notificaciones'];

        responder($usuario);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            responder(['error' => 'Este número de teléfono ya está registrado'], 409);
        }
        error_log($e->getMessage());
        responder(['error' => 'No se pudo actualizar el perfil'], 500);
    }
}

if ($metodo === 'DELETE') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id <= 0) {
        responder(['error' => 'Falta el id del usuario'], 400);
    }

    $sesion = requerirSesion();
    if ($sesion['id'] !== $id && $sesion['rol'] !== 'admin') {
        responder(['error' => 'No tienes permisos para eliminar esta cuenta'], 403);
    }

    try {
        $pdo = conectar('cliente');
        $existe = $pdo->prepare('SELECT id_usuario FROM usuarios WHERE id_usuario = :id');
        $existe->execute(['id' => $id]);
        if (!$existe->fetch()) {
            responder(['error' => 'Usuario no encontrado'], 404);
        }

        $stmt = $pdo->prepare('CALL eliminar_usuario(:id)');
        $stmt->execute(['id' => $id]);
        $stmt->closeCursor();

        if ($sesion['id'] === $id) {
            destruirSesionPhp();
        }

        http_response_code(204);
        exit;
    } catch (PDOException $e) {
        error_log($e->getMessage());
        responder(['error' => 'No se pudo eliminar la cuenta'], 500);
    }
}

if ($metodo !== 'POST') {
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

    $existe = $pdo->prepare('SELECT id_usuario FROM usuarios WHERE email = :email LIMIT 1');
    $existe->execute(['email' => $email]);
    if ($existe->fetch()) {
        responder(['error' => 'Este correo electrónico ya está registrado'], 409);
    }

    $pdo->exec("SET SESSION block_encryption_mode = 'aes-256-ecb'");

    $existeTel = $pdo->prepare('SELECT id_usuario FROM usuarios WHERE telefono = AES_ENCRYPT(:telefono, @aes_key) LIMIT 1');
    $existeTel->execute(['telefono' => $telefono]);
    if ($existeTel->fetch()) {
        responder(['error' => 'Este número de teléfono ya está registrado'], 409);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO usuarios (nombre, apellidos, email, password, estado, telefono, acepta_terminos, acepta_notificaciones)
         VALUES (:nombre, :apellidos, :email, :password, :estado, :telefono, 1, :notificaciones)'
    );
    $stmt->execute([
        'nombre' => $nombre,
        'apellidos' => $apellidos,
        'email' => $email,
        'password' => $password,
        'estado' => $estado,
        'telefono' => $telefono,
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
    if ($e->getCode() === '23000') {
        $msg = str_contains($e->getMessage(), 'telefono')
            ? 'Este número de teléfono ya está registrado'
            : 'Este correo electrónico ya está registrado';
        responder(['error' => $msg], 409);
    }
    error_log($e->getMessage());
    responder(['error' => 'No se pudo registrar el usuario'], 500);
}
