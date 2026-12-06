-- Base de datos: cafeteria_40_20
drop database if exists cafeteria_40_20;
create database cafeteria_40_20;
use cafeteria_40_20;

-- Estructura de tabla usuarios
create table usuarios (
  id_usuario int not null auto_increment primary key,
  nombre varchar(100) not null,
  apellidos varchar(100) not null,
  email varchar(150) not null unique,
  password char(64) not null,
  estado varchar(80) not null,
  telefono varbinary(255) not null,
  rol enum('cliente','empleado','admin') not null default 'cliente',
  acepta_terminos boolean not null default true,
  acepta_notificaciones boolean not null default false,
  activo boolean not null default true,
  fecha_creacion timestamp null default current_timestamp
);

-- Estructura de tabla categorias
create table categorias (
  id_categoria int not null auto_increment primary key,
  nombre varchar(50) not null unique,
  descripcion varchar(255) default null,
  icono varchar(50) not null default 'coffee',
  activo boolean not null default true,
  fecha_creacion timestamp null default current_timestamp
);

-- Estructura de tabla productos
create table productos (
  id_producto int not null auto_increment primary key,
  nombre varchar(100) not null,
  precio decimal(10,2) not null,
  unidad_medida varchar(30) default 'c/u',
  disponibles int not null default 0,
  descripcion varchar(255) default '',
  descripcion_larga text,
  estado enum('activo','baja') not null default 'activo',
  fecha_creacion timestamp null default current_timestamp
);

-- Estructura de tabla producto_categoria (relación N:M entre productos y categorias)
create table producto_categoria (
  id_producto int not null,
  id_categoria int not null,
  primary key (id_producto, id_categoria),
  foreign key (id_producto) references productos (id_producto) on delete cascade,
  foreign key (id_categoria) references categorias (id_categoria) on delete cascade
);


-- Estructura de tabla producto_imagenes
create table producto_imagenes (
  id_producto_imagen int not null auto_increment primary key,
  id_producto int not null,
  url varchar(255) not null,
  orden int not null default 1,
  fecha_creacion timestamp null default current_timestamp,
  foreign key (id_producto) references productos (id_producto) on delete cascade
);

-- Estructura de tabla carritos
create table carritos (
  id_carrito int not null auto_increment primary key,
  id_usuario int default null unique,
  fecha_creacion timestamp null default current_timestamp,
  fecha_actualizacion timestamp null default current_timestamp on update current_timestamp,
  foreign key (id_usuario) references usuarios (id_usuario) on delete cascade
);

-- Estructura de tabla carrito_items
create table carrito_items (
  id_carrito_item int not null auto_increment primary key,
  id_carrito int not null,
  id_producto int not null,
  cantidad int not null default 1,
  fecha_creacion timestamp null default current_timestamp,
  unique key uq_carrito_producto (id_carrito, id_producto),
  foreign key (id_carrito) references carritos (id_carrito) on delete cascade,
  foreign key (id_producto) references productos (id_producto) on delete cascade
);

-- Estructura de tabla pedidos
create table pedidos (
  id_pedido int not null auto_increment primary key,
  id_usuario int default null,
  nombre varchar(100) not null,
  notas text,
  total decimal(10,2) not null,
  estado enum('pendiente','preparando','listo','entregado','cancelado') not null default 'pendiente',
  fecha_realizacion timestamp null default current_timestamp,
  foreign key (id_usuario) references usuarios (id_usuario) on delete set null
);

-- Estructura de tabla pedido_items
create table pedido_items (
  id_pedido_item int not null auto_increment primary key,
  id_pedido int not null,
  id_producto int default null,
  cantidad int not null,
  precio_unitario decimal(10,2) not null,
  foreign key (id_pedido) references pedidos (id_pedido) on delete cascade,
  foreign key (id_producto) references productos (id_producto) on delete set null
);

-- Estructura de tabla promociones (combos)
create table promociones (
  id_promocion int not null auto_increment primary key,
  nombre varchar(100) not null,
  descripcion varchar(255) not null default '',
  descripcion_larga text,
  precio decimal(10,2) not null,
  fecha_inicio datetime not null,
  fecha_fin datetime not null,
  imagen varchar(255) not null default 'placeholder.png',
  disponibles int not null default 0,
  estado enum('pendiente','disponible','terminada','cancelada') not null default 'disponible',
  fecha_creacion timestamp null default current_timestamp
);

-- Estructura de tabla carrito_promociones
create table carrito_promociones (
  id_carrito_promocion int not null auto_increment primary key,
  id_carrito int not null,
  id_promocion int not null,
  cantidad int not null default 1,
  fecha_creacion timestamp null default current_timestamp,
  unique key uq_carrito_promocion (id_carrito, id_promocion),
  foreign key (id_carrito) references carritos (id_carrito) on delete cascade,
  foreign key (id_promocion) references promociones (id_promocion) on delete cascade
);

-- Relación N:M entre promociones y productos (con cantidad por combo)
create table promocion_productos (
  id_promocion int not null,
  id_producto int not null,
  cantidad int not null default 1,
  primary key (id_promocion, id_producto),
  foreign key (id_promocion) references promociones (id_promocion) on delete cascade,
  foreign key (id_producto) references productos (id_producto) on delete cascade
);

-- Promociones incluidas dentro de un pedido
create table pedido_promociones (
  id_pedido_promocion int not null auto_increment primary key,
  id_pedido int not null,
  id_promocion int default null,
  cantidad int not null default 1,
  foreign key (id_pedido) references pedidos (id_pedido) on delete cascade,
  foreign key (id_promocion) references promociones (id_promocion) on delete set null
);

-- Estructura de tabla ubicaciones (sucursales del café)
create table ubicaciones (
  id_ubicacion int not null auto_increment primary key,
  nombre varchar(100) not null,
  direccion varchar(255) not null,
  horario varchar(150) not null,
  telefono varchar(20) default '',
  mapa_url varchar(500) not null,
  imagen varchar(255) not null default 'placeholder.png',
  activo boolean not null default true,
  fecha_creacion timestamp null default current_timestamp
);

