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


-- Usuario administrador inicial (admin@cafeteria4020.com / Admin1234)
SET @aes_key = 'cafeteria4020';
INSERT INTO usuarios (nombre, apellidos, email, password, estado, telefono, rol, acepta_terminos, acepta_notificaciones) VALUES
  ('Admin', '40-20 Café', 'admin@cafeteria4020.com', 'Admin1234', 'Baja California Sur', '6120000000', 'admin', TRUE, FALSE);

-- Datos iniciales de categorias
INSERT INTO categorias (id_categoria, nombre, descripcion, icono, activo) VALUES
  (1, 'bebidas frías', 'Opciones refrescantes y frappés', 'snowflake', TRUE),
  (2, 'calientes', 'Café recién hecho para cada momento', 'coffee', TRUE),
  (3, 'postres', 'Recién horneados para acompañar', 'cake-slice', TRUE),
  (4, 'extras', 'Personaliza tu pedido a tu gusto', 'cup-soda', TRUE),
  (5, 'snacks', 'Opciones saladas para acompañar tu bebida', 'sandwich', TRUE);

-- Datos iniciales de productos
INSERT INTO productos (id_producto, nombre, precio, unidad_medida, disponibles, descripcion, descripcion_larga, estado) VALUES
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

-- Relación inicial producto_categoria
INSERT INTO producto_categoria (id_producto, id_categoria) VALUES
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

-- Imágenes iniciales de producto_imagenes
INSERT INTO producto_imagenes (id_producto, url, orden) VALUES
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

-- Datos iniciales de promociones (combos estilo Cinépolis)
INSERT INTO promociones (id_promocion, nombre, descripcion, descripcion_larga, precio, fecha_inicio, fecha_fin, estado) VALUES
  (1, 'Combo Mañanero 40-20', '1 Latte + 1 Bagel recién tostado a precio especial', 'Arranca tu día con nuestro clásico Latte caliente de leche texturizada acompañado de un Bagel artesanal recién tostado con queso crema suave.', 95.00, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 90 DAY, 'disponible'),
  (2, 'Combo Dúo Frío', '2 Frapucchinos + 2 Conchas tradicionales para compartir', 'Ideal para compartir una tarde fresca: incluye dos Frapucchinos batidos al momento con crema batida y dos Conchas recién horneadas de vainilla o chocolate.', 175.00, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 90 DAY, 'disponible'),
  (3, 'Combo Tarde Dulce', '1 Coldbrew + 1 Pay de Queso + 1 Cupcake artesanal', 'La combinación perfecta entre notas intensas de nuestro Coldbrew extraído por 16 horas, una rebanada de Pay de Queso con frutos rojos y un Cupcake de vainilla.', 105.00, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 90 DAY, 'disponible');

INSERT INTO promocion_productos (id_promocion, id_producto, cantidad) VALUES
  (1, 7, 1),
  (1, 32, 1),
  (2, 2, 2),
  (2, 22, 2),
  (3, 1, 1),
  (3, 20, 1),
  (3, 18, 1);

-- Datos iniciales de ubicaciones
INSERT INTO ubicaciones (id_ubicacion, nombre, direccion, horario, telefono, mapa_url, imagen, activo) VALUES
  (1, 'Sucursal Malecón', 'Paseo Álvaro Obregón #420, Zona Centro, La Paz, B.C.S.', 'Lunes a Domingo: 7:00 AM - 10:00 PM', '6121310955', 'https://www.google.com/maps/search/?api=1&query=Malecon+La+Paz+Baja+California+Sur', 'placeholder.png', TRUE),
  (2, 'Sucursal Centro Histórico', 'Calle Francisco I. Madero #115, Centro, La Paz, B.C.S.', 'Lunes a Sábado: 7:30 AM - 9:30 PM', '6121204020', 'https://www.google.com/maps/search/?api=1&query=Centro+Historico+La+Paz+Baja+California+Sur', 'placeholder.png', TRUE),
  (3, 'Sucursal Universidad', 'Blvd. Forjadores de Sudcalifornia #3010, Mezquitito, La Paz, B.C.S.', 'Lunes a Viernes: 6:30 AM - 9:00 PM · Sáb: 8:00 AM - 4:00 PM', '6121454020', 'https://www.google.com/maps/search/?api=1&query=UABCS+La+Paz+Baja+California+Sur', 'placeholder.png', TRUE);

