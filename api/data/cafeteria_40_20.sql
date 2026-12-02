-- Base de datos: cafeteria_40_20
DROP DATABASE IF EXISTS cafeteria_40_20;
CREATE DATABASE cafeteria_40_20;
USE cafeteria_40_20;

-- Estructura de tabla usuarios
CREATE TABLE usuarios (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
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
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Estructura de tabla categorias
CREATE TABLE categorias (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(50) NOT NULL UNIQUE,
  descripcion varchar(255) DEFAULT NULL,
  icono varchar(50) NOT NULL DEFAULT 'coffee',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Estructura de tabla productos
CREATE TABLE productos (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  precio decimal(10,2) NOT NULL,
  unidad_medida varchar(30) DEFAULT 'c/u',
  disponibles int NOT NULL DEFAULT 0,
  descripcion varchar(255) DEFAULT '',
  descripcion_larga text,
  imagen varchar(150) DEFAULT NULL,
  activo BOOLEAN DEFAULT TRUE,
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Estructura de tabla producto_categoria (relación N:M entre productos y categorias)
CREATE TABLE producto_categoria (
  producto_id int NOT NULL,
  categoria_id int NOT NULL,
  PRIMARY KEY (producto_id, categoria_id),
  CONSTRAINT fk_pc_producto FOREIGN KEY (producto_id) REFERENCES productos (id) ON DELETE CASCADE,
  CONSTRAINT fk_pc_categoria FOREIGN KEY (categoria_id) REFERENCES categorias (id) ON DELETE CASCADE
);


-- Estructura de tabla producto_imagenes
CREATE TABLE producto_imagenes (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  producto_id int NOT NULL,
  url varchar(255) NOT NULL,
  orden int NOT NULL DEFAULT 1,
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pi_producto FOREIGN KEY (producto_id) REFERENCES productos (id) ON DELETE CASCADE
);

-- Estructura de tabla carritos
CREATE TABLE carritos (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  usuario_id int NOT NULL UNIQUE,
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_carritos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
);

-- Estructura de tabla carrito_items
CREATE TABLE carrito_items (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  carrito_id int NOT NULL,
  producto_id int NOT NULL,
  cantidad int NOT NULL DEFAULT 1,
  agregado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_carrito_producto (carrito_id, producto_id),
  CONSTRAINT fk_carrito_items_carrito FOREIGN KEY (carrito_id) REFERENCES carritos (id) ON DELETE CASCADE,
  CONSTRAINT fk_carrito_items_producto FOREIGN KEY (producto_id) REFERENCES productos (id) ON DELETE CASCADE
);

-- Estructura de tabla pedidos
CREATE TABLE pedidos (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  usuario_id int DEFAULT NULL,
  nombre varchar(100) NOT NULL,
  notas text,
  total decimal(10,2) NOT NULL,
  estado enum('pendiente','preparando','listo','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pedidos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
);

-- Estructura de tabla pedido_items
CREATE TABLE pedido_items (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pedido_id int NOT NULL,
  producto_id int NOT NULL,
  cantidad int NOT NULL,
  precio_unitario decimal(10,2) NOT NULL,
  CONSTRAINT fk_pedido_items_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id) ON DELETE CASCADE,
  CONSTRAINT fk_pedido_items_producto FOREIGN KEY (producto_id) REFERENCES productos (id)
);

-- Estructura de tabla promociones (combos)
CREATE TABLE promociones (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  descripcion varchar(255) NOT NULL DEFAULT '',
  descripcion_larga text,
  precio decimal(10,2) NOT NULL,
  fecha_inicio datetime NOT NULL,
  fecha_fin datetime NOT NULL,
  imagen varchar(255) NOT NULL DEFAULT 'placeholder.png',
  disponibles int NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP
);

-- Relación N:M entre promociones y productos (con cantidad por combo)
CREATE TABLE promocion_productos (
  promocion_id int NOT NULL,
  producto_id int NOT NULL,
  cantidad int NOT NULL DEFAULT 1,
  PRIMARY KEY (promocion_id, producto_id),
  CONSTRAINT fk_pp_promocion FOREIGN KEY (promocion_id) REFERENCES promociones (id) ON DELETE CASCADE,
  CONSTRAINT fk_pp_producto FOREIGN KEY (producto_id) REFERENCES productos (id)
);

-- Promociones incluidas dentro de un pedido
CREATE TABLE pedido_promociones (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pedido_id int NOT NULL,
  promocion_id int DEFAULT NULL,
  nombre_promocion varchar(100) NOT NULL,
  cantidad int NOT NULL DEFAULT 1,
  precio_unitario decimal(10,2) NOT NULL,
  CONSTRAINT fk_ped_promo_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id) ON DELETE CASCADE,
  CONSTRAINT fk_ped_promo_promocion FOREIGN KEY (promocion_id) REFERENCES promociones (id) ON DELETE SET NULL
);

-- Desglose instantáneo de productos por cada promoción de un pedido
CREATE TABLE pedido_promocion_items (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pedido_promocion_id int NOT NULL,
  producto_id int NOT NULL,
  cantidad_por_combo int NOT NULL DEFAULT 1,
  CONSTRAINT fk_ppi_ped_promo FOREIGN KEY (pedido_promocion_id) REFERENCES pedido_promociones (id) ON DELETE CASCADE,
  CONSTRAINT fk_ppi_producto FOREIGN KEY (producto_id) REFERENCES productos (id)
);

-- Estructura de tabla ubicaciones (sucursales del café)
CREATE TABLE ubicaciones (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  direccion varchar(255) NOT NULL,
  horario varchar(150) NOT NULL,
  telefono varchar(20) DEFAULT '',
  mapa_url varchar(500) NOT NULL,
  imagen varchar(255) NOT NULL DEFAULT 'placeholder.png',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en timestamp NULL DEFAULT CURRENT_TIMESTAMP
);


-- Usuario administrador inicial (admin@cafeteria4020.com / Admin1234)
INSERT INTO usuarios (nombre, apellidos, email, password, estado, telefono, rol, acepta_terminos, acepta_notificaciones) VALUES
  ('Admin', '40-20 Café', 'admin@cafeteria4020.com', 'Admin1234', 'Baja California Sur', '6120000000', 'admin', TRUE, FALSE);

-- Datos iniciales de categorias
INSERT INTO categorias (id, nombre, descripcion, icono, activo) VALUES
  (1, 'bebidas frías', 'Opciones refrescantes y frappés', 'snowflake', TRUE),
  (2, 'calientes', 'Café recién hecho para cada momento', 'coffee', TRUE),
  (3, 'postres', 'Recién horneados para acompañar', 'cake-slice', TRUE),
  (4, 'extras', 'Personaliza tu pedido a tu gusto', 'cup-soda', TRUE),
  (5, 'snacks', 'Opciones saladas para acompañar tu bebida', 'sandwich', TRUE);

-- Datos iniciales de productos
INSERT INTO productos (id, nombre, precio, unidad_medida, disponibles, descripcion, descripcion_larga, imagen, activo) VALUES
  (1, 'Coldbrew', 50.00, 'c/u', 18, 'concentrado fuerte de café en frio', 'Extracción lenta en frío durante más de 16 horas con granos seleccionados de tueste medio. Ofrece un perfil suave, baja acidez y notas intensas a cacao y caramelo, servido sobre hielo.', 'coldbrew.png', TRUE),
  (2, 'Frapucchino', 80.00, 'c/u', 14, 'capucchino frio con mucho hielo', 'Bebida helada batida al momento con espresso recién extraído, leche cremosa y hielo triturado. Coronada con crema batida ligera y un toque de jarabe de chocolate.', 'frapucchino.png', TRUE),
  (3, 'Limonada', 35.00, 'c/u', 25, 'puede ser mineral o natural', 'Refrescante combinación de jugo de limón recién exprimido con el equilibrio justo de dulzor. Disponible con agua natural purificada o agua mineral burbujeante sobre abundante hielo.', 'limonada.png', TRUE),
  (4, 'Horchata', 45.00, 'c/u', 20, 'lecha entera o leche deslactosada', 'Tradicional agua fresca de arroz preparada artesanalmente con un toque de canela y vainilla. Puedes pedirla con leche entera o leche deslactosada para una textura aún más cremosa.', 'horchata.png', TRUE),
  (5, 'Matcha', 45.00, 'c/u', 0, 'puede ser en frio o en caliente', 'Té verde matcha ceremonial batido cuidadosamente para conservar su sabor herbal y antioxidantes naturales. Disfrútalo bien frío con hielo o en su versión caliente.', 'matcha.png', TRUE),
  (6, 'Capucchino', 70.00, 'c/u', 22, 'café con leche y mucha espuma', 'Clásico italiano preparado con un shot de espresso intenso, leche vaporizada y una generosa capa de microespuma aterciopelada, espolvoreado con cacao o canela.', 'capucchino.png', TRUE),
  (7, 'Latte', 45.00, 'c/u', 30, 'café con leche texturizada', 'Balance perfecto entre la intensidad de nuestro espresso de la casa y leche suavemente texturizada al vapor, ideal para disfrutar una taza cálida, cremosa y reconfortante.', 'latte.png', TRUE),
  (8, 'Matcha Latte', 60.00, 'c/u', 15, 'matcha con leche texturizada', 'Matcha japonés de alta calidad integrado con leche vaporizada y una ligera espuma en la superficie. Suave, aromático y con un dulzor equilibrado.', 'matcha_latte.png', TRUE),
  (9, 'Matcha Natural', 70.00, 'c/u', 12, 'matcha al natural', 'Infusión pura de té verde matcha en agua caliente a la temperatura exacta para resaltar sus notas herbales, umami natural y energía limpia sin aditivos.', 'matcha_natural.png', TRUE),
  (10, 'Chai', 45.00, 'c/u', 19, 'puede ser en frio o caliente', 'Mezcla aromática de té negro con especias tradicionales como canela, cardamomo, jengibre y clavo, combinada con leche cremosa. Disponible caliente o en las rocas.', 'chai.png', TRUE),
  (11, 'Dirty Chai', 65.00, 'c/u', 14, 'chai con espresso, puede ser en caliente o frio', 'La fusión ideal para amantes del sabor intenso: nuestro chai especiado combinado con un shot doble de espresso recién molido y leche vaporizada o fría con hielo.', 'dirty_chai.png', TRUE),
  (12, 'Americano', 35.00, 'c/u', 35, 'café rebajado con agua', 'Doble carga de espresso suavizada con agua caliente purificada, manteniendo el aroma profundo y la crema característica del grano recién molido.', 'americano.png', TRUE),
  (13, 'Flat White', 60.00, 'c/u', 0, 'café con leche sin espumar', 'Bebida de sabor concentrado elaborada con ristretto doble y una fina capa de leche sedosa sin exceso de espuma, resaltando el carácter del café.', 'flat_white.png', TRUE),
  (14, 'Espresso', 35.00, 'c/u', 40, 'extracto puro de café', 'Extracción concentrada a alta presión con cuerpo denso, crema dorada y notas tostadas persistentes. La esencia pura de nuestro café de especialidad.', 'espresso.png', TRUE),
  (15, 'Espresso Martini', 70.00, 'c/u', 0, 'espresso con vodka', 'Coctel clásico de la casa agitado con espresso recién hecho, vodka premium y licor de café, servido con una espuma suave y granos tostados decorativos.', 'espresso_martini.png', TRUE),
  (16, 'Espresso Doble', 55.00, 'c/u', 28, 'extracto puro de café', 'Doble dosis de extracción pura de café de especialidad, pensada para quienes buscan máxima intensidad, aroma envolvente y energía duradera.', 'espresso_doble.png', TRUE),
  (17, 'Espresso Maquiato', 40.00, 'c/u', 21, 'extracto de café con espuma de leche', 'Shot de espresso intenso manchado delicadamente con una cucharada de espuma de leche vaporizada para suavizar ligeramente su acidez sin perder fuerza.', 'espresso_maquiato.png', TRUE),
  (18, 'Cupcakes', 35.00, 'c/u', 12, 'deliciosos pastelillos horneados', 'Esponjosos pastelillos horneados diariamente con mantequilla natural y vainilla, decorados con betún artesanal suave. El acompañamiento dulce ideal para tu café.', 'cupcakes.png', TRUE),
  (19, 'Pastel Frio', 40.00, 'pz', 0, 'rebanada de pastel húmedo y frío', 'Generosa rebanada de bizcocho suave humedecido y refrigerado con relleno cremoso de fruta y cobertura ligera, servida bien fría.', 'pastel_frio.png', TRUE),
  (20, 'Pay de Queso', 40.00, 'pz', 9, 'cremoso pay con base de galleta', 'Rebanada de cheesecake horneado de textura cremosa sobre una base crujiente de galleta dorada, terminado con un toque fresco de frutos rojos.', 'pay_de_queso.png', TRUE),
  (21, 'Pan Dulce', 25.00, 'pz', 16, 'pan dulce tradicional recién horneado', 'Selección de panadería tradicional recién salida del horno con corteza dorada y miga suave, perfecto para disfrutar con un americano o latte caliente.', 'pan_dulce.png', TRUE),
  (22, 'Conchas', 25.00, 'pz', 18, 'concha tradicional de vainilla o chocolate', 'Clásico pan dulce mexicano suave y esponjoso cubierto con costra crujiente de azúcar sabor vainilla o chocolate, horneado cada mañana.', 'conchas.png', TRUE),
  (23, 'Flan', 20.00, 'pz', 11, 'flan casero tradicional con caramelo', 'Postre casero de textura suave y cremosa elaborado con leche, huevo y vainilla natural, bañado en caramelo líquido dorado.', 'flan.png', TRUE),
  (24, 'Jarabes', 15.00, 'oz', 50, 'variedad de sabores para endulzar', 'Porción de 1 oz de jarabe saborizado para personalizar tu bebida fría o caliente. Disponible en vainilla, caramelo, avellana y crema irlandesa.', 'jarabes.png', TRUE),
  (25, 'Agua 600ml', 20.00, '600ml', 24, 'agua mineral o natural embotellada', 'Botella individual de 600 ml bien fría, ideal para hidratarte o acompañar tu espresso. Puedes elegir entre agua natural purificada o mineral.', 'agua_600ml.png', TRUE),
  (26, 'Agua 1L', 35.00, '1L', 16, 'agua mineral o natural embotellada', 'Presentación familiar o para compartir de 1 litro bien fría, disponible en versión natural purificada o mineral con gas.', 'agua_1l.png', TRUE),
  (27, 'Refresco', 30.00, '355ml', 22, 'refresco embotellado de sabor o cola', 'Lata de 355 ml servida bien fría para acompañar tus snacks o postres favoritos. Pregunta por los sabores disponibles en barra.', 'refresco.png', TRUE),
  (28, 'Oz de Espresso', 25.00, 'oz', 45, 'shot adicional de café espresso', 'Carga extra de 1 oz de espresso recién extraído para intensificar el sabor y el nivel de cafeína de cualquier bebida de la carta.', 'oz_de_espresso.png', TRUE),
  (29, 'Oz de Leche', 15.00, 'oz', 40, 'porción extra de leche a elección', 'Porción adicional de 1 oz de leche fría o vaporizada para ajustar la cremosidad de tu café. Disponible entera, deslactosada o vegetal.', 'oz_de_leche.png', TRUE),
  (30, 'Oz de Alcohol', 55.00, 'oz', 20, 'porción extra de licor a elección', 'Onza adicional de destilado o licor para darle un toque especial y cálido a tu café o bebida fría preparada en barra.', 'oz_de_alcohol.png', TRUE),
  (31, 'Cerveza', 45.00, '355ml', 0, 'Tecate, Indio o Modelo bien fría', 'Cerveza nacional en presentación de 355 ml servida bien fría directamente de cava. Elige entre Tecate, Indio o Modelo.', 'cerveza.png', TRUE),
  (32, 'Bagel', 65.00, 'c/u', 12, 'Pan bagel tostado con queso crema', 'Bagel artesanal recién horneado, ligeramente tostado y servido con queso crema suave.', 'bagel.png', TRUE);

-- Relación inicial producto_categoria
INSERT INTO producto_categoria (producto_id, categoria_id) VALUES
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
INSERT INTO producto_imagenes (producto_id, url, orden) VALUES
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
INSERT INTO promociones (id, nombre, descripcion, descripcion_larga, precio, fecha_inicio, fecha_fin, activo) VALUES
  (1, 'Combo Mañanero 40-20', '1 Latte + 1 Bagel recién tostado a precio especial', 'Arranca tu día con nuestro clásico Latte caliente de leche texturizada acompañado de un Bagel artesanal recién tostado con queso crema suave.', 95.00, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 90 DAY, TRUE),
  (2, 'Combo Dúo Frío', '2 Frapucchinos + 2 Conchas tradicionales para compartir', 'Ideal para compartir una tarde fresca: incluye dos Frapucchinos batidos al momento con crema batida y dos Conchas recién horneadas de vainilla o chocolate.', 175.00, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 90 DAY, TRUE),
  (3, 'Combo Tarde Dulce', '1 Coldbrew + 1 Pay de Queso + 1 Cupcake artesanal', 'La combinación perfecta entre notas intensas de nuestro Coldbrew extraído por 16 horas, una rebanada de Pay de Queso con frutos rojos y un Cupcake de vainilla.', 105.00, NOW() - INTERVAL 1 DAY, NOW() + INTERVAL 90 DAY, TRUE);

INSERT INTO promocion_productos (promocion_id, producto_id, cantidad) VALUES
  (1, 7, 1),
  (1, 32, 1),
  (2, 2, 2),
  (2, 22, 2),
  (3, 1, 1),
  (3, 20, 1),
  (3, 18, 1);

-- Datos iniciales de ubicaciones
INSERT INTO ubicaciones (id, nombre, direccion, horario, telefono, mapa_url, imagen, activo) VALUES
  (1, 'Sucursal Malecón', 'Paseo Álvaro Obregón #420, Zona Centro, La Paz, B.C.S.', 'Lunes a Domingo: 7:00 AM - 10:00 PM', '6121310955', 'https://www.google.com/maps/search/?api=1&query=Malecon+La+Paz+Baja+California+Sur', 'placeholder.png', TRUE),
  (2, 'Sucursal Centro Histórico', 'Calle Francisco I. Madero #115, Centro, La Paz, B.C.S.', 'Lunes a Sábado: 7:30 AM - 9:30 PM', '6121204020', 'https://www.google.com/maps/search/?api=1&query=Centro+Historico+La+Paz+Baja+California+Sur', 'placeholder.png', TRUE),
  (3, 'Sucursal Universidad', 'Blvd. Forjadores de Sudcalifornia #3010, Mezquitito, La Paz, B.C.S.', 'Lunes a Viernes: 6:30 AM - 9:00 PM · Sáb: 8:00 AM - 4:00 PM', '6121454020', 'https://www.google.com/maps/search/?api=1&query=UABCS+La+Paz+Baja+California+Sur', 'placeholder.png', TRUE);

-- Procedimiento para obtener solo secciones activas que tienen productos asociados
DELIMITER $$
CREATE PROCEDURE obtenerSeccionesActivas()
BEGIN
  SELECT c.id, c.nombre, c.descripcion, c.icono
  FROM categorias c
  INNER JOIN producto_categoria pc ON pc.categoria_id = c.id
  INNER JOIN productos p ON p.id = pc.producto_id
  WHERE c.activo = TRUE AND p.activo = TRUE
  GROUP BY c.id, c.nombre, c.descripcion, c.icono
  ORDER BY c.id;
END $$
DELIMITER ;

-- Protocolo de seguridad: hash de contrase�a (SHA-256) y cifrado de tel�fono (AES-256)
SET SESSION block_encryption_mode = 'aes-256-ecb';

DELIMITER $$
CREATE TRIGGER proteger_usuario_insert
BEFORE INSERT ON usuarios
FOR EACH ROW
BEGIN
  SET NEW.password = SHA2(NEW.password, 256);
  SET NEW.telefono = AES_ENCRYPT(NEW.telefono, 'cafeteria4020');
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
    SET NEW.telefono = AES_ENCRYPT(NEW.telefono, 'cafeteria4020');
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
    CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    creado_en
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
    CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    creado_en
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

  SELECT id, password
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
      id,
      nombre,
      apellidos,
      email,
      CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
      estado,
      rol,
      acepta_notificaciones,
      creado_en
    FROM usuarios
    WHERE id = usuario_id;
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
      SELECT pi.producto_id, pi.cantidad AS cant
      FROM pedido_items pi
      INNER JOIN pedidos ped ON ped.id = pi.pedido_id
      WHERE ped.usuario_id = uid AND ped.estado = 'pendiente'
      UNION ALL
      SELECT ppi.producto_id, (pp.cantidad * ppi.cantidad_por_combo) AS cant
      FROM pedido_promociones pp
      INNER JOIN pedido_promocion_items ppi ON ppi.pedido_promocion_id = pp.id
      INNER JOIN pedidos ped ON ped.id = pp.pedido_id
      WHERE ped.usuario_id = uid AND ped.estado = 'pendiente'
    ) dev_union
    GROUP BY producto_id
  ) dev ON dev.producto_id = p.id
  SET p.disponibles = p.disponibles + dev.total_devolver;

  UPDATE pedidos
  SET estado = 'cancelado'
  WHERE usuario_id = uid AND estado = 'pendiente';

  DELETE FROM usuarios WHERE id = uid;

  COMMIT;
