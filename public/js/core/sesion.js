const CLAVE_SESION = 'cafeteria_sesion';

export function guardarSesion(usuario) {
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
}

export function obtenerSesion() {
  try {
    const raw = sessionStorage.getItem(CLAVE_SESION);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function estaLogueado() {
  const sesion = obtenerSesion();
  return Boolean(sesion && sesion.id);
}

export function esStaff(sesion = obtenerSesion()) {
  return Boolean(sesion && (sesion.rol === 'admin' || sesion.rol === 'empleado'));
}

export function rutaPanelPorRol(rol) {
  return rol === 'admin' ? 'admin.html' : 'adminPedidos.html';
}

export function bloquearTiendaParaStaff(base = '../..') {
  const sesion = obtenerSesion();
  if (!esStaff(sesion)) return false;
  window.location.replace(`${base}/pages/admin/${rutaPanelPorRol(sesion.rol)}`);
  return true;
}

export function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
  const urlLogout = new URL('../../../api/auth/logout.php', import.meta.url).href;
  fetch(urlLogout, {
    method: 'POST',
    credentials: 'same-origin',
    keepalive: true
  }).catch(() => {});
}