-- Procedimiento para obtener solo secciones activas que tienen productos asociados
DELIMITER $$
CREATE PROCEDURE obtenerSeccionesActivas()
BEGIN
  SELECT c.id_categoria, c.nombre, c.descripcion, c.icono
  FROM categorias c
  INNER JOIN producto_categoria pc ON pc.id_categoria = c.id_categoria
  INNER JOIN productos p ON p.id_producto = pc.id_producto
  WHERE c.activo = TRUE AND p.estado = 'activo'
  GROUP BY c.id_categoria, c.nombre, c.descripcion, c.icono
  ORDER BY c.id_categoria;
END $$
DELIMITER ;

-- Protocolo de seguridad: hash de contrase�a (SHA-256) y cifrado de tel�fono (AES-256)
SET SESSION block_encryption_mode = 'aes-256-ecb';

DELIMITER $$
CREATE TRIGGER proteger_usuario_insert
BEFORE INSERT ON usuarios
FOR EACH ROW
BEGIN
  IF @aes_key IS NULL OR @aes_key = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Clave de cifrado @aes_key no configurada en la sesión';
  END IF;
  SET NEW.password = SHA2(NEW.password, 256);
  SET NEW.telefono = AES_ENCRYPT(NEW.telefono, @aes_key);
END $$
DELIMITER ;

DELIMITER $$
CREATE TRIGGER proteger_usuario_update
BEFORE UPDATE ON usuarios
FOR EACH ROW
BEGIN
  IF NEW.password <> OLD.password THEN
    SET NEW.password = SHA2(NEW.password, 256);
  END IF;
  IF NEW.telefono <> OLD.telefono THEN
    IF @aes_key IS NULL OR @aes_key = '' THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Clave de cifrado @aes_key no configurada en la sesión';
    END IF;
    SET NEW.telefono = AES_ENCRYPT(NEW.telefono, @aes_key);
  END IF;
END $$
DELIMITER ;

DELIMITER $$
CREATE PROCEDURE verificar_contrasena(
  IN email_dado varchar(150),
  IN contrasena_verificar varchar(255)
)
BEGIN
  DECLARE contrasena_usuario char(64);
  SET contrasena_usuario = (SELECT password FROM usuarios WHERE email = email_dado);
  IF contrasena_usuario IS NULL THEN
    SELECT 'El usuario no existe' AS resultado;
  ELSEIF contrasena_usuario = SHA2(contrasena_verificar, 256) THEN
    SELECT 'Contrase�a v�lida' AS resultado;
  ELSE
    SELECT 'Contrase�a incorrecta' AS resultado;
  END IF;
END $$
DELIMITER ;

DELIMITER $$
CREATE PROCEDURE ver_usuarios_descifrados()
BEGIN
  SET SESSION block_encryption_mode = 'aes-256-ecb';
  SELECT
    id,
    nombre,
    apellidos,
    email,
    CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion AS creado_en
  FROM usuarios;
END $$
DELIMITER ;

DELIMITER $$
CREATE PROCEDURE ver_usuario_descifrado(
  IN email_dado varchar(150)
)
BEGIN
  SET SESSION block_encryption_mode = 'aes-256-ecb';
  SELECT
    id,
    nombre,
    apellidos,
    email,
    CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion AS creado_en
  FROM usuarios
  WHERE email = email_dado;
