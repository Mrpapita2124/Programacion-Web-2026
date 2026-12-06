drop database if exists cafeteria_40_20;
create database cafeteria_40_20;
use cafeteria_40_20;

create table usuarios (
  id_usuario int not null auto_increment primary key,
  nombre varchar(100) not null,
  apellidos varchar(100) not null,
  email varchar(150) not null unique,
  password char(64) not null,
  estado varchar(80) not null,
  telefono varbinary(255) not null unique,
  rol enum('cliente','empleado','admin') not null default 'cliente',
  acepta_terminos boolean not null default true,
  acepta_notificaciones boolean not null default false,
  activo boolean not null default true,
  fecha_creacion timestamp null default current_timestamp
);

create table categorias (
  id_categoria int not null auto_increment primary key,
  nombre varchar(50) not null unique,
  descripcion varchar(255) default null,
  icono varchar(50) not null default 'coffee',
  activo boolean not null default true,
  fecha_creacion timestamp null default current_timestamp
);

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

create table producto_categoria (
  id_producto int not null,
  id_categoria int not null,
  primary key (id_producto, id_categoria),
  foreign key (id_producto) references productos (id_producto) on delete cascade,
  foreign key (id_categoria) references categorias (id_categoria) on delete cascade
);

create table producto_imagenes (
  id_producto_imagen int not null auto_increment primary key,
  id_producto int not null,
  url varchar(255) not null,
  orden int not null default 1,
  fecha_creacion timestamp null default current_timestamp,
  foreign key (id_producto) references productos (id_producto) on delete cascade
);

create table carritos (
  id_carrito int not null auto_increment primary key,
  id_usuario int default null unique,
  fecha_creacion timestamp null default current_timestamp,
  fecha_actualizacion timestamp null default current_timestamp on update current_timestamp,
  foreign key (id_usuario) references usuarios (id_usuario) on delete cascade
);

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

create table pedido_items (
  id_pedido_item int not null auto_increment primary key,
  id_pedido int not null,
  id_producto int default null,
  cantidad int not null,
  precio_unitario decimal(10,2) not null,
  foreign key (id_pedido) references pedidos (id_pedido) on delete cascade,
  foreign key (id_producto) references productos (id_producto) on delete set null
);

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

create table promocion_productos (
  id_promocion int not null,
  id_producto int not null,
  cantidad int not null default 1,
  primary key (id_promocion, id_producto),
  foreign key (id_promocion) references promociones (id_promocion) on delete cascade,
  foreign key (id_producto) references productos (id_producto) on delete cascade
);

create table pedido_promociones (
  id_pedido_promocion int not null auto_increment primary key,
  id_pedido int not null,
  id_promocion int default null,
  cantidad int not null default 1,
  foreign key (id_pedido) references pedidos (id_pedido) on delete cascade,
  foreign key (id_promocion) references promociones (id_promocion) on delete set null
);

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

set @aes_key = 'cafeteria4020';
insert into usuarios (nombre, apellidos, email, password, estado, telefono, rol, acepta_terminos, acepta_notificaciones) values
  ('Admin', '40-20 Café', 'admin@cafeteria4020.com', 'Admin1234', 'Baja California Sur', '6120000000', 'admin', true, false);

insert into categorias (id_categoria, nombre, descripcion, icono, activo) values
  (1, 'bebidas frías', 'Opciones refrescantes y frappés', 'snowflake', true),
  (2, 'calientes', 'Café recién hecho para cada momento', 'coffee', true),
  (3, 'postres', 'Recién horneados para acompañar', 'cake-slice', true),
  (4, 'extras', 'Personaliza tu pedido a tu gusto', 'cup-soda', true),
  (5, 'snacks', 'Opciones saladas para acompañar tu bebida', 'sandwich', true);

