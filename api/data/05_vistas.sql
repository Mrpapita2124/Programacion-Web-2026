USE cafeteria_40_20;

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
