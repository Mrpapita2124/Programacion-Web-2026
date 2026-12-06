use cafeteria_40_20;

-- Usuario de base de datos con permisos mínimos para clientes
drop user if exists 'cafeteria_cliente'@'localhost';
create user 'cafeteria_cliente'@'localhost' identified by 'cliente4020';
grant select on cafeteria_40_20.vista_catalogo_cliente to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.categorias to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.producto_categoria to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.producto_imagenes to 'cafeteria_cliente'@'localhost';
grant select, update (disponibles) on cafeteria_40_20.productos to 'cafeteria_cliente'@'localhost';
grant select, insert, update (nombre, apellidos, estado, telefono, acepta_notificaciones), delete on cafeteria_40_20.usuarios to 'cafeteria_cliente'@'localhost';
grant select, insert, update, delete on cafeteria_40_20.carritos to 'cafeteria_cliente'@'localhost';
grant select, insert, update, delete on cafeteria_40_20.carrito_items to 'cafeteria_cliente'@'localhost';
grant select, insert, update, delete on cafeteria_40_20.carrito_promociones to 'cafeteria_cliente'@'localhost';
grant select, insert on cafeteria_40_20.pedidos to 'cafeteria_cliente'@'localhost';
grant select, insert on cafeteria_40_20.pedido_items to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.promociones to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.promocion_productos to 'cafeteria_cliente'@'localhost';
grant select, insert on cafeteria_40_20.pedido_promociones to 'cafeteria_cliente'@'localhost';
grant select on cafeteria_40_20.ubicaciones to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.obtenerSeccionesActivas to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.iniciar_sesion to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.eliminar_usuario to 'cafeteria_cliente'@'localhost';
grant execute on procedure cafeteria_40_20.realizar_pedido to 'cafeteria_cliente'@'localhost';

-- Usuario de base de datos para empleados (solo consulta de catálogo/pedidos, ajuste de stock y cambio de estado/cancelación de pedidos)
drop user if exists 'cafeteria_empleado'@'localhost';
create user 'cafeteria_empleado'@'localhost' identified by 'empleado4020';
grant select on cafeteria_40_20.vista_catalogo_cliente to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.categorias to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.producto_categoria to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.producto_imagenes to 'cafeteria_empleado'@'localhost';
grant select, update (disponibles) on cafeteria_40_20.productos to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.promociones to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.promocion_productos to 'cafeteria_empleado'@'localhost';
grant select (id_usuario, email, nombre, apellidos) on cafeteria_40_20.usuarios to 'cafeteria_empleado'@'localhost';
grant select, update (estado) on cafeteria_40_20.pedidos to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.pedido_items to 'cafeteria_empleado'@'localhost';
grant select on cafeteria_40_20.pedido_promociones to 'cafeteria_empleado'@'localhost';
grant execute on procedure cafeteria_40_20.cancelar_pedido to 'cafeteria_empleado'@'localhost';

-- Usuario de base de datos para panel administrativo (sin permisos DDL ni administrativos)
drop user if exists 'cafeteria_staff'@'localhost';
create user 'cafeteria_staff'@'localhost' identified by 'staff4020';
grant select, insert, update, delete on cafeteria_40_20.* to 'cafeteria_staff'@'localhost';
grant execute on cafeteria_40_20.* to 'cafeteria_staff'@'localhost';
flush privileges;
