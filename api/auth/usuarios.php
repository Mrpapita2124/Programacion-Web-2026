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
                "SELECT id_usuario AS id, nombre, apellidos, email,
                        CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
                        estado, rol, activo, fecha_creacion AS creado_en
                 FROM usuarios
                 WHERE LOWER(email) LIKE LOWER(:email)
                 ORDER BY id_usuario"
            );
            $stmt->execute(['email' => "%{$email}%"]);
            $usuarios = $stmt->fetchAll();
        } else {
            $usuarios = $pdo->query(
                "SELECT id_usuario AS id, nombre, apellidos, email,
                        CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
                        estado, rol, activo, fecha_creacion AS creado_en
                 FROM usuarios
                 ORDER BY id_usuario"
            )->fetchAll();
        }

        foreach ($usuarios as &$u) {
            $u['id'] = (int) $u['id'];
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
            $stmt = $pdo->prepare('SELECT id_usuario AS id, rol FROM usuarios WHERE id_usuario = :id');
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

        $upd = $pdo->prepare(
            "UPDATE usuarios
             SET nombre = :nombre, apellidos = :apellidos, estado = :estado,
                 telefono = AES_ENCRYPT(:telefono, 'cafeteria4020'), acepta_notificaciones = :notificaciones
             WHERE id_usuario = :id"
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
            "SELECT id_usuario AS id, nombre, apellidos, email,
                    CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
                    estado, rol, acepta_notificaciones, fecha_creacion AS creado_en
             FROM usuarios
             WHERE id_usuario = :id"
        );
        $stmt->execute(['id' => $id]);
        $usuario = $stmt->fetch();

        if (!$usuario) {
            responder(['error' => 'Usuario no encontrado'], 404);
        }

        $usuario['id'] = (int) $usuario['id'];
        $usuario['acepta_notificaciones'] = (bool) $usuario['acepta_notificaciones'];

        responder($usuario);
    } catch (PDOException $e) {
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

        $pdo->beginTransaction();
        try {
            $stmtDevolver = $pdo->prepare(
                "UPDATE productos p
                 INNER JOIN (
                   SELECT producto_id, SUM(cant) AS total_devolver
                   FROM (
                     SELECT pi.id_producto AS producto_id, pi.cantidad AS cant
                     FROM pedido_items pi
                     INNER JOIN pedidos ped ON ped.id_pedido = pi.id_pedido
                     WHERE ped.id_usuario = :uid1 AND ped.estado IN ('pendiente', 'preparando', 'listo')
                     UNION ALL
                     SELECT ppi.id_producto AS producto_id, (pp.cantidad * ppi.cantidad_por_combo) AS cant
                     FROM pedido_promociones pp
                     INNER JOIN pedido_promocion_items ppi ON ppi.id_pedido_promocion = pp.id_pedido_promocion
                     INNER JOIN pedidos ped ON ped.id_pedido = pp.id_pedido
                     WHERE ped.id_usuario = :uid2 AND ped.estado IN ('pendiente', 'preparando', 'listo')
                   ) dev_union
                   GROUP BY producto_id
                 ) dev ON dev.producto_id = p.id_producto
                 SET p.disponibles = p.disponibles + dev.total_devolver"
            );
            $stmtDevolver->execute(['uid1' => $id, 'uid2' => $id]);

            $pdo->exec(
                "UPDATE promociones pr
                 SET pr.disponibles = COALESCE((
                   SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
                   FROM promocion_productos pp
                   INNER JOIN productos p ON p.id_producto = pp.id_producto
                   WHERE pp.id_promocion = pr.id_promocion
                 ), 0)"
            );

            $pdo->prepare(
                "UPDATE pedidos
                 SET estado = 'cancelado'
                 WHERE id_usuario = :id AND estado IN ('pendiente', 'preparando', 'listo')"
            )->execute(['id' => $id]);

            $pdo->prepare('UPDATE pedidos SET id_usuario = NULL WHERE id_usuario = :id')->execute(['id' => $id]);
            $pdo->prepare('DELETE FROM usuarios WHERE id_usuario = :id')->execute(['id' => $id]);

            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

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

    $stmt = $pdo->prepare(
        "INSERT INTO usuarios (nombre, apellidos, email, password, estado, telefono, rol, acepta_terminos, acepta_notificaciones)
         VALUES (:nombre, :apellidos, :email, SHA2(:password, 256), :estado, AES_ENCRYPT(:telefono, 'cafeteria4020'), :rol, 1, :notificaciones)"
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
