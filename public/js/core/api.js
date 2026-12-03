const apiUrl = (ruta) => new URL(`../../../api/${ruta}`, import.meta.url).href;

const URL_PRODUCTOS_PHP = apiUrl('catalogo/productos.php');
const URL_PEDIDOS_PHP = apiUrl('pedidos/pedidos.php');
const URL_CATEGORIAS_PHP = apiUrl('catalogo/categorias.php');
const URL_USUARIOS_PHP = apiUrl('auth/usuarios.php');
const URL_LOGIN_PHP = apiUrl('auth/login.php');
const URL_IMAGENES_PHP = apiUrl('catalogo/producto_imagenes.php');
const URL_PROMOCIONES_PHP = apiUrl('catalogo/promociones.php');
const URL_UBICACIONES_PHP = apiUrl('catalogo/ubicaciones.php');
const URL_ADMIN_PANEL_HTML_PHP = apiUrl('admin/admin_panel_html.php');

let promesaSecciones = null;

async function solicitarJson(url, opciones = {}, mensajeFallback = 'Error en la solicitud') {
          const respuesta = await fetch(url, { credentials: 'same-origin', ...opciones });
          if (respuesta.status === 204) {
                    return true;
          }

          const tipo = respuesta.headers.get('content-type') || '';
          if (!tipo.includes('application/json')) {
                    throw new Error('El servidor PHP no está activo.');
          }

          const datos = await respuesta.json();
          if (!respuesta.ok) {
                    throw new Error(datos.error || mensajeFallback);
          }

          return datos;
}

function enviarJson(url, metodo, cuerpo, mensajeFallback) {
          return solicitarJson(
                    url,
                    {
                              method: metodo,
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(cuerpo)
                    },
                    mensajeFallback
          );
}

export function obtenerSeccionesActivas() {
          if (!promesaSecciones) {
                    promesaSecciones = solicitarJson(URL_CATEGORIAS_PHP, {}, 'No se pudieron cargar las secciones')
                              .then((datos) => (Array.isArray(datos) ? datos : []))
                              .catch((error) => {
                                        promesaSecciones = null;
                                        throw error;
                              });
          }
          return promesaSecciones;
}

export async function obtenerProductos() {
          const datos = await solicitarJson(URL_PRODUCTOS_PHP, {}, 'No se pudieron cargar los productos');
          if (!Array.isArray(datos)) {
                    throw new TypeError('La lista de productos debe ser un arreglo JSON.');
          }
          return datos;
}

export function obtenerProductoPorId(id) {
          return solicitarJson(
                    `${URL_PRODUCTOS_PHP}?id=${encodeURIComponent(id)}`,
                    {},
                    'Producto no encontrado'
          );
}

export function crearPedido(pedido) {
          return enviarJson(URL_PEDIDOS_PHP, 'POST', pedido, 'No se pudo confirmar el pedido');
}

export function crearProducto(producto) {
          return enviarJson(URL_PRODUCTOS_PHP, 'POST', producto, 'No se pudo crear el producto');
}