END $$
DELIMITER ;


-- Transacción para realizar un pedido (productos individuales y combos), descontar stock y registrar ítems
DELIMITER $$
CREATE PROCEDURE realizar_pedido(
  IN uid int,
  IN nombre_pedido varchar(100),
  IN notas_pedido text,
  IN items_json json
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

  SET items_solicitados = JSON_LENGTH(items_json);
  IF items_solicitados IS NULL OR items_solicitados = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El carrito no puede estar vacío';
  END IF;

  SELECT COUNT(*) INTO prods_validos
  FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
    tipo varchar(20) PATH '$.tipo',
    ref_id int PATH '$.id',
    cantidad int PATH '$.cantidad'
  )) jt
  INNER JOIN productos p ON p.id = jt.ref_id AND p.activo = TRUE
  WHERE COALESCE(jt.tipo, 'producto') = 'producto' AND jt.cantidad > 0;

  SELECT COUNT(*) INTO promos_validas
  FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
    tipo varchar(20) PATH '$.tipo',
    ref_id int PATH '$.id',
    cantidad int PATH '$.cantidad'
  )) jt
  INNER JOIN promociones pr ON pr.id = jt.ref_id
    AND pr.activo = TRUE
    AND NOW() BETWEEN pr.fecha_inicio AND pr.fecha_fin
  WHERE jt.tipo = 'promocion'
    AND jt.cantidad > 0
    AND EXISTS (SELECT 1 FROM promocion_productos pp WHERE pp.promocion_id = pr.id);

  IF (prods_validos + promos_validas) <> items_solicitados THEN
    SELECT COUNT(*) INTO promos_fuera_fecha
    FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
      tipo varchar(20) PATH '$.tipo',
      ref_id int PATH '$.id',
      cantidad int PATH '$.cantidad'
    )) jt
    INNER JOIN promociones pr ON pr.id = jt.ref_id AND pr.activo = TRUE
    WHERE jt.tipo = 'promocion' AND NOW() NOT BETWEEN pr.fecha_inicio AND pr.fecha_fin;

    IF promos_fuera_fecha > 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Una o más promociones del carrito no están vigentes actualmente';
    END IF;

    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Uno o más productos, promociones o cantidades son inválidos';
  END IF;

  SELECT COUNT(*) INTO sin_stock
  FROM (
    SELECT producto_id, SUM(cant) AS total_pedida
    FROM (
      SELECT jt.ref_id AS producto_id, jt.cantidad AS cant
      FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
        tipo varchar(20) PATH '$.tipo',
        ref_id int PATH '$.id',
        cantidad int PATH '$.cantidad'
      )) jt
      WHERE COALESCE(jt.tipo, 'producto') = 'producto'
      UNION ALL
      SELECT pp.producto_id, (jt.cantidad * pp.cantidad) AS cant
      FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
        tipo varchar(20) PATH '$.tipo',
        ref_id int PATH '$.id',
        cantidad int PATH '$.cantidad'
      )) jt
      INNER JOIN promocion_productos pp ON pp.promocion_id = jt.ref_id
      WHERE jt.tipo = 'promocion'
    ) demanda
    GROUP BY producto_id
  ) req
  INNER JOIN productos p ON p.id = req.producto_id
  WHERE p.disponibles < req.total_pedida OR p.activo = FALSE;

  IF sin_stock > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No hay suficientes existencias para cubrir los productos o combos del pedido';
  END IF;

  SELECT COALESCE(SUM(p.precio * jt.cantidad), 0.00) INTO total_productos
  FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
    tipo varchar(20) PATH '$.tipo',
    ref_id int PATH '$.id',
    cantidad int PATH '$.cantidad'
  )) jt
  INNER JOIN productos p ON p.id = jt.ref_id
  WHERE COALESCE(jt.tipo, 'producto') = 'producto';

  SELECT COALESCE(SUM(pr.precio * jt.cantidad), 0.00) INTO total_promos
  FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
    tipo varchar(20) PATH '$.tipo',
    ref_id int PATH '$.id',
    cantidad int PATH '$.cantidad'
  )) jt
  INNER JOIN promociones pr ON pr.id = jt.ref_id
  WHERE jt.tipo = 'promocion';

  SET total_calculado = total_productos + total_promos;

  INSERT INTO pedidos (usuario_id, nombre, notas, total, estado)
  VALUES (uid, nombre_pedido, notas_pedido, total_calculado, 'pendiente');
  SET nuevo_pedido_id = LAST_INSERT_ID();

  INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
  SELECT nuevo_pedido_id, p.id, grp.total_cant, p.precio
  FROM (
    SELECT jt.ref_id AS producto_id, SUM(jt.cantidad) AS total_cant
    FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
      tipo varchar(20) PATH '$.tipo',
      ref_id int PATH '$.id',
      cantidad int PATH '$.cantidad'
    )) jt
    WHERE COALESCE(jt.tipo, 'producto') = 'producto'
    GROUP BY jt.ref_id
  ) grp
  INNER JOIN productos p ON p.id = grp.producto_id;

  INSERT INTO pedido_promociones (pedido_id, promocion_id, nombre_promocion, cantidad, precio_unitario)
  SELECT nuevo_pedido_id, pr.id, pr.nombre, grp.total_combos, pr.precio
  FROM (
    SELECT jt.ref_id AS promocion_id, SUM(jt.cantidad) AS total_combos
    FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
      tipo varchar(20) PATH '$.tipo',
      ref_id int PATH '$.id',
      cantidad int PATH '$.cantidad'
    )) jt
    WHERE jt.tipo = 'promocion'
    GROUP BY jt.ref_id
  ) grp
  INNER JOIN promociones pr ON pr.id = grp.promocion_id;

  INSERT INTO pedido_promocion_items (pedido_promocion_id, producto_id, cantidad_por_combo)
  SELECT ped_pr.id, pp.producto_id, pp.cantidad
  FROM pedido_promociones ped_pr
  INNER JOIN promocion_productos pp ON pp.promocion_id = ped_pr.promocion_id
  WHERE ped_pr.pedido_id = nuevo_pedido_id;

  UPDATE productos p
  INNER JOIN (
    SELECT producto_id, SUM(cant) AS total_pedida
    FROM (
      SELECT jt.ref_id AS producto_id, jt.cantidad AS cant
      FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
        tipo varchar(20) PATH '$.tipo',
        ref_id int PATH '$.id',
        cantidad int PATH '$.cantidad'
      )) jt
      WHERE COALESCE(jt.tipo, 'producto') = 'producto'
      UNION ALL
      SELECT pp.producto_id, (jt.cantidad * pp.cantidad) AS cant
      FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
        tipo varchar(20) PATH '$.tipo',
        ref_id int PATH '$.id',
        cantidad int PATH '$.cantidad'
      )) jt
      INNER JOIN promocion_productos pp ON pp.promocion_id = jt.ref_id
      WHERE jt.tipo = 'promocion'
    ) demanda
    GROUP BY producto_id
  ) req ON req.producto_id = p.id
  SET p.disponibles = p.disponibles - req.total_pedida;

  UPDATE promociones pr
  SET pr.disponibles = COALESCE((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id = pp.producto_id
    WHERE pp.promocion_id = pr.id
  ), 0)
  WHERE pr.id IN (
    SELECT DISTINCT pp2.promocion_id
    FROM promocion_productos pp2
    WHERE pp2.producto_id IN (
      SELECT producto_id FROM (
        SELECT jt.ref_id AS producto_id
        FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
          tipo varchar(20) PATH '$.tipo',
          ref_id int PATH '$.id'
        )) jt
        WHERE COALESCE(jt.tipo, 'producto') = 'producto'
        UNION
        SELECT pp3.producto_id
        FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
          tipo varchar(20) PATH '$.tipo',
          ref_id int PATH '$.id'
        )) jt
        INNER JOIN promocion_productos pp3 ON pp3.promocion_id = jt.ref_id
        WHERE jt.tipo = 'promocion'
      ) prod_afectados
    )
  );

  COMMIT;

  SELECT nuevo_pedido_id AS id, total_calculado AS total;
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
  WHERE id = pid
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
      SELECT pi.producto_id, pi.cantidad AS cant
      FROM pedido_items pi
      WHERE pi.pedido_id = pid
      UNION ALL
      SELECT ppi.producto_id, (pp.cantidad * ppi.cantidad_por_combo) AS cant
      FROM pedido_promociones pp
      INNER JOIN pedido_promocion_items ppi ON ppi.pedido_promocion_id = pp.id
      WHERE pp.pedido_id = pid
    ) dev_union
    GROUP BY producto_id
  ) dev ON dev.producto_id = p.id
  SET p.disponibles = p.disponibles + dev.total_devolver;

  UPDATE promociones pr
  SET pr.disponibles = COALESCE((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id = pp.producto_id
    WHERE pp.promocion_id = pr.id
  ), 0);

  UPDATE pedidos
  SET estado = 'cancelado'
  WHERE id = pid;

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
  SET pr.disponibles = COALESCE((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id = pp.producto_id
    WHERE pp.promocion_id = NEW.promocion_id
  ), 0)
  WHERE pr.id = NEW.promocion_id;