END $$
DELIMITER ;
DELIMITER $$
CREATE PROCEDURE iniciar_sesion(
  IN email_dado varchar(150),
  IN contrasena_verificar varchar(255)
)
BEGIN
  DECLARE usuario_id int DEFAULT NULL;
  DECLARE contrasena_guardada char(64) DEFAULT NULL;

  SELECT id_usuario, password
  INTO usuario_id, contrasena_guardada
  FROM usuarios
  WHERE email = email_dado AND activo = TRUE
  LIMIT 1;

  IF usuario_id IS NULL THEN
    SELECT 'El usuario no existe' AS resultado;
  ELSEIF contrasena_guardada <> SHA2(contrasena_verificar, 256) THEN
    SELECT 'Contraseña incorrecta' AS resultado;
  ELSE
    SET SESSION block_encryption_mode = 'aes-256-ecb';
    SELECT
      'OK' AS resultado,
      id_usuario,
      nombre,
      apellidos,
      email,
      CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
      estado,
      rol,
      acepta_notificaciones,
      fecha_creacion
    FROM usuarios
    WHERE id_usuario = usuario_id;
  END IF;
END $$
DELIMITER ;


-- Transacción para eliminar usuario, devolver stock de pedidos pendientes y cancelarlos
DELIMITER $$
CREATE PROCEDURE eliminar_usuario(IN uid int)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  UPDATE productos p
  INNER JOIN (
    SELECT producto_id, SUM(cant) AS total_devolver
    FROM (
      SELECT pi.id_producto AS producto_id, pi.cantidad AS cant
      FROM pedido_items pi
      INNER JOIN pedidos ped ON ped.id_pedido = pi.id_pedido
      WHERE ped.id_usuario = uid AND ped.estado = 'pendiente'
      UNION ALL
      SELECT ppr.id_producto AS producto_id, (pp.cantidad * ppr.cantidad) AS cant
      FROM pedido_promociones pp
      INNER JOIN promocion_productos ppr ON ppr.id_promocion = pp.id_promocion
      INNER JOIN pedidos ped ON ped.id_pedido = pp.id_pedido
      WHERE ped.id_usuario = uid AND ped.estado = 'pendiente'
    ) dev_union
    GROUP BY producto_id
  ) dev ON dev.producto_id = p.id_producto
  SET p.disponibles = p.disponibles + dev.total_devolver;

  UPDATE pedidos
  SET estado = 'cancelado'
  WHERE id_usuario = uid AND estado = 'pendiente';

  DELETE FROM usuarios WHERE id_usuario = uid;

  COMMIT;
END $$
DELIMITER ;


