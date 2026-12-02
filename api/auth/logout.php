<?php
require_once dirname(__DIR__) . '/core/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(['error' => 'Método no permitido'], 405);
}

destruirSesionPhp();
responder(['ok' => true]);
