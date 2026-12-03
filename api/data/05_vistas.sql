USE cafeteria_40_20;

-- Vista de catálogo para el rol cliente
CREATE OR REPLACE VIEW vista_catalogo_cliente AS
SELECT
  p.id_producto AS id,
  p.nombre,
  COALESCE(MIN(c.nombre), '') AS categoria,
  p.precio,
  p.unidad_medida,
  p.disponibles,
  p.descripcion,
  p.descripcion_larga,
  COALESCE(
    (SELECT pi.url FROM producto_imagenes pi WHERE pi.id_producto = p.id_producto ORDER BY pi.orden ASC, pi.id_producto_imagen ASC LIMIT 1),
    p.imagen
  ) AS imagen
FROM productos p
LEFT JOIN producto_categoria pc ON pc.id_producto = p.id_producto
LEFT JOIN categorias c ON c.id_categoria = pc.id_categoria AND c.activo = TRUE
WHERE p.activo = TRUE
GROUP BY p.id_producto;
