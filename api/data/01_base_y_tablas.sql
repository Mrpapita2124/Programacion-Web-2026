-- Base de datos: cafeteria_40_20
DROP DATABASE IF EXISTS cafeteria_40_20;
CREATE DATABASE cafeteria_40_20;
USE cafeteria_40_20;

-- Estructura de tabla usuarios
CREATE TABLE usuarios (
  id_usuario int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  apellidos varchar(100) NOT NULL,
  email varchar(150) NOT NULL UNIQUE,
  password char(64) NOT NULL,
  estado varchar(80) NOT NULL,
  telefono varbinary(255) NOT NULL,
  rol enum('cliente','empleado','admin') NOT NULL DEFAULT 'cliente',
  acepta_terminos BOOLEAN NOT NULL DEFAULT TRUE,
  acepta_notificaciones BOOLEAN NOT NULL DEFAULT FALSE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Estructura de tabla categorias
CREATE TABLE categorias (
  id_categoria int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(50) NOT NULL UNIQUE,
  descripcion varchar(255) DEFAULT NULL,
  icono varchar(50) NOT NULL DEFAULT 'coffee',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Estructura de tabla productos
CREATE TABLE productos (
  id_producto int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  precio decimal(10,2) NOT NULL,
  unidad_medida varchar(30) DEFAULT 'c/u',
  disponibles int NOT NULL DEFAULT 0,
  descripcion varchar(255) DEFAULT '',
  descripcion_larga text,
  estado enum('activo','baja') NOT NULL DEFAULT 'activo',
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Estructura de tabla producto_categoria (relación N:M entre productos y categorias)
CREATE TABLE producto_categoria (
  id_producto int NOT NULL,
  id_categoria int NOT NULL,
  PRIMARY KEY (id_producto, id_categoria),
  FOREIGN KEY (id_producto) REFERENCES productos (id_producto) ON DELETE CASCADE,
  FOREIGN KEY (id_categoria) REFERENCES categorias (id_categoria) ON DELETE CASCADE
);


-- Estructura de tabla producto_imagenes
CREATE TABLE producto_imagenes (
  id_producto_imagen int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_producto int NOT NULL,
  url varchar(255) NOT NULL,
  orden int NOT NULL DEFAULT 1,
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_producto) REFERENCES productos (id_producto) ON DELETE CASCADE
);

-- Estructura de tabla carritos
CREATE TABLE carritos (
  id_carrito int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_usuario int DEFAULT NULL UNIQUE,
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario) ON DELETE CASCADE
);

-- Estructura de tabla carrito_items
CREATE TABLE carrito_items (
  id_carrito_item int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_carrito int NOT NULL,
  id_producto int NOT NULL,
  cantidad int NOT NULL DEFAULT 1,
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_carrito_producto (id_carrito, id_producto),
  FOREIGN KEY (id_carrito) REFERENCES carritos (id_carrito) ON DELETE CASCADE,
  FOREIGN KEY (id_producto) REFERENCES productos (id_producto) ON DELETE CASCADE
);

-- Estructura de tabla pedidos
CREATE TABLE pedidos (
  id_pedido int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_usuario int DEFAULT NULL,
  nombre varchar(100) NOT NULL,
  notas text,
  total decimal(10,2) NOT NULL,
  estado enum('pendiente','preparando','listo','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
  fecha_realizacion timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario) ON DELETE SET NULL
);

-- Estructura de tabla pedido_items
CREATE TABLE pedido_items (
  id_pedido_item int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_pedido int NOT NULL,
  id_producto int DEFAULT NULL,
  cantidad int NOT NULL,
  precio_unitario decimal(10,2) NOT NULL,
  FOREIGN KEY (id_pedido) REFERENCES pedidos (id_pedido) ON DELETE CASCADE,
  FOREIGN KEY (id_producto) REFERENCES productos (id_producto) ON DELETE SET NULL
);

-- Estructura de tabla promociones (combos)
CREATE TABLE promociones (
  id_promocion int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  descripcion varchar(255) NOT NULL DEFAULT '',
  descripcion_larga text,
  precio decimal(10,2) NOT NULL,
  fecha_inicio datetime NOT NULL,
  fecha_fin datetime NOT NULL,
  imagen varchar(255) NOT NULL DEFAULT 'placeholder.png',
  disponibles int NOT NULL DEFAULT 0,
  estado enum('pendiente','disponible','terminada','cancelada') NOT NULL DEFAULT 'disponible',
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Estructura de tabla carrito_promociones
CREATE TABLE carrito_promociones (
  id_carrito_promocion int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_carrito int NOT NULL,
  id_promocion int NOT NULL,
  cantidad int NOT NULL DEFAULT 1,
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_carrito_promocion (id_carrito, id_promocion),
  FOREIGN KEY (id_carrito) REFERENCES carritos (id_carrito) ON DELETE CASCADE,
  FOREIGN KEY (id_promocion) REFERENCES promociones (id_promocion) ON DELETE CASCADE
);

-- Relación N:M entre promociones y productos (con cantidad por combo)
CREATE TABLE promocion_productos (
  id_promocion int NOT NULL,
  id_producto int NOT NULL,
  cantidad int NOT NULL DEFAULT 1,
  PRIMARY KEY (id_promocion, id_producto),
  FOREIGN KEY (id_promocion) REFERENCES promociones (id_promocion) ON DELETE CASCADE,
  FOREIGN KEY (id_producto) REFERENCES productos (id_producto) ON DELETE CASCADE
);

-- Promociones incluidas dentro de un pedido
CREATE TABLE pedido_promociones (
  id_pedido_promocion int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id_pedido int NOT NULL,
  id_promocion int DEFAULT NULL,
  cantidad int NOT NULL DEFAULT 1,
  FOREIGN KEY (id_pedido) REFERENCES pedidos (id_pedido) ON DELETE CASCADE,
  FOREIGN KEY (id_promocion) REFERENCES promociones (id_promocion) ON DELETE SET NULL
);

-- Estructura de tabla ubicaciones (sucursales del café)
CREATE TABLE ubicaciones (
  id_ubicacion int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  direccion varchar(255) NOT NULL,
  horario varchar(150) NOT NULL,
  telefono varchar(20) DEFAULT '',
  mapa_url varchar(500) NOT NULL,
  imagen varchar(255) NOT NULL DEFAULT 'placeholder.png',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_creacion timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