END $$

DROP TRIGGER IF EXISTS trg_promocion_productos_after_update $$
CREATE TRIGGER trg_promocion_productos_after_update
AFTER UPDATE ON promocion_productos
FOR EACH ROW
BEGIN
  UPDATE promociones pr
  SET pr.disponibles = COALESCE((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id = pp.producto_id
    WHERE pp.promocion_id = NEW.promocion_id
  ), 0)
  WHERE pr.id = NEW.promocion_id;
END $$

DROP TRIGGER IF EXISTS trg_promocion_productos_after_delete $$
CREATE TRIGGER trg_promocion_productos_after_delete
AFTER DELETE ON promocion_productos
FOR EACH ROW
BEGIN
  UPDATE promociones pr
  SET pr.disponibles = COALESCE((
    SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
    FROM promocion_productos pp
    INNER JOIN productos p ON p.id = pp.producto_id
    WHERE pp.promocion_id = OLD.promocion_id
  ), 0)
  WHERE pr.id = OLD.promocion_id;
END $$

DROP TRIGGER IF EXISTS trg_productos_after_update_disponibles $$
CREATE TRIGGER trg_productos_after_update_disponibles
AFTER UPDATE ON productos
FOR EACH ROW
BEGIN
  IF NEW.disponibles <> OLD.disponibles THEN
    UPDATE promociones pr
    SET pr.disponibles = COALESCE((
      SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
      FROM promocion_productos pp
      INNER JOIN productos p ON p.id = pp.producto_id
      WHERE pp.promocion_id = pr.id
    ), 0)
    WHERE pr.id IN (
      SELECT promocion_id FROM promocion_productos WHERE producto_id = NEW.id
    );
  END IF;