export function actualizarProducto(id, producto) {
          return enviarJson(
                    `${URL_PRODUCTOS_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    producto,
                    'No se pudo actualizar el producto'
          );
}

export function eliminarProducto(id) {
          return solicitarJson(
                    `${URL_PRODUCTOS_PHP}?id=${encodeURIComponent(id)}`,
                    { method: 'DELETE' },
                    'No se pudo eliminar el producto'
          );
}

export function registrarUsuario(usuario) {
          return enviarJson(URL_USUARIOS_PHP, 'POST', usuario, 'No se pudo registrar el usuario');
}

export function iniciarSesion({ email, password }) {
          return enviarJson(URL_LOGIN_PHP, 'POST', { email, password }, 'Correo o contraseña incorrectos');
}

export function obtenerTodasSecciones() {
          return solicitarJson(`${URL_CATEGORIAS_PHP}?todas=1`, {}, 'No se pudieron cargar las secciones');
}

export function crearSeccion(seccion) {
          return enviarJson(URL_CATEGORIAS_PHP, 'POST', seccion, 'No se pudo crear la sección');
}

export function actualizarSeccion(id, seccion) {
          return enviarJson(
                    `${URL_CATEGORIAS_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    seccion,
                    'No se pudo actualizar la sección'
          );
}

export function eliminarSeccion(id) {
          return solicitarJson(
                    `${URL_CATEGORIAS_PHP}?id=${encodeURIComponent(id)}`,
                    { method: 'DELETE' },
                    'No se pudo eliminar la sección'
          );
}

export function subirImagenProducto(productoId, archivo) {
          const formData = new FormData();
          formData.append('producto_id', String(productoId));
          formData.append('imagen', archivo);
          return solicitarJson(
                    URL_IMAGENES_PHP,
                    { method: 'POST', body: formData },
                    'No se pudo subir la imagen'
          );
}

export function eliminarImagenProducto(imagenId) {
          return solicitarJson(
                    `${URL_IMAGENES_PHP}?id=${encodeURIComponent(imagenId)}`,
                    { method: 'DELETE' },
                    'No se pudo eliminar la imagen'
          );
}

export function buscarUsuarios(email = '') {
          const query = email.trim() ? `?email=${encodeURIComponent(email.trim())}` : '';
          return solicitarJson(`${URL_USUARIOS_PHP}${query}`, {}, 'No se pudieron consultar los usuarios');
}

export function cambiarRolUsuario(id, rol) {
          return enviarJson(
                    `${URL_USUARIOS_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    { rol },
                    'No se pudo actualizar el rol'
          );
}

export function actualizarPerfilUsuario(id, perfil) {
          return enviarJson(
                    `${URL_USUARIOS_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    perfil,
                    'No se pudo actualizar el perfil'
          );
}

export function eliminarCuentaUsuario(id) {
          return solicitarJson(
                    `${URL_USUARIOS_PHP}?id=${encodeURIComponent(id)}`,
                    { method: 'DELETE' },
                    'No se pudo eliminar la cuenta'
          );
}

export function obtenerHistorialPedidos(usuarioId) {
          return solicitarJson(
                    `${URL_PEDIDOS_PHP}?usuario_id=${encodeURIComponent(usuarioId)}`,
                    {},
                    'No se pudo cargar el historial de pedidos'
          );
}

export function obtenerTodosPedidos() {
          return solicitarJson(
                    URL_PEDIDOS_PHP,
                    {},
                    'No se pudieron cargar los pedidos'
          );
}

export function actualizarEstadoPedido(id, estado) {
          return enviarJson(
                    `${URL_PEDIDOS_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    { estado },
                    'No se pudo actualizar el estado del pedido'
          );
}

export function actualizarDisponiblesProducto(id, disponibles) {
          return enviarJson(
                    `${URL_PRODUCTOS_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    { disponibles },
                    'No se pudo actualizar la disponibilidad del producto'
          );
}

export function obtenerPanelAdminHtml() {
          return solicitarJson(
                    URL_ADMIN_PANEL_HTML_PHP,
                    {},
                    'No se pudo cargar la configuración del panel'
          );
}

export function obtenerPromociones(todas = false) {
          const query = todas ? '?todas=1' : '';
          return solicitarJson(`${URL_PROMOCIONES_PHP}${query}`, {}, 'No se pudieron cargar las promociones');
}

export function crearPromocion(promocion) {
          return enviarJson(URL_PROMOCIONES_PHP, 'POST', promocion, 'No se pudo crear la promoción');
}

export function actualizarPromocion(id, promocion) {
          return enviarJson(
                    `${URL_PROMOCIONES_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    promocion,
                    'No se pudo actualizar la promoción'
          );
}

export function eliminarPromocion(id) {
          return solicitarJson(
                    `${URL_PROMOCIONES_PHP}?id=${encodeURIComponent(id)}`,
                    { method: 'DELETE' },
                    'No se pudo eliminar la promoción'
          );
}

export function subirImagenPromocion(id, archivo) {
          const formData = new FormData();
          formData.append('promocion_id', String(id));
          formData.append('imagen', archivo);
          return solicitarJson(
                    `${URL_PROMOCIONES_PHP}?imagen=1&id=${encodeURIComponent(id)}`,
                    {
                              method: 'POST',
                              body: formData
                    },
                    'No se pudo subir la imagen de la promoción'
          );
}

export function obtenerUbicaciones() {
          return solicitarJson(URL_UBICACIONES_PHP, {}, 'No se pudieron cargar las ubicaciones');
}

export function crearUbicacion(ubicacion) {
          return enviarJson(URL_UBICACIONES_PHP, 'POST', ubicacion, 'No se pudo crear la ubicación');
}

export function actualizarUbicacion(id, ubicacion) {
          return enviarJson(
                    `${URL_UBICACIONES_PHP}?id=${encodeURIComponent(id)}`,
                    'PUT',
                    ubicacion,
                    'No se pudo actualizar la ubicación'
          );
}

export function eliminarUbicacion(id) {
          return solicitarJson(
                    `${URL_UBICACIONES_PHP}?id=${encodeURIComponent(id)}`,
                    { method: 'DELETE' },
                    'No se pudo eliminar la ubicación'
          );
}

export function subirImagenUbicacion(id, archivo) {
          const formData = new FormData();
          formData.append('ubicacion_id', String(id));
          formData.append('imagen', archivo);
          return solicitarJson(
                    `${URL_UBICACIONES_PHP}?imagen=1&id=${encodeURIComponent(id)}`,
                    {
                              method: 'POST',
                              body: formData
                    },
                    'No se pudo subir la imagen de la sucursal'
          );
}
