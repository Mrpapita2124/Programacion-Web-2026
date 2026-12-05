USE cafeteria_40_20;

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