insert into productos (id_producto, nombre, precio, unidad_medida, disponibles, descripcion, descripcion_larga, estado) values
  (1, 'Coldbrew', 50.00, 'c/u', 18, 'concentrado fuerte de café en frio', 'Extracción lenta en frío durante más de 16 horas con granos seleccionados de tueste medio. Ofrece un perfil suave, baja acidez y notas intensas a cacao y caramelo, servido sobre hielo.', 'activo'),
  (2, 'Frapucchino', 80.00, 'c/u', 14, 'capucchino frio con mucho hielo', 'Bebida helada batida al momento con espresso recién extraído, leche cremosa y hielo triturado. Coronada con crema batida ligera y un toque de jarabe de chocolate.', 'activo'),
  (3, 'Limonada', 35.00, 'c/u', 25, 'puede ser mineral o natural', 'Refrescante combinación de jugo de limón recién exprimido con el equilibrio justo de dulzor. Disponible con agua natural purificada o agua mineral burbujeante sobre abundante hielo.', 'activo'),
  (4, 'Horchata', 45.00, 'c/u', 20, 'lecha entera o leche deslactosada', 'Tradicional agua fresca de arroz preparada artesanalmente con un toque de canela y vainilla. Puedes pedirla con leche entera o leche deslactosada para una textura aún más cremosa.', 'activo'),
  (5, 'Matcha', 45.00, 'c/u', 0, 'puede ser en frio o en caliente', 'Té verde matcha ceremonial batido cuidadosamente para conservar su sabor herbal y antioxidantes naturales. Disfrútalo bien frío con hielo o en su versión caliente.', 'activo'),
  (6, 'Capucchino', 70.00, 'c/u', 22, 'café con leche y mucha espuma', 'Clásico italiano preparado con un shot de espresso intenso, leche vaporizada y una generosa capa de microespuma aterciopelada, espolvoreado con cacao o canela.', 'activo'),
  (7, 'Latte', 45.00, 'c/u', 30, 'café con leche texturizada', 'Balance perfecto entre la intensidad de nuestro espresso de la casa y leche suavemente texturizada al vapor, ideal para disfrutar una taza cálida, cremosa y reconfortante.', 'activo'),
  (8, 'Matcha Latte', 60.00, 'c/u', 15, 'matcha con leche texturizada', 'Matcha japonés de alta calidad integrado con leche vaporizada y una ligera espuma en la superficie. Suave, aromático y con un dulzor equilibrado.', 'activo'),
  (9, 'Matcha Natural', 70.00, 'c/u', 12, 'matcha al natural', 'Infusión pura de té verde matcha en agua caliente a la temperatura exacta para resaltar sus notas herbales, umami natural y energía limpia sin aditivos.', 'activo'),
  (10, 'Chai', 45.00, 'c/u', 19, 'puede ser en frio o caliente', 'Mezcla aromática de té negro con especias tradicionales como canela, cardamomo, jengibre y clavo, combinada con leche cremosa. Disponible caliente o en las rocas.', 'activo'),
  (11, 'Dirty Chai', 65.00, 'c/u', 14, 'chai con espresso, puede ser en caliente o frio', 'La fusión ideal para amantes del sabor intenso: nuestro chai especiado combinado con un shot doble de espresso recién molido y leche vaporizada o fría con hielo.', 'activo'),
  (12, 'Americano', 35.00, 'c/u', 35, 'café rebajado con agua', 'Doble carga de espresso suavizada con agua caliente purificada, manteniendo el aroma profundo y la crema característica del grano recién molido.', 'activo'),
  (13, 'Flat White', 60.00, 'c/u', 0, 'café con leche sin espumar', 'Bebida de sabor concentrado elaborada con ristretto doble y una fina capa de leche sedosa sin exceso de espuma, resaltando el carácter del café.', 'activo'),
  (14, 'Espresso', 35.00, 'c/u', 40, 'extracto puro de café', 'Extracción concentrada a alta presión con cuerpo denso, crema dorada y notas tostadas persistentes. La esencia pura de nuestro café de especialidad.', 'activo'),
  (15, 'Espresso Martini', 70.00, 'c/u', 0, 'espresso con vodka', 'Coctel clásico de la casa agitado con espresso recién hecho, vodka premium y licor de café, servido con una espuma suave y granos tostados decorativos.', 'activo'),
  (16, 'Espresso Doble', 55.00, 'c/u', 28, 'extracto puro de café', 'Doble dosis de extracción pura de café de especialidad, pensada para quienes buscan máxima intensidad, aroma envolvente y energía duradera.', 'activo'),
  (17, 'Espresso Maquiato', 40.00, 'c/u', 21, 'extracto de café con espuma de leche', 'Shot de espresso intenso manchado delicadamente con una cucharada de espuma de leche vaporizada para suavizar ligeramente su acidez sin perder fuerza.', 'activo'),
  (18, 'Cupcakes', 35.00, 'c/u', 12, 'deliciosos pastelillos horneados', 'Esponjosos pastelillos horneados diariamente con mantequilla natural y vainilla, decorados con betún artesanal suave. El acompañamiento dulce ideal para tu café.', 'activo'),
  (19, 'Pastel Frio', 40.00, 'pz', 0, 'rebanada de pastel húmedo y frío', 'Generosa rebanada de bizcocho suave humedecido y refrigerado con relleno cremoso de fruta y cobertura ligera, servida bien fría.', 'activo'),
  (20, 'Pay de Queso', 40.00, 'pz', 9, 'cremoso pay con base de galleta', 'Rebanada de cheesecake horneado de textura cremosa sobre una base crujiente de galleta dorada, terminado con un toque fresco de frutos rojos.', 'activo'),
  (21, 'Pan Dulce', 25.00, 'pz', 16, 'pan dulce tradicional recién horneado', 'Selección de panadería tradicional recién salida del horno con corteza dorada y miga suave, perfecto para disfrutar con un americano o latte caliente.', 'activo'),
  (22, 'Conchas', 25.00, 'pz', 18, 'concha tradicional de vainilla o chocolate', 'Clásico pan dulce mexicano suave y esponjoso cubierto con costra crujiente de azúcar sabor vainilla o chocolate, horneado cada mañana.', 'activo'),
  (23, 'Flan', 20.00, 'pz', 11, 'flan casero tradicional con caramelo', 'Postre casero de textura suave y cremosa elaborado con leche, huevo y vainilla natural, bañado en caramelo líquido dorado.', 'activo'),
  (24, 'Jarabes', 15.00, 'oz', 50, 'variedad de sabores para endulzar', 'Porción de 1 oz de jarabe saborizado para personalizar tu bebida fría o caliente. Disponible en vainilla, caramelo, avellana y crema irlandesa.', 'activo'),
  (25, 'Agua 600ml', 20.00, '600ml', 24, 'agua mineral o natural embotellada', 'Botella individual de 600 ml bien fría, ideal para hidratarte o acompañar tu espresso. Puedes elegir entre agua natural purificada o mineral.', 'activo'),
  (26, 'Agua 1L', 35.00, '1L', 16, 'agua mineral o natural embotellada', 'Presentación familiar o para compartir de 1 litro bien fría, disponible en versión natural purificada o mineral con gas.', 'activo'),
  (27, 'Refresco', 30.00, '355ml', 22, 'refresco embotellado de sabor o cola', 'Lata de 355 ml servida bien fría para acompañar tus snacks o postres favoritos. Pregunta por los sabores disponibles en barra.', 'activo'),
  (28, 'Oz de Espresso', 25.00, 'oz', 45, 'shot adicional de café espresso', 'Carga extra de 1 oz de espresso recién extraído para intensificar el sabor y el nivel de cafeína de cualquier bebida de la carta.', 'activo'),
  (29, 'Oz de Leche', 15.00, 'oz', 40, 'porción extra de leche a elección', 'Porción adicional de 1 oz de leche fría o vaporizada para ajustar la cremosidad de tu café. Disponible entera, deslactosada o vegetal.', 'activo'),
  (30, 'Oz de Alcohol', 55.00, 'oz', 20, 'porción extra de licor a elección', 'Onza adicional de destilado o licor para darle un toque especial y cálido a tu café o bebida fría preparada en barra.', 'activo'),
  (31, 'Cerveza', 45.00, '355ml', 0, 'Tecate, Indio o Modelo bien fría', 'Cerveza nacional en presentación de 355 ml servida bien fría directamente de cava. Elige entre Tecate, Indio o Modelo.', 'activo'),
  (32, 'Bagel', 65.00, 'c/u', 12, 'Pan bagel tostado con queso crema', 'Bagel artesanal recién horneado, ligeramente tostado y servido con queso crema suave.', 'activo');

