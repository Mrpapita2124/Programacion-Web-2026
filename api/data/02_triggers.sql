USE cafeteria_40_20;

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

-- Triggers para recalcular disponibilidad de promociones
DELIMITER $$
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
