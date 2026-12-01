const URL_PRODUCTOS_PHP = '../../api/productos.php';
const URL_PEDIDOS_PHP = '../../api/pedidos.php';
const URL_CATEGORIAS_PHP = '../../api/categorias.php';
const URL_USUARIOS_PHP = '../../api/usuarios.php';
const URL_LOGIN_PHP = '../../api/login.php';

let promesaSecciones = null;

export function obtenerSeccionesActivas() {
  if (!promesaSecciones) {
    promesaSecciones = fetch(URL_CATEGORIAS_PHP)
      .then(async (respuesta) => {
        const tipo = respuesta.headers.get('content-type') || '';
        if (!tipo.includes('application/json')) {
          throw new Error('El servidor PHP no está activo para cargar las secciones.');
        }
        const datos = await respuesta.json();
        if (!respuesta.ok) {
          throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
        }
        return Array.isArray(datos) ? datos : [];
      })
      .catch((error) => {
        promesaSecciones = null;
        throw error;
      });
  }
  return promesaSecciones;
}

export async function obtenerProductos() {
  const respuesta = await fetch(URL_PRODUCTOS_PHP);
  const tipo = respuesta.headers.get('content-type') || '';

  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para cargar los productos.');
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
  }

  if (!Array.isArray(datos)) {
    throw new TypeError('La lista de productos debe ser un arreglo JSON.');
  }

  return datos;
}

export async function obtenerProductoPorId(id) {
  const respuesta = await fetch(`${URL_PRODUCTOS_PHP}?id=${encodeURIComponent(id)}`);
  const tipo = respuesta.headers.get('content-type') || '';

  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para cargar el producto.');
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || 'Producto no encontrado');
  }

  return datos;
}

export async function crearPedido(pedido) {
  const respuesta = await fetch(URL_PEDIDOS_PHP, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pedido)
  });

  const tipo = respuesta.headers.get('content-type') || '';
  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para procesar pedidos.');
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo confirmar el pedido');
  }

  return datos;
}

export async function crearProducto(producto) {
  const respuesta = await fetch(URL_PRODUCTOS_PHP, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(producto)
  });

  const tipo = respuesta.headers.get('content-type') || '';
  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para crear productos.');
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo crear el producto');
  }

  return datos;
}

export async function actualizarProducto(id, producto) {
  const respuesta = await fetch(`${URL_PRODUCTOS_PHP}?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(producto)
  });

  const tipo = respuesta.headers.get('content-type') || '';
  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para actualizar productos.');
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo actualizar el producto');
  }

  return datos;
}

export async function eliminarProducto(id) {
  const respuesta = await fetch(`${URL_PRODUCTOS_PHP}?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });

  if (respuesta.status === 204) {
    return true;
  }

  const tipo = respuesta.headers.get('content-type') || '';
  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para eliminar productos.');
  }

  const datos = await respuesta.json();
  throw new Error(datos.error || 'No se pudo eliminar el producto');
}

export async function registrarUsuario(usuario) {
  const respuesta = await fetch(URL_USUARIOS_PHP, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(usuario)
  });

  const tipo = respuesta.headers.get('content-type') || '';
  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para registrar usuarios.');
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo registrar el usuario');
  }

  return datos;
}

export async function iniciarSesion({ email, password }) {
  const respuesta = await fetch(URL_LOGIN_PHP, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const tipo = respuesta.headers.get('content-type') || '';
  if (!tipo.includes('application/json')) {
    throw new Error('El servidor PHP no está activo para iniciar sesión.');
  }

  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || 'Correo o contraseña incorrectos');
  }

  return datos;
}