insert into producto_categoria (id_producto, id_categoria) values
  (1, 1),
  (2, 1),
  (3, 1),
  (4, 1),
  (5, 1),
  (6, 2),
  (7, 2),
  (8, 2),
  (9, 2),
  (10, 2),
  (11, 2),
  (12, 2),
  (13, 2),
  (14, 2),
  (15, 2),
  (16, 2),
  (17, 2),
  (18, 3),
  (19, 3),
  (20, 3),
  (21, 3),
  (22, 3),
  (23, 3),
  (24, 4),
  (25, 4),
  (26, 4),
  (27, 4),
  (28, 4),
  (29, 4),
  (30, 4),
  (31, 4),
  (32, 5);

insert into producto_imagenes (id_producto, url, orden) values
  (1, 'coldbrew.png', 1),
  (1, 'coldbrew_2.png', 2),
  (1, 'coldbrew_3.png', 3),
  (1, 'coldbrew_4.png', 4),
  (1, 'coldbrew_5.png', 5),
  (1, 'coldbrew_6.png', 6),
  (2, 'frapucchino.png', 1),
  (2, 'frapucchino_2.png', 2),
  (2, 'frapucchino_3.png', 3),
  (2, 'frapucchino_4.png', 4),
  (2, 'placeholder.png', 5),
  (2, 'frapucchino_6.png', 6),
  (3, 'limonada.png', 1),
  (3, 'placeholder.png', 2),
  (3, 'placeholder.png', 3),
  (3, 'placeholder.png', 4),
  (3, 'placeholder.png', 5),
  (3, 'placeholder.png', 6),
  (4, 'horchata.png', 1),
  (4, 'placeholder.png', 2),
  (4, 'placeholder.png', 3),
  (4, 'placeholder.png', 4),
  (4, 'placeholder.png', 5),
  (4, 'placeholder.png', 6),
  (5, 'matcha.png', 1),
  (5, 'placeholder.png', 2),
  (5, 'placeholder.png', 3),
  (5, 'placeholder.png', 4),
  (5, 'placeholder.png', 5),
  (5, 'placeholder.png', 6),
  (6, 'capucchino.png', 1),
  (6, 'placeholder.png', 2),
  (6, 'placeholder.png', 3),
  (6, 'placeholder.png', 4),
  (6, 'placeholder.png', 5),
  (6, 'placeholder.png', 6),
  (7, 'latte.png', 1),
  (7, 'placeholder.png', 2),
  (7, 'placeholder.png', 3),
  (7, 'placeholder.png', 4),
  (7, 'placeholder.png', 5),
  (7, 'placeholder.png', 6),
  (8, 'matcha_latte.png', 1),
  (8, 'placeholder.png', 2),
  (8, 'placeholder.png', 3),
  (8, 'placeholder.png', 4),
  (8, 'placeholder.png', 5),
  (8, 'placeholder.png', 6),
  (9, 'matcha_natural.png', 1),
  (9, 'placeholder.png', 2),
  (9, 'placeholder.png', 3),
  (9, 'placeholder.png', 4),
  (9, 'placeholder.png', 5),
  (9, 'placeholder.png', 6),
  (10, 'chai.png', 1),
  (10, 'placeholder.png', 2),
  (10, 'placeholder.png', 3),
  (10, 'placeholder.png', 4),
  (10, 'placeholder.png', 5),
  (10, 'placeholder.png', 6),
  (11, 'dirty_chai.png', 1),
  (11, 'placeholder.png', 2),
  (11, 'placeholder.png', 3),
  (11, 'placeholder.png', 4),
  (11, 'placeholder.png', 5),
  (11, 'placeholder.png', 6),
  (12, 'americano.png', 1),
  (12, 'placeholder.png', 2),
  (12, 'placeholder.png', 3),
  (12, 'placeholder.png', 4),
  (12, 'placeholder.png', 5),
  (12, 'placeholder.png', 6),
  (13, 'flat_white.png', 1),
  (13, 'placeholder.png', 2),
  (13, 'placeholder.png', 3),
  (13, 'placeholder.png', 4),
  (13, 'placeholder.png', 5),
  (13, 'placeholder.png', 6),
  (14, 'espresso.png', 1),
  (14, 'placeholder.png', 2),
  (14, 'placeholder.png', 3),
  (14, 'placeholder.png', 4),
  (14, 'placeholder.png', 5),
  (14, 'placeholder.png', 6),
  (15, 'espresso_martini.png', 1),
  (15, 'placeholder.png', 2),
  (15, 'placeholder.png', 3),
  (15, 'placeholder.png', 4),
  (15, 'placeholder.png', 5),
  (15, 'placeholder.png', 6),
  (16, 'espresso_doble.png', 1),
  (16, 'placeholder.png', 2),
  (16, 'placeholder.png', 3),
  (16, 'placeholder.png', 4),
  (16, 'placeholder.png', 5),
  (16, 'placeholder.png', 6),
  (17, 'espresso_maquiato.png', 1),
  (17, 'placeholder.png', 2),
  (17, 'placeholder.png', 3),
  (17, 'placeholder.png', 4),
  (17, 'placeholder.png', 5),
  (17, 'placeholder.png', 6),
  (18, 'cupcakes.png', 1),
  (18, 'placeholder.png', 2),
  (18, 'placeholder.png', 3),
  (18, 'placeholder.png', 4),
  (18, 'placeholder.png', 5),
  (18, 'placeholder.png', 6),
  (19, 'pastel_frio.png', 1),
  (19, 'placeholder.png', 2),
  (19, 'placeholder.png', 3),
  (19, 'placeholder.png', 4),
  (19, 'placeholder.png', 5),
  (19, 'placeholder.png', 6),
  (20, 'pay_de_queso.png', 1),
  (20, 'placeholder.png', 2),
  (20, 'placeholder.png', 3),
  (20, 'placeholder.png', 4),
  (20, 'placeholder.png', 5),
  (20, 'placeholder.png', 6),
  (21, 'pan_dulce.png', 1),
  (21, 'placeholder.png', 2),
  (21, 'placeholder.png', 3),
  (21, 'placeholder.png', 4),
  (21, 'placeholder.png', 5),
  (21, 'placeholder.png', 6),
  (22, 'conchas.png', 1),
  (22, 'placeholder.png', 2),
  (22, 'placeholder.png', 3),
  (22, 'placeholder.png', 4),
  (22, 'placeholder.png', 5),
  (22, 'placeholder.png', 6),
  (23, 'flan.png', 1),
  (23, 'placeholder.png', 2),
  (23, 'placeholder.png', 3),
  (23, 'placeholder.png', 4),
  (23, 'placeholder.png', 5),
  (23, 'placeholder.png', 6),
  (24, 'jarabes.png', 1),
  (24, 'placeholder.png', 2),
  (24, 'placeholder.png', 3),
  (24, 'placeholder.png', 4),
  (24, 'placeholder.png', 5),
  (24, 'placeholder.png', 6),
  (25, 'agua_600ml.png', 1),
  (25, 'placeholder.png', 2),
  (25, 'placeholder.png', 3),
  (25, 'placeholder.png', 4),
  (25, 'placeholder.png', 5),
  (25, 'placeholder.png', 6),
  (26, 'agua_1l.png', 1),
  (26, 'placeholder.png', 2),
  (26, 'placeholder.png', 3),
  (26, 'placeholder.png', 4),
  (26, 'placeholder.png', 5),
  (26, 'placeholder.png', 6),
  (27, 'refresco.png', 1),
  (27, 'placeholder.png', 2),
  (27, 'placeholder.png', 3),
  (27, 'placeholder.png', 4),
  (27, 'placeholder.png', 5),
  (27, 'placeholder.png', 6),
  (28, 'oz_de_espresso.png', 1),
  (28, 'placeholder.png', 2),
  (28, 'placeholder.png', 3),
  (28, 'placeholder.png', 4),
  (28, 'placeholder.png', 5),
  (28, 'placeholder.png', 6),
  (29, 'oz_de_leche.png', 1),
  (29, 'placeholder.png', 2),
  (29, 'placeholder.png', 3),
  (29, 'placeholder.png', 4),
  (29, 'placeholder.png', 5),
  (29, 'placeholder.png', 6),
  (30, 'oz_de_alcohol.png', 1),
  (30, 'placeholder.png', 2),
  (30, 'placeholder.png', 3),
  (30, 'placeholder.png', 4),
  (30, 'placeholder.png', 5),
  (30, 'placeholder.png', 6),
  (31, 'cerveza.png', 1),
  (31, 'placeholder.png', 2),
  (31, 'placeholder.png', 3),
  (31, 'placeholder.png', 4),
  (31, 'placeholder.png', 5),
  (31, 'placeholder.png', 6),
  (32, 'bagel.png', 1),
  (32, 'placeholder.png', 2),
  (32, 'placeholder.png', 3),
  (32, 'placeholder.png', 4),
  (32, 'placeholder.png', 5),
  (32, 'placeholder.png', 6);