-- Transacción para realizar un pedido (productos individuales y combos), descontar stock y registrar ítems
DELIMITER $$
CREATE PROCEDURE realizar_pedido(
  IN cid int,
  IN uid int,
  IN nombre_pedido varchar(100),
  IN notas_pedido text
)
BEGIN
  DECLARE nuevo_pedido_id int;
  DECLARE total_productos decimal(10,2) DEFAULT 0.00;
  DECLARE total_promos decimal(10,2) DEFAULT 0.00;
  DECLARE total_calculado decimal(10,2) DEFAULT 0.00;
  DECLARE items_solicitados int DEFAULT 0;
  DECLARE prods_validos int DEFAULT 0;
  DECLARE promos_validas int DEFAULT 0;
  DECLARE promos_fuera_fecha int DEFAULT 0;
  DECLARE sin_stock int DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SET items_solicitados = (SELECT COUNT(*) FROM carrito_items WHERE id_carrito = cid)
                        + (SELECT COUNT(*) FROM carrito_promociones WHERE id_carrito = cid);
  IF items_solicitados = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El carrito no puede estar vacío';
  END IF;

  SELECT COUNT(*) INTO prods_validos
  FROM carrito_items ci
  INNER JOIN productos p ON p.id_producto = ci.id_producto AND p.estado = 'activo'
  WHERE ci.id_carrito = cid AND ci.cantidad > 0;

  SELECT COUNT(*) INTO promos_validas
  FROM carrito_promociones cp
  INNER JOIN promociones pr ON pr.id_promocion = cp.id_promocion
    AND pr.estado IN ('pendiente', 'disponible')
    AND NOW() BETWEEN pr.fecha_inicio AND pr.fecha_fin
  WHERE cp.id_carrito = cid
    AND cp.cantidad > 0
    AND EXISTS (SELECT 1 FROM promocion_productos pp WHERE pp.id_promocion = pr.id_promocion);

  IF (prods_validos + promos_validas) <> items_solicitados THEN
    SELECT COUNT(*) INTO promos_fuera_fecha
    FROM carrito_promociones cp
    INNER JOIN promociones pr ON pr.id_promocion = cp.id_promocion AND pr.estado <> 'cancelada'
    WHERE cp.id_carrito = cid AND NOW() NOT BETWEEN pr.fecha_inicio AND pr.fecha_fin;

    IF promos_fuera_fecha > 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Una o más promociones del carrito no están vigentes actualmente';
    END IF;

    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Uno o más productos, promociones o cantidades son inválidos';
  END IF;

  SELECT COUNT(*) INTO sin_stock
  FROM (
    SELECT producto_id, SUM(cant) AS total_pedida
    FROM (
      SELECT ci.id_producto AS producto_id, ci.cantidad AS cant
      FROM carrito_items ci
      WHERE ci.id_carrito = cid
      UNION ALL
      SELECT pp.id_producto AS producto_id, (cp.cantidad * pp.cantidad) AS cant
      FROM carrito_promociones cp
      INNER JOIN promocion_productos pp ON pp.id_promocion = cp.id_promocion
      WHERE cp.id_carrito = cid
    ) demanda
    GROUP BY producto_id
  ) req
  INNER JOIN productos p ON p.id_producto = req.producto_id
  WHERE p.disponibles < req.total_pedida OR p.estado <> 'activo';

  IF sin_stock > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No hay suficientes existencias para cubrir los productos o combos del pedido';
  END IF;

  SELECT IFNULL(SUM(p.precio * ci.cantidad), 0.00) INTO total_productos
  FROM carrito_items ci
  INNER JOIN productos p ON p.id_producto = ci.id_producto
  WHERE ci.id_carrito = cid;

  SELECT IFNULL(SUM(pr.precio * cp.cantidad), 0.00) INTO total_promos
  FROM carrito_promociones cp
  INNER JOIN promociones pr ON pr.id_promocion = cp.id_promocion
  WHERE cp.id_carrito = cid;

  SET total_calculado = total_productos + total_promos;

  INSERT INTO pedidos (id_usuario, nombre, notas, total, estado)
  VALUES (uid, nombre_pedido, notas_pedido, total_calculado, 'pendiente');
  SET nuevo_pedido_id = LAST_INSERT_ID();

  INSERT INTO pedido_items (id_pedido, id_producto, cantidad, precio_unitario)
  SELECT nuevo_pedido_id, p.id_producto, ci.cantidad, p.precio
  FROM carrito_items ci
  INNER JOIN productos p ON p.id_producto = ci.id_producto
  WHERE ci.id_carrito = cid;

  INSERT INTO pedido_promociones (id_pedido, id_promocion, cantidad)
  SELECT nuevo_pedido_id, pr.id_promocion, cp.cantidad
  FROM carrito_promociones cp
  INNER JOIN promociones pr ON pr.id_promocion = cp.id_promocion
  WHERE cp.id_carrito = cid;

  UPDATE productos p
  INNER JOIN (
    SELECT producto_id, SUM(cant) AS total_pedida
    FROM (
      SELECT ci.id_producto AS producto_id, ci.cantidad AS cant
      FROM carrito_items ci
      WHERE ci.id_carrito = cid
      UNION ALL
      SELECT pp.id_producto AS producto_id, (cp.cantidad * pp.cantidad) AS cant
      FROM carrito_promociones cp
      INNER JOIN promocion_productos pp ON pp.id_promocion = cp.id_promocion
      WHERE cp.id_carrito = cid
    ) demanda
    GROUP BY producto_id
  ) req ON req.producto_id = p.id_producto
  SET p.disponibles = p.disponibles - req.total_pedida;

  UPDATE promociones pr
  SET pr.disponibles = IFNULL((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id_producto = pp.id_producto
    WHERE pp.id_promocion = pr.id_promocion
  ), 0)
  WHERE pr.id_promocion IN (
    SELECT DISTINCT pp2.id_promocion
    FROM promocion_productos pp2
    WHERE pp2.id_producto IN (
      SELECT producto_id FROM (
        SELECT ci.id_producto AS producto_id
        FROM carrito_items ci
        WHERE ci.id_carrito = cid
        UNION
        SELECT pp3.id_producto AS producto_id
        FROM carrito_promociones cp
        INNER JOIN promocion_productos pp3 ON pp3.id_promocion = cp.id_promocion
        WHERE cp.id_carrito = cid
      ) prod_afectados
    )
  );

  DELETE FROM carrito_items WHERE id_carrito = cid;
  DELETE FROM carrito_promociones WHERE id_carrito = cid;
  IF uid IS NULL THEN
    DELETE FROM carritos WHERE id_carrito = cid;
  END IF;

  COMMIT;

  SELECT nuevo_pedido_id, total_calculado;
