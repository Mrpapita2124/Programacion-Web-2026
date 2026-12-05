USE cafeteria_40_20;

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

SET SESSION block_encryption_mode = 'aes-256-ecb';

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
    id_usuario,
    nombre,
    apellidos,
    email,
    CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion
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
    id_usuario,
    nombre,
    apellidos,
    email,
    CAST(AES_DECRYPT(telefono, @aes_key) AS CHAR) AS telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion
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
DELIMITER ;