insert into promociones (id_promocion, nombre, descripcion, descripcion_larga, precio, fecha_inicio, fecha_fin, estado) values
  (1, 'Combo Mañanero 40-20', '1 Latte + 1 Bagel recién tostado a precio especial', 'Arranca tu día con nuestro clásico Latte caliente de leche texturizada acompañado de un Bagel artesanal recién tostado con queso crema suave.', 95.00, now() - interval 1 day, now() + interval 90 day, 'disponible'),
  (2, 'Combo Dúo Frío', '2 Frapucchinos + 2 Conchas tradicionales para compartir', 'Ideal para compartir una tarde fresca: incluye dos Frapucchinos batidos al momento con crema batida y dos Conchas recién horneadas de vainilla o chocolate.', 175.00, now() - interval 1 day, now() + interval 90 day, 'disponible'),
  (3, 'Combo Tarde Dulce', '1 Coldbrew + 1 Pay de Queso + 1 Cupcake artesanal', 'La combinación perfecta entre notas intensas de nuestro Coldbrew extraído por 16 horas, una rebanada de Pay de Queso con frutos rojos y un Cupcake de vainilla.', 105.00, now() - interval 1 day, now() + interval 90 day, 'disponible');

insert into promocion_productos (id_promocion, id_producto, cantidad) values
  (1, 7, 1),
  (1, 32, 1),
  (2, 2, 2),
  (2, 22, 2),
  (3, 1, 1),
  (3, 20, 1),
  (3, 18, 1);

insert into ubicaciones (id_ubicacion, nombre, direccion, horario, telefono, mapa_url, imagen, activo) values
  (1, 'Sucursal Malecón', 'Paseo Álvaro Obregón #420, Zona Centro, La Paz, B.C.S.', 'Lunes a Domingo: 7:00 AM - 10:00 PM', '6121310955', 'https://www.google.com/maps/search/?api=1&query=Malecon+La+Paz+Baja+California+Sur', 'placeholder.png', true),
  (2, 'Sucursal Centro Histórico', 'Calle Francisco I. Madero #115, Centro, La Paz, B.C.S.', 'Lunes a Sábado: 7:30 AM - 9:30 PM', '6121204020', 'https://www.google.com/maps/search/?api=1&query=Centro+Historico+La+Paz+Baja+California+Sur', 'placeholder.png', true),
  (3, 'Sucursal Universidad', 'Blvd. Forjadores de Sudcalifornia #3010, Mezquitito, La Paz, B.C.S.', 'Lunes a Viernes: 6:30 AM - 9:00 PM · Sáb: 8:00 AM - 4:00 PM', '6121454020', 'https://www.google.com/maps/search/?api=1&query=UABCS+La+Paz+Baja+California+Sur', 'placeholder.png', true);

-- Devuelve las categorías activas que tienen al menos un producto activo
delimiter $$
create procedure obtenerSeccionesActivas()
begin
  -- Agrupa por categoría para evitar duplicados si tiene varios productos
  select c.id_categoria, c.nombre, c.descripcion, c.icono
  from categorias c
  inner join producto_categoria pc on pc.id_categoria = c.id_categoria
  inner join productos p on p.id_producto = pc.id_producto
  where c.activo = true and p.estado = 'activo'
  group by c.id_categoria, c.nombre, c.descripcion, c.icono
  order by c.id_categoria;