END $$

DROP PROCEDURE IF EXISTS cancelar_pedido $$
CREATE PROCEDURE cancelar_pedido(IN pid int)
BEGIN
  DECLARE estado_actual varchar(20) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT estado INTO estado_actual
  FROM pedidos
  WHERE id_pedido = pid
  FOR UPDATE;

  IF estado_actual IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pedido no encontrado';
  END IF;

  IF estado_actual IN ('entregado', 'cancelado') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Este pedido ya finalizó y no puede cancelarse';
  END IF;

  UPDATE productos p
  INNER JOIN (
    SELECT producto_id, SUM(cant) AS total_devolver
    FROM (
      SELECT pi.id_producto AS producto_id, pi.cantidad AS cant
      FROM pedido_items pi
      WHERE pi.id_pedido = pid
      UNION ALL
      SELECT ppr.id_producto AS producto_id, (pp.cantidad * ppr.cantidad) AS cant
      FROM pedido_promociones pp
      INNER JOIN promocion_productos ppr ON ppr.id_promocion = pp.id_promocion
      WHERE pp.id_pedido = pid
    ) dev_union
    GROUP BY producto_id
  ) dev ON dev.producto_id = p.id_producto
  SET p.disponibles = p.disponibles + dev.total_devolver;

  UPDATE promociones pr
  SET pr.disponibles = IFNULL((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id_producto = pp.id_producto
    WHERE pp.id_promocion = pr.id_promocion
  ), 0);

  UPDATE pedidos
  SET estado = 'cancelado'
  WHERE id_pedido = pid;

  COMMIT;
END $$

DROP TRIGGER IF EXISTS trg_promociones_before_insert $$
CREATE TRIGGER trg_promociones_before_insert
BEFORE INSERT ON promociones
FOR EACH ROW
BEGIN
  SET NEW.disponibles = 0;
END $$

DROP TRIGGER IF EXISTS trg_promocion_productos_after_insert $$
CREATE TRIGGER trg_promocion_productos_after_insert
AFTER INSERT ON promocion_productos
FOR EACH ROW
BEGIN
  UPDATE promociones pr
  SET pr.disponibles = IFNULL((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id_producto = pp.id_producto
    WHERE pp.id_promocion = NEW.id_promocion
  ), 0)
  WHERE pr.id_promocion = NEW.id_promocion;
END $$

DROP TRIGGER IF EXISTS trg_promocion_productos_after_update $$
CREATE TRIGGER trg_promocion_productos_after_update
AFTER UPDATE ON promocion_productos
FOR EACH ROW
BEGIN
  UPDATE promociones pr
  SET pr.disponibles = IFNULL((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id_producto = pp.id_producto
    WHERE pp.id_promocion = NEW.id_promocion
  ), 0)
  WHERE pr.id_promocion = NEW.id_promocion;
END $$

DROP TRIGGER IF EXISTS trg_promocion_productos_after_delete $$
CREATE TRIGGER trg_promocion_productos_after_delete
AFTER DELETE ON promocion_productos
FOR EACH ROW
BEGIN
  UPDATE promociones pr
  SET pr.disponibles = IFNULL((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id_producto = pp.id_producto
    WHERE pp.id_promocion = OLD.id_promocion
  ), 0)
  WHERE pr.id_promocion = OLD.id_promocion;
