<?php

function conectar(string $rol = 'cliente'): PDO
{
    static $conexiones = [];
    if (isset($conexiones[$rol])) {
        return $conexiones[$rol];
    }

    $config = require __DIR__ . '/config.php';
    $credenciales = $config['roles'][$rol] ?? $config['roles']['cliente'];
    $dsn = "mysql:host={$config['host']};dbname={$config['db']};charset=utf8mb4";

    $conexiones[$rol] = new PDO($dsn, $credenciales['user'], $credenciales['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    return $conexiones[$rol];
}