end $$
delimiter ;

set session block_encryption_mode = 'aes-256-ecb';

delimiter $$
create trigger proteger_usuario_insert
before insert on usuarios
for each row
begin
  if @aes_key is null or @aes_key = '' then
    signal sqlstate '45000' set message_text = 'Clave de cifrado @aes_key no configurada en la sesión';
  end if;
  set new.password = sha2(new.password, 256);
  set new.telefono = aes_encrypt(new.telefono, @aes_key);
end $$
delimiter ;

delimiter $$
create trigger proteger_usuario_update
before update on usuarios
for each row
begin
  if new.password <> old.password then
    set new.password = sha2(new.password, 256);
  end if;
  if new.telefono <> old.telefono then
    if @aes_key is null or @aes_key = '' then
      signal sqlstate '45000' set message_text = 'Clave de cifrado @aes_key no configurada en la sesión';
    end if;
    set new.telefono = aes_encrypt(new.telefono, @aes_key);
  end if;
end $$
delimiter ;

-- Verifica si una contraseña coincide con el hash SHA-256 guardado
delimiter $$
create procedure verificar_contrasena(
  in email_dado varchar(150),
  in contrasena_verificar varchar(255)
)
begin
  declare contrasena_usuario char(64);
  -- Obtiene el hash de la contraseña registrada para ese correo
  set contrasena_usuario = (select password from usuarios where email = email_dado);
  -- Compara existencia del usuario y coincidencia del hash SHA-256
  if contrasena_usuario is null then
    select 'El usuario no existe' as resultado;
  elseif contrasena_usuario = sha2(contrasena_verificar, 256) then
    select 'Contrase�a v�lida' as resultado;
  else
    select 'Contrase�a incorrecta' as resultado;
  end if;
end $$
delimiter ;

-- Lista todos los usuarios con el campo teléfono descifrado mediante @aes_key
delimiter $$
create procedure ver_usuarios_descifrados()
begin
  set session block_encryption_mode = 'aes-256-ecb';
  -- Consulta los usuarios descifrando el teléfono almacenado con AES
  select
    id,
    nombre,
    apellidos,
    email,
    cast(aes_decrypt(telefono, @aes_key) as char) as telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion as creado_en
  from usuarios;
end $$
delimiter ;

-- Consulta un usuario específico por correo con su teléfono descifrado
delimiter $$
create procedure ver_usuario_descifrado(
  in email_dado varchar(150)
)
begin
  set session block_encryption_mode = 'aes-256-ecb';
  -- Filtra por correo y descifra el teléfono
  select
    id,
    nombre,
    apellidos,
    email,
    cast(aes_decrypt(telefono, @aes_key) as char) as telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion as creado_en
  from usuarios
  where email = email_dado;
end $$
delimiter ;
-- Valida credenciales de inicio de sesión y devuelve los datos del usuario descifrados
delimiter $$
create procedure iniciar_sesion(
  in email_dado varchar(150),
  in contrasena_verificar varchar(255)
)
begin
  declare usuario_id int default null;
  declare contrasena_guardada char(64) default null;

  -- Busca el usuario activo por correo y guarda su hash
  select id_usuario, password
  into usuario_id, contrasena_guardada
  from usuarios
  where email = email_dado and activo = true
  limit 1;

  -- Verifica existencia, contraseña y retorna los datos si es válida
  if usuario_id is null then
    select 'El usuario no existe' as resultado;
  elseif contrasena_guardada <> sha2(contrasena_verificar, 256) then
    select 'Contraseña incorrecta' as resultado;
  else
    set session block_encryption_mode = 'aes-256-ecb';
    select
      'OK' as resultado,
      id_usuario,
      nombre,
      apellidos,
      email,
      cast(aes_decrypt(telefono, @aes_key) as char) as telefono,
      estado,
      rol,
      acepta_notificaciones,
      fecha_creacion
    from usuarios
    where id_usuario = usuario_id;
  end if;
end $$
delimiter ;

-- Elimina un usuario devolviendo primero el stock de sus pedidos pendientes
delimiter $$
create procedure eliminar_usuario(in uid int)
begin
  -- Revierte toda la operación si ocurre cualquier error SQL
  declare exit handler for sqlexception
  begin
    rollback;
    resignal;
  end;

  start transaction;

  -- Regresa a productos.disponibles las unidades de pedidos pendientes (productos sueltos + combos)
  update productos p
  inner join (
    select producto_id, sum(cant) as total_devolver
    from (
      select pi.id_producto as producto_id, pi.cantidad as cant
      from pedido_items pi
      inner join pedidos ped on ped.id_pedido = pi.id_pedido
      where ped.id_usuario = uid and ped.estado = 'pendiente'
      union all
      select ppr.id_producto as producto_id, (pp.cantidad * ppr.cantidad) as cant
      from pedido_promociones pp
      inner join promocion_productos ppr on ppr.id_promocion = pp.id_promocion
      inner join pedidos ped on ped.id_pedido = pp.id_pedido
      where ped.id_usuario = uid and ped.estado = 'pendiente'
    ) dev_union
    group by producto_id
  ) dev on dev.producto_id = p.id_producto
  set p.disponibles = p.disponibles + dev.total_devolver;

  -- Marca como cancelados los pedidos pendientes del usuario
  update pedidos
  set estado = 'cancelado'
  where id_usuario = uid and estado = 'pendiente';

  -- Elimina finalmente la cuenta del usuario
  delete from usuarios where id_usuario = uid;

  commit;
end $$
delimiter ;