END $$

DROP TRIGGER IF EXISTS trg_productos_after_update_disponibles $$
CREATE TRIGGER trg_productos_after_update_disponibles
AFTER UPDATE ON productos
FOR EACH ROW
BEGIN
  IF NEW.disponibles <> OLD.disponibles THEN
    UPDATE promociones pr
    SET pr.disponibles = IFNULL((
      SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
      FROM promocion_productos pp
      INNER JOIN productos p ON p.id_producto = pp.id_producto
      WHERE pp.id_promocion = pr.id_promocion
    ), 0)
    WHERE pr.id_promocion IN (
      SELECT id_promocion FROM promocion_productos WHERE id_producto = NEW.id_producto
    );
  END IF;

  IF NEW.estado = 'baja' AND OLD.estado <> 'baja' THEN
    DELETE FROM carrito_items
    WHERE id_producto = NEW.id_producto;

    UPDATE promociones
    SET estado = 'cancelada'
    WHERE estado <> 'cancelada'
      AND id_promocion IN (
        SELECT id_promocion FROM promocion_productos WHERE id_producto = NEW.id_producto
      );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_promociones_after_update_estado $$
CREATE TRIGGER trg_promociones_after_update_estado
AFTER UPDATE ON promociones
FOR EACH ROW
BEGIN
  IF NEW.estado = 'cancelada' AND OLD.estado <> 'cancelada' THEN
    DELETE FROM carrito_promociones
    WHERE id_promocion = NEW.id_promocion;
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_productos_before_delete $$
CREATE TRIGGER trg_productos_before_delete
BEFORE DELETE ON productos
FOR EACH ROW
BEGIN
  DELETE FROM carrito_items
  WHERE id_producto = OLD.id_producto;

  UPDATE pedidos
  SET estado = 'cancelado'
  WHERE estado NOT IN ('entregado', 'cancelado')
    AND (
      id_pedido IN (
        SELECT id_pedido FROM pedido_items WHERE id_producto = OLD.id_producto
      )
      OR id_pedido IN (
        SELECT pp.id_pedido
        FROM pedido_promociones pp
        INNER JOIN promocion_productos ppr ON ppr.id_promocion = pp.id_promocion
        WHERE ppr.id_producto = OLD.id_producto
      )
    );

  UPDATE promociones
  SET estado = 'cancelada'
  WHERE estado <> 'cancelada'
    AND id_promocion IN (
      SELECT id_promocion FROM (
        SELECT id_promocion
        FROM promocion_productos
        WHERE id_producto = OLD.id_producto
      ) tmp_promos
    );
END $$

DROP TRIGGER IF EXISTS trg_promociones_before_delete $$
CREATE TRIGGER trg_promociones_before_delete
BEFORE DELETE ON promociones
FOR EACH ROW
BEGIN
  DELETE FROM carrito_promociones
  WHERE id_promocion = OLD.id_promocion;

  UPDATE pedidos
  SET estado = 'cancelado'
  WHERE estado NOT IN ('entregado', 'cancelado')
    AND id_pedido IN (
      SELECT id_pedido FROM pedido_promociones WHERE id_promocion = OLD.id_promocion
    );
END $$

DROP TRIGGER IF EXISTS trg_categorias_before_delete $$
CREATE TRIGGER trg_categorias_before_delete
BEFORE DELETE ON categorias
FOR EACH ROW
BEGIN
  UPDATE productos
  SET estado = 'baja'
  WHERE estado <> 'baja'
    AND id_producto IN (
    SELECT id_producto FROM (
      SELECT id_producto
      FROM producto_categoria
      WHERE id_categoria = OLD.id_categoria
    ) tmp_prods
  );
END $$
DELIMITER ;

-- Vista de catálogo para el rol cliente
CREATE OR REPLACE VIEW vista_catalogo_cliente (
  id_producto,
  nombre,
  categoria,
  precio,
  unidad_medida,
  disponibles,
  descripcion,
  descripcion_larga,
  imagen
) AS
SELECT
  p.id_producto,
  p.nombre,
  MIN(c.nombre),
  p.precio,
  p.unidad_medida,
  p.disponibles,
  p.descripcion,
  p.descripcion_larga,
  (SELECT pi.url FROM producto_imagenes pi WHERE pi.id_producto = p.id_producto ORDER BY pi.orden ASC, pi.id_producto_imagen ASC LIMIT 1)
