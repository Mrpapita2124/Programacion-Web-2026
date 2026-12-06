use cafeteria_40_20;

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
