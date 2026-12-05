<?php

date_default_timezone_set('America/Mazatlan');

$envPath = dirname(__DIR__, 2) . '/.env';
if (is_file($envPath)) {
    foreach (file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $linea) {
        $linea = trim($linea);
        if ($linea === '' || str_starts_with($linea, '#') || !str_contains($linea, '=')) {
            continue;
        }
        [$clave, $valor] = explode('=', $linea, 2);
        $clave = trim($clave);
        $valor = trim($valor, " \t\n\r\0\x0B\"'");
        if ($clave !== '' && !array_key_exists($clave, $_ENV)) {
            $_ENV[$clave] = $valor;
        }
    }
}

return [
    'host' => $_ENV['DB_HOST'] ?? 'localhost',
    'db'   => $_ENV['DB_NAME'] ?? 'cafeteria_40_20',
    'aes_key' => $_ENV['APP_AES_KEY'] ?? '',
    'roles' => [
        'cliente' => [
            'user' => $_ENV['DB_CLIENTE_USER'] ?? 'cafeteria_cliente',
            'pass' => $_ENV['DB_CLIENTE_PASS'] ?? '',
        ],
        'empleado' => [
            'user' => $_ENV['DB_EMPLEADO_USER'] ?? 'cafeteria_empleado',
            'pass' => $_ENV['DB_EMPLEADO_PASS'] ?? '',
        ],
        'admin' => [
            'user' => $_ENV['DB_ADMIN_USER'] ?? 'cafeteria_staff',
            'pass' => $_ENV['DB_ADMIN_PASS'] ?? '',
        ],
    ],
];
