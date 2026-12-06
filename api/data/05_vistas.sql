use cafeteria_40_20;

-- Vista de catálogo para el rol cliente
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