-- Procesa un pedido desde el carrito, descuenta stock, recalcula combos y limpia el carrito
delimiter $$
create procedure realizar_pedido(
  in cid int,
  in uid int,
  in nombre_pedido varchar(100),
  in notas_pedido text
)
begin
  declare nuevo_pedido_id int;
  declare total_productos decimal(10,2) default 0.00;
  declare total_promos decimal(10,2) default 0.00;
  declare total_calculado decimal(10,2) default 0.00;
  declare items_solicitados int default 0;
  declare prods_validos int default 0;
  declare promos_validas int default 0;
  declare promos_fuera_fecha int default 0;
  declare sin_stock int default 0;

  -- Revierte el pedido completo si falla alguna validación o escritura
  declare exit handler for sqlexception
  begin
    rollback;
    resignal;
  end;

  start transaction;

  -- Verifica que el carrito tenga al menos un producto o promoción
  set items_solicitados = (select count(*) from carrito_items where id_carrito = cid)
                        + (select count(*) from carrito_promociones where id_carrito = cid);
  if items_solicitados = 0 then
    signal sqlstate '45000' set message_text = 'El carrito no puede estar vacío';
  end if;

  -- Cuenta cuántos productos y promociones del carrito están activos y vigentes
  select count(*) into prods_validos
  from carrito_items ci
  inner join productos p on p.id_producto = ci.id_producto and p.estado = 'activo'
  where ci.id_carrito = cid and ci.cantidad > 0;

  select count(*) into promos_validas
  from carrito_promociones cp
  inner join promociones pr on pr.id_promocion = cp.id_promocion
    and pr.estado in ('pendiente', 'disponible')
    and now() between pr.fecha_inicio and pr.fecha_fin
  where cp.id_carrito = cid
    and cp.cantidad > 0
    and exists (select 1 from promocion_productos pp where pp.id_promocion = pr.id_promocion);

  -- Si algún ítem no es válido, distingue si fue por vigencia expirada o por dato inválido
  if (prods_validos + promos_validas) <> items_solicitados then
    select count(*) into promos_fuera_fecha
    from carrito_promociones cp
    inner join promociones pr on pr.id_promocion = cp.id_promocion and pr.estado <> 'cancelada'
    where cp.id_carrito = cid and now() not between pr.fecha_inicio and pr.fecha_fin;

    if promos_fuera_fecha > 0 then
      signal sqlstate '45000' set message_text = 'Una o más promociones del carrito no están vigentes actualmente';
    end if;

    signal sqlstate '45000' set message_text = 'Uno o más productos, promociones o cantidades son inválidos';
  end if;

  -- Comprueba que exista stock suficiente sumando demanda directa y demanda por combos
  select count(*) into sin_stock
  from (
    select producto_id, sum(cant) as total_pedida
    from (
      select ci.id_producto as producto_id, ci.cantidad as cant
      from carrito_items ci
      where ci.id_carrito = cid
      union all
      select pp.id_producto as producto_id, (cp.cantidad * pp.cantidad) as cant
      from carrito_promociones cp
      inner join promocion_productos pp on pp.id_promocion = cp.id_promocion
      where cp.id_carrito = cid
    ) demanda
    group by producto_id
  ) req
  inner join productos p on p.id_producto = req.producto_id
  where p.disponibles < req.total_pedida or p.estado <> 'activo';

  if sin_stock > 0 then
    signal sqlstate '45000' set message_text = 'No hay suficientes existencias para cubrir los productos o combos del pedido';
  end if;

  -- Calcula el total del pedido con precios vigentes de productos y promociones
  select ifnull(sum(p.precio * ci.cantidad), 0.00) into total_productos
  from carrito_items ci
  inner join productos p on p.id_producto = ci.id_producto
  where ci.id_carrito = cid;

  select ifnull(sum(pr.precio * cp.cantidad), 0.00) into total_promos
  from carrito_promociones cp
  inner join promociones pr on pr.id_promocion = cp.id_promocion
  where cp.id_carrito = cid;

  set total_calculado = total_productos + total_promos;

  -- Inserta la cabecera del pedido y sus líneas de detalle (productos y combos)
  insert into pedidos (id_usuario, nombre, notas, total, estado)
  values (uid, nombre_pedido, notas_pedido, total_calculado, 'pendiente');
  set nuevo_pedido_id = last_insert_id();

  insert into pedido_items (id_pedido, id_producto, cantidad, precio_unitario)
  select nuevo_pedido_id, p.id_producto, ci.cantidad, p.precio
  from carrito_items ci
  inner join productos p on p.id_producto = ci.id_producto
  where ci.id_carrito = cid;

  insert into pedido_promociones (id_pedido, id_promocion, cantidad)
  select nuevo_pedido_id, pr.id_promocion, cp.cantidad
  from carrito_promociones cp
  inner join promociones pr on pr.id_promocion = cp.id_promocion
  where cp.id_carrito = cid;

  -- Descuenta del inventario las unidades vendidas (sueltas + incluidas en combos)
  update productos p
  inner join (
    select producto_id, sum(cant) as total_pedida
    from (
      select ci.id_producto as producto_id, ci.cantidad as cant
      from carrito_items ci
      where ci.id_carrito = cid
      union all
      select pp.id_producto as producto_id, (cp.cantidad * pp.cantidad) as cant
      from carrito_promociones cp
      inner join promocion_productos pp on pp.id_promocion = cp.id_promocion
      where cp.id_carrito = cid
    ) demanda
    group by producto_id
  ) req on req.producto_id = p.id_producto
  set p.disponibles = p.disponibles - req.total_pedida;

  -- Recalcula la disponibilidad de las promociones afectadas por el cambio de stock
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = pr.id_promocion
  ), 0)
  where pr.id_promocion in (
    select distinct pp2.id_promocion
    from promocion_productos pp2
    where pp2.id_producto in (
      select producto_id from (
        select ci.id_producto as producto_id
        from carrito_items ci
        where ci.id_carrito = cid
        union
        select pp3.id_producto as producto_id
        from carrito_promociones cp
        inner join promocion_productos pp3 on pp3.id_promocion = cp.id_promocion
        where cp.id_carrito = cid
      ) prod_afectados
    )
  );

  -- Vacía el carrito (y elimina el carrito temporal si el pedido fue de invitado)
  delete from carrito_items where id_carrito = cid;
  delete from carrito_promociones where id_carrito = cid;
  if uid is null then
    delete from carritos where id_carrito = cid;
  end if;

  commit;

  -- Devuelve el ID del pedido generado y el total calculado
  select nuevo_pedido_id, total_calculado;
end $$
delimiter ;

