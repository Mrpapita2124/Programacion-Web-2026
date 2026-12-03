USE cafeteria_40_20;

-- Procedimiento para obtener solo secciones activas que tienen productos asociados
DELIMITER $$
CREATE PROCEDURE obtenerSeccionesActivas()
BEGIN
  SELECT c.id_categoria AS id, c.nombre, c.descripcion, c.icono
  FROM categorias c
  INNER JOIN producto_categoria pc ON pc.id_categoria = c.id_categoria
  INNER JOIN productos p ON p.id_producto = pc.id_producto
  WHERE c.activo = TRUE AND p.activo = TRUE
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
    CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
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
      id_usuario AS id,
      nombre,
      apellidos,
      email,
      CAST(AES_DECRYPT(telefono, 'cafeteria4020') AS CHAR) AS telefono,
      estado,
      rol,
      acepta_notificaciones,
      fecha_creacion AS creado_en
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
      SELECT ppi.id_producto AS producto_id, (pp.cantidad * ppi.cantidad_por_combo) AS cant
      FROM pedido_promociones pp
      INNER JOIN pedido_promocion_items ppi ON ppi.id_pedido_promocion = pp.id_pedido_promocion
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
  INNER JOIN productos p ON p.id_producto = jt.ref_id AND p.activo = TRUE
  WHERE COALESCE(jt.tipo, 'producto') = 'producto' AND jt.cantidad > 0;

  SELECT COUNT(*) INTO promos_validas
  FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
    tipo varchar(20) PATH '$.tipo',
    ref_id int PATH '$.id',
    cantidad int PATH '$.cantidad'
  )) jt
  INNER JOIN promociones pr ON pr.id_promocion = jt.ref_id
    AND pr.activo = TRUE
    AND NOW() BETWEEN pr.fecha_inicio AND pr.fecha_fin
  WHERE jt.tipo = 'promocion'
    AND jt.cantidad > 0
    AND EXISTS (SELECT 1 FROM promocion_productos pp WHERE pp.id_promocion = pr.id_promocion);

  IF (prods_validos + promos_validas) <> items_solicitados THEN
    SELECT COUNT(*) INTO promos_fuera_fecha
    FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
      tipo varchar(20) PATH '$.tipo',
      ref_id int PATH '$.id',
      cantidad int PATH '$.cantidad'
    )) jt
    INNER JOIN promociones pr ON pr.id_promocion = jt.ref_id AND pr.activo = TRUE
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
      SELECT pp.id_producto AS producto_id, (jt.cantidad * pp.cantidad) AS cant
      FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
        tipo varchar(20) PATH '$.tipo',
        ref_id int PATH '$.id',
        cantidad int PATH '$.cantidad'
      )) jt
      INNER JOIN promocion_productos pp ON pp.id_promocion = jt.ref_id
      WHERE jt.tipo = 'promocion'
    ) demanda
    GROUP BY producto_id
  ) req
  INNER JOIN productos p ON p.id_producto = req.producto_id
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
  INNER JOIN productos p ON p.id_producto = jt.ref_id
  WHERE COALESCE(jt.tipo, 'producto') = 'producto';

  SELECT COALESCE(SUM(pr.precio * jt.cantidad), 0.00) INTO total_promos
  FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
    tipo varchar(20) PATH '$.tipo',
    ref_id int PATH '$.id',
    cantidad int PATH '$.cantidad'
  )) jt
  INNER JOIN promociones pr ON pr.id_promocion = jt.ref_id
  WHERE jt.tipo = 'promocion';

  SET total_calculado = total_productos + total_promos;

  INSERT INTO pedidos (id_usuario, nombre, notas, total, estado)
  VALUES (uid, nombre_pedido, notas_pedido, total_calculado, 'pendiente');
  SET nuevo_pedido_id = LAST_INSERT_ID();

  INSERT INTO pedido_items (id_pedido, id_producto, cantidad, precio_unitario)
  SELECT nuevo_pedido_id, p.id_producto, grp.total_cant, p.precio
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
  INNER JOIN productos p ON p.id_producto = grp.producto_id;

  INSERT INTO pedido_promociones (id_pedido, id_promocion, nombre_promocion, cantidad, precio_unitario)
  SELECT nuevo_pedido_id, pr.id_promocion, pr.nombre, grp.total_combos, pr.precio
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
  INNER JOIN promociones pr ON pr.id_promocion = grp.promocion_id;

  INSERT INTO pedido_promocion_items (id_pedido_promocion, id_producto, cantidad_por_combo)
  SELECT ped_pr.id_pedido_promocion, pp.id_producto, pp.cantidad
  FROM pedido_promociones ped_pr
  INNER JOIN promocion_productos pp ON pp.id_promocion = ped_pr.id_promocion
  WHERE ped_pr.id_pedido = nuevo_pedido_id;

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
      SELECT pp.id_producto AS producto_id, (jt.cantidad * pp.cantidad) AS cant
      FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
        tipo varchar(20) PATH '$.tipo',
        ref_id int PATH '$.id',
        cantidad int PATH '$.cantidad'
      )) jt
      INNER JOIN promocion_productos pp ON pp.id_promocion = jt.ref_id
      WHERE jt.tipo = 'promocion'
    ) demanda
    GROUP BY producto_id
  ) req ON req.producto_id = p.id_producto
  SET p.disponibles = p.disponibles - req.total_pedida;

  UPDATE promociones pr
  SET pr.disponibles = COALESCE((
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
        SELECT jt.ref_id AS producto_id
        FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
          tipo varchar(20) PATH '$.tipo',
          ref_id int PATH '$.id'
        )) jt
        WHERE COALESCE(jt.tipo, 'producto') = 'producto'
        UNION
        SELECT pp3.id_producto AS producto_id
        FROM JSON_TABLE(items_json, '$[*]' COLUMNS (
          tipo varchar(20) PATH '$.tipo',
          ref_id int PATH '$.id'
        )) jt
        INNER JOIN promocion_productos pp3 ON pp3.id_promocion = jt.ref_id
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
      SELECT ppi.id_producto AS producto_id, (pp.cantidad * ppi.cantidad_por_combo) AS cant
      FROM pedido_promociones pp
      INNER JOIN pedido_promocion_items ppi ON ppi.id_pedido_promocion = pp.id_pedido_promocion
      WHERE pp.id_pedido = pid
    ) dev_union
    GROUP BY producto_id
  ) dev ON dev.producto_id = p.id_producto
  SET p.disponibles = p.disponibles + dev.total_devolver;

  UPDATE promociones pr
  SET pr.disponibles = COALESCE((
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