FROM productos p
LEFT JOIN producto_categoria pc ON pc.id_producto = p.id_producto
LEFT JOIN categorias c ON c.id_categoria = pc.id_categoria AND c.activo = TRUE
WHERE p.estado = 'activo'
GROUP BY p.id_producto;

-- Usuario de base de datos con permisos mínimos para clientes
DROP USER IF EXISTS 'cafeteria_cliente'@'localhost';
CREATE USER 'cafeteria_cliente'@'localhost' IDENTIFIED BY 'cliente4020';
GRANT SELECT ON cafeteria_40_20.vista_catalogo_cliente TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.categorias TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.producto_categoria TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.producto_imagenes TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, UPDATE (disponibles) ON cafeteria_40_20.productos TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT, UPDATE (nombre, apellidos, estado, telefono, acepta_notificaciones), DELETE ON cafeteria_40_20.usuarios TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON cafeteria_40_20.carritos TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON cafeteria_40_20.carrito_items TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON cafeteria_40_20.carrito_promociones TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT ON cafeteria_40_20.pedidos TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT ON cafeteria_40_20.pedido_items TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.promociones TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.promocion_productos TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT ON cafeteria_40_20.pedido_promociones TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.ubicaciones TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.obtenerSeccionesActivas TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.iniciar_sesion TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.eliminar_usuario TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.realizar_pedido TO 'cafeteria_cliente'@'localhost';

-- Usuario de base de datos para empleados (solo consulta de catálogo/pedidos, ajuste de stock y cambio de estado/cancelación de pedidos)
DROP USER IF EXISTS 'cafeteria_empleado'@'localhost';
CREATE USER 'cafeteria_empleado'@'localhost' IDENTIFIED BY 'empleado4020';
GRANT SELECT ON cafeteria_40_20.vista_catalogo_cliente TO 'cafeteria_empleado'@'localhost';
GRANT SELECT ON cafeteria_40_20.categorias TO 'cafeteria_empleado'@'localhost';
GRANT SELECT ON cafeteria_40_20.producto_categoria TO 'cafeteria_empleado'@'localhost';
GRANT SELECT ON cafeteria_40_20.producto_imagenes TO 'cafeteria_empleado'@'localhost';
GRANT SELECT, UPDATE (disponibles) ON cafeteria_40_20.productos TO 'cafeteria_empleado'@'localhost';
GRANT SELECT ON cafeteria_40_20.promociones TO 'cafeteria_empleado'@'localhost';
GRANT SELECT ON cafeteria_40_20.promocion_productos TO 'cafeteria_empleado'@'localhost';
GRANT SELECT (id_usuario, email, nombre, apellidos) ON cafeteria_40_20.usuarios TO 'cafeteria_empleado'@'localhost';
GRANT SELECT, UPDATE (estado) ON cafeteria_40_20.pedidos TO 'cafeteria_empleado'@'localhost';
GRANT SELECT ON cafeteria_40_20.pedido_items TO 'cafeteria_empleado'@'localhost';
GRANT SELECT ON cafeteria_40_20.pedido_promociones TO 'cafeteria_empleado'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.cancelar_pedido TO 'cafeteria_empleado'@'localhost';

-- Usuario de base de datos para panel administrativo (sin permisos DDL ni administrativos)
DROP USER IF EXISTS 'cafeteria_staff'@'localhost';
CREATE USER 'cafeteria_staff'@'localhost' IDENTIFIED BY 'staff4020';
GRANT SELECT, INSERT, UPDATE, DELETE ON cafeteria_40_20.* TO 'cafeteria_staff'@'localhost';
GRANT EXECUTE ON cafeteria_40_20.* TO 'cafeteria_staff'@'localhost';
FLUSH PRIVILEGES;