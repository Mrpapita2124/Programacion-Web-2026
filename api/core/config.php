<?php

// Rellena estos 4 datos con los de tu panel de InfinityFree (MySQL Databases)
$ifHost = 'sql210.infinityfree.com';
$ifDb   = 'if0_43590462_cafeteria';
$ifUser = 'if0_43590462';
$ifPass = 'Jarce212';

return [
    'host' => $ifHost,
    'db'   => $ifDb,
    'roles' => [
        'cliente' => [
            'user' => $ifUser,
            'pass' => $ifPass,
        ],
        'admin' => [
            'user' => $ifUser,
            'pass' => $ifPass,
        ],
    ],
];