-- Cancela un pedido activo, devuelve su stock al inventario y recalcula disponibilidad de combos
delimiter $$
drop procedure if exists cancelar_pedido $$
create procedure cancelar_pedido(in pid int)
begin
  declare estado_actual varchar(20) default null;

  -- Revierte la cancelación si ocurre algún error SQL
  declare exit handler for sqlexception
  begin
    rollback;
    resignal;
  end;

  start transaction;

  -- Bloquea el pedido y verifica que exista y no esté finalizado
  select estado into estado_actual
  from pedidos
  where id_pedido = pid
  for update;

  if estado_actual is null then
    signal sqlstate '45000' set message_text = 'Pedido no encontrado';
  end if;

  if estado_actual in ('entregado', 'cancelado') then
    signal sqlstate '45000' set message_text = 'Este pedido ya finalizó y no puede cancelarse';
  end if;

  -- Devuelve a productos.disponibles las unidades de ítems sueltos y combos del pedido
  update productos p
  inner join (
    select producto_id, sum(cant) as total_devolver
    from (
      select pi.id_producto as producto_id, pi.cantidad as cant
      from pedido_items pi
      where pi.id_pedido = pid
      union all
      select ppr.id_producto as producto_id, (pp.cantidad * ppr.cantidad) as cant
      from pedido_promociones pp
      inner join promocion_productos ppr on ppr.id_promocion = pp.id_promocion
      where pp.id_pedido = pid
    ) dev_union
    group by producto_id
  ) dev on dev.producto_id = p.id_producto
  set p.disponibles = p.disponibles + dev.total_devolver;

  -- Recalcula cuántos combos hay disponibles tras restaurar el inventario
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = pr.id_promocion
  ), 0);

  -- Cambia el estado del pedido a cancelado
  update pedidos
  set estado = 'cancelado'
  where id_pedido = pid;

  commit;
end $$

drop trigger if exists inicializar_stock_promocion $$
create trigger inicializar_stock_promocion
before insert on promociones
for each row
begin
  set new.disponibles = 0;
end $$

drop trigger if exists recalcular_combo_al_agregar_producto $$
create trigger recalcular_combo_al_agregar_producto
after insert on promocion_productos
for each row
begin
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = new.id_promocion
  ), 0)
  where pr.id_promocion = new.id_promocion;
end $$

drop trigger if exists recalcular_combo_al_editar_producto $$
create trigger recalcular_combo_al_editar_producto
after update on promocion_productos
for each row
begin
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = new.id_promocion
  ), 0)
  where pr.id_promocion = new.id_promocion;
end $$

drop trigger if exists recalcular_combo_al_quitar_producto $$
create trigger recalcular_combo_al_quitar_producto
after delete on promocion_productos
for each row
begin
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = old.id_promocion
  ), 0)
  where pr.id_promocion = old.id_promocion;
end $$

drop trigger if exists actualizar_estado_y_stock_al_editar_producto $$
create trigger actualizar_estado_y_stock_al_editar_producto
after update on productos
for each row
begin
  if new.disponibles <> old.disponibles then
    update promociones pr
    set pr.disponibles = ifnull((
      select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
      from promocion_productos pp
      inner join productos p on p.id_producto = pp.id_producto
      where pp.id_promocion = pr.id_promocion
    ), 0)
    where pr.id_promocion in (
      select id_promocion from promocion_productos where id_producto = new.id_producto
    );
  end if;

  if new.estado = 'baja' and old.estado <> 'baja' then
    delete from carrito_items
    where id_producto = new.id_producto;

    update promociones
    set estado = 'cancelada'
    where estado <> 'cancelada'
      and id_promocion in (
        select id_promocion from promocion_productos where id_producto = new.id_producto
      );
  end if;
end $$

drop trigger if exists limpiar_carrito_al_cancelar_promocion $$
create trigger limpiar_carrito_al_cancelar_promocion
after update on promociones
for each row
begin
  if new.estado = 'cancelada' and old.estado <> 'cancelada' then
    delete from carrito_promociones
    where id_promocion = new.id_promocion;
  end if;
end $$

drop trigger if exists validar_fechas_al_editar_promocion $$
create trigger validar_fechas_al_editar_promocion
before update on promociones
for each row
begin
  if new.fecha_fin <= new.fecha_inicio then
    signal sqlstate '45000' set message_text = 'La fecha final debe ser posterior a la fecha de inicio';
  end if;

  if old.estado <> 'disponible'
    and new.fecha_inicio <> old.fecha_inicio
    and new.fecha_inicio < date_format(now(), '%Y-%m-%d %H:%i:00') then
    signal sqlstate '45000' set message_text = 'La fecha de inicio no puede ser anterior a la fecha y hora actual';
  end if;
end $$

drop trigger if exists cancelar_dependencias_al_eliminar_producto $$
create trigger cancelar_dependencias_al_eliminar_producto
before delete on productos
for each row
begin
  delete from carrito_items
  where id_producto = old.id_producto;

  update pedidos
  set estado = 'cancelado'
  where estado not in ('entregado', 'cancelado')
    and (
      id_pedido in (
        select id_pedido from pedido_items where id_producto = old.id_producto
      )
      or id_pedido in (
        select pp.id_pedido
        from pedido_promociones pp
        inner join promocion_productos ppr on ppr.id_promocion = pp.id_promocion
        where ppr.id_producto = old.id_producto
      )
    );

  update promociones
  set estado = 'cancelada'
  where estado <> 'cancelada'
    and id_promocion in (
      select id_promocion from (
        select id_promocion
        from promocion_productos
        where id_producto = old.id_producto
      ) tmp_promos
    );
end $$

drop trigger if exists cancelar_dependencias_al_eliminar_promocion $$
create trigger cancelar_dependencias_al_eliminar_promocion
before delete on promociones
for each row
begin
  delete from carrito_promociones
  where id_promocion = old.id_promocion;

  update pedidos
  set estado = 'cancelado'
  where estado not in ('entregado', 'cancelado')
    and id_pedido in (
      select id_pedido from pedido_promociones where id_promocion = old.id_promocion
    );
end $$

