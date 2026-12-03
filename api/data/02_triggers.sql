USE cafeteria_40_20;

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
  SET pr.disponibles = COALESCE((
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
  SET pr.disponibles = COALESCE((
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
  SET pr.disponibles = COALESCE((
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
    SET pr.disponibles = COALESCE((
      SELECT MIN(FLOOR(GREATEST(p.disponibles, 0) / pp.cantidad))
      FROM promocion_productos pp
      INNER JOIN productos p ON p.id_producto = pp.id_producto
      WHERE pp.id_promocion = pr.id_promocion
    ), 0)
    WHERE pr.id_promocion IN (
      SELECT id_promocion FROM promocion_productos WHERE id_producto = NEW.id_producto
    );
  END IF;
END $$

DROP TRIGGER IF EXISTS trg_productos_before_delete $$
CREATE TRIGGER trg_productos_before_delete
BEFORE DELETE ON productos
FOR EACH ROW
BEGIN
  DELETE FROM carrito_items
  WHERE id_producto = OLD.id_producto;

  DELETE FROM promociones
  WHERE id_promocion IN (
    SELECT id_promocion FROM (
      SELECT id_promocion
      FROM promocion_productos
      WHERE id_producto = OLD.id_producto
    ) tmp_promos
  );
END $$

DROP TRIGGER IF EXISTS trg_categorias_before_delete $$
CREATE TRIGGER trg_categorias_before_delete
BEFORE DELETE ON categorias
FOR EACH ROW
BEGIN
  DELETE FROM productos
  WHERE id_producto IN (
    SELECT id_producto FROM (
      SELECT id_producto
      FROM producto_categoria
      WHERE id_categoria = OLD.id_categoria
    ) tmp_prods
  );
END $$
DELIMITER ;
