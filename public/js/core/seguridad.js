const ENTIDADES_HTML = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Escapa caracteres especiales de HTML para prevenir inyecciones XSS
 * al insertar texto dinámico dentro de plantillas con innerHTML.
 */
export function escaparHtml(valor) {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace(/[&<>"']/g, (car) => ENTIDADES_HTML[car]);
}