drop trigger if exists dar_de_baja_productos_al_eliminar_categoria $$
create trigger dar_de_baja_productos_al_eliminar_categoria
before delete on categorias
for each row
begin
  update productos
  set estado = 'baja'
  where estado <> 'baja'
    and id_producto in (
    select id_producto from (
      select id_producto
      from producto_categoria
      where id_categoria = old.id_categoria
    ) tmp_prods
  );
end $$
delimiter ;

create or replace view vista_catalogo_cliente (
  id_producto,
  nombre,
  categoria,
  precio,
  unidad_medida,
  disponibles,
  descripcion,
  descripcion_larga,
  imagen
) as
select
  p.id_producto,
  p.nombre,
  min(c.nombre),
  p.precio,
  p.unidad_medida,
  p.disponibles,
  p.descripcion,
  p.descripcion_larga,
  (select pi.url from producto_imagenes pi where pi.id_producto = p.id_producto order by pi.orden asc, pi.id_producto_imagen asc limit 1)
from productos p
left join producto_categoria pc on pc.id_producto = p.id_producto
left join categorias c on c.id_categoria = pc.id_categoria and c.activo = true
where p.estado = 'activo'
group by p.id_producto;

create or replace view vista_promociones_cliente (
  id_promocion,
  nombre,
  descripcion,
  descripcion_larga,
  precio,
  fecha_inicio,
  fecha_fin,
  imagen,
  disponibles,
  estado
) as
select
  id_promocion,
  nombre,
  descripcion,
  descripcion_larga,
  precio,
  fecha_inicio,
  fecha_fin,
  imagen,
  disponibles,
  estado
from promociones
where estado in ('pendiente', 'disponible')
  and fecha_fin >= now();

create or replace view vista_ubicaciones_activas (
  id_ubicacion,
  nombre,
  direccion,
  horario,
  telefono,
  mapa_url,
  imagen,
  fecha_creacion
) as
select
  id_ubicacion,
  nombre,
  direccion,
  horario,
  telefono,
  mapa_url,
  imagen,
  fecha_creacion
from ubicaciones
where activo = true;

create or replace view vista_pedidos_empleado (
  id_pedido,
  id_usuario,
  nombre,
  notas,
  total,
  estado,
  fecha_realizacion,
  usuario_email,
  usuario_nombre,
  usuario_apellidos
) as
select
  p.id_pedido,
  p.id_usuario,
  p.nombre,
  p.notas,
  p.total,
  p.estado,
  p.fecha_realizacion,
  u.email,
  u.nombre,
  u.apellidos
from pedidos p
left join usuarios u on u.id_usuario = p.id_usuario;

create or replace view vista_pedido_items_detalle (
  id_pedido,
  id_producto,
  nombre,
  precio_unitario,
  cantidad
) as
select
  pi.id_pedido,
  pi.id_producto,
  p.nombre,
  pi.precio_unitario,
  pi.cantidad
from pedido_items pi
left join productos p on p.id_producto = pi.id_producto;

create or replace view vista_pedido_promociones_detalle (
  id_pedido_promocion,
  id_pedido,
  id_promocion,
  nombre_promocion,
  precio_unitario,
  cantidad
) as
select
  pp.id_pedido_promocion,
  pp.id_pedido,
  pp.id_promocion,
  pr.nombre,
  pr.precio,
  pp.cantidad
from pedido_promociones pp
left join promociones pr on pr.id_promocion = pp.id_promocion;

drop user if exists 'cafeteria_cliente'@'localhost';
create user 'cafeteria_cliente'@'localhost' identified by 'cliente4020';
grant select on cafeteria_40_20.vista_catalogo_cliente to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.vista_promociones_cliente to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.vista_ubicaciones_activas to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.vista_pedido_items_detalle to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.vista_pedido_promociones_detalle to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.categorias to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.producto_categoria to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.producto_imagenes to 'cafeteria_cliente'@'localhost';
grant select, update (disponibles) on cafeteria_40_20.productos to 'cafeteria_cliente'@'localhost';
grant select, insert (nombre, apellidos, email, password, estado, telefono, acepta_terminos, acepta_notificaciones), update (nombre, apellidos, estado, telefono, acepta_notificaciones), delete on cafeteria_40_20.usuarios to 'cafeteria_cliente'@'localhost';
grant select, insert, update, delete on cafeteria_40_20.carritos to 'cafeteria_cliente'@'localhost';
grant select, insert, update, delete on cafeteria_40_20.carrito_items to 'cafeteria_cliente'@'localhost';
grant select, insert, update, delete on cafeteria_40_20.carrito_promociones to 'cafeteria_cliente'@'localhost';
grant select, insert on cafeteria_40_20.pedidos to 'cafeteria_cliente'@'localhost';
grant select, insert on cafeteria_40_20.pedido_items to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.promocion_productos to 'cafeteria_cliente'@'localhost';
grant select, insert on cafeteria_40_20.pedido_promociones to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.obtenerSeccionesActivas to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.iniciar_sesion to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.eliminar_usuario to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.realizar_pedido to 'cafeteria_cliente'@'localhost';

drop user if exists 'cafeteria_empleado'@'localhost';
create user 'cafeteria_empleado'@'localhost' identified by 'empleado4020';
grant select on cafeteria_40_20.vista_catalogo_cliente to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.vista_pedidos_empleado to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.vista_pedido_items_detalle to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.vista_pedido_promociones_detalle to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.categorias to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.producto_categoria to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.producto_imagenes to 'cafeteria_empleado'@'localhost';
grant select, update (disponibles) on cafeteria_40_20.productos to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.promociones to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.promocion_productos to 'cafeteria_empleado'@'localhost';
grant select, update (estado) on cafeteria_40_20.pedidos to 'cafeteria_empleado'@'localhost';
grant execute on procedure cafeteria_40_20.cancelar_pedido to 'cafeteria_empleado'@'localhost';

drop user if exists 'cafeteria_staff'@'localhost';
create user 'cafeteria_staff'@'localhost' identified by 'staff4020';
grant select, insert, update, delete on cafeteria_40_20.* to 'cafeteria_staff'@'localhost';
grant execute on cafeteria_40_20.* to 'cafeteria_staff'@'localhost';
flush privileges;