END $$
DELIMITER ;

-- Vista de catálogo para el rol cliente
CREATE OR REPLACE VIEW vista_catalogo_cliente AS
SELECT
  p.id,
  p.nombre,
  COALESCE(MIN(c.nombre), '') AS categoria,
  p.precio,
  p.unidad_medida,
  p.disponibles,
  p.descripcion,
  p.descripcion_larga,
  COALESCE(
    (SELECT pi.url FROM producto_imagenes pi WHERE pi.producto_id = p.id ORDER BY pi.orden ASC, pi.id ASC LIMIT 1),
    p.imagen
  ) AS imagen
FROM productos p
LEFT JOIN producto_categoria pc ON pc.producto_id = p.id
LEFT JOIN categorias c ON c.id = pc.categoria_id AND c.activo = TRUE
WHERE p.activo = TRUE
GROUP BY p.id;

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
GRANT SELECT, INSERT ON cafeteria_40_20.pedidos TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT ON cafeteria_40_20.pedido_items TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.promociones TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.promocion_productos TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT ON cafeteria_40_20.pedido_promociones TO 'cafeteria_cliente'@'localhost';
GRANT SELECT, INSERT ON cafeteria_40_20.pedido_promocion_items TO 'cafeteria_cliente'@'localhost';
GRANT SELECT ON cafeteria_40_20.ubicaciones TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.obtenerSeccionesActivas TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.iniciar_sesion TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.eliminar_usuario TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.realizar_pedido TO 'cafeteria_cliente'@'localhost';
GRANT EXECUTE ON PROCEDURE cafeteria_40_20.cancelar_pedido TO 'cafeteria_cliente'@'localhost';
FLUSH PRIVILEGES;