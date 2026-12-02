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

export function cerrarSesion() {
 sessionStorage.removeItem(CLAVE_SESION);
 const urlLogout = new URL('../../../api/auth/logout.php', import.meta.url).href;
 fetch(urlLogout, {
 method: 'POST',
 credentials: 'same-origin',
 keepalive: true
 }).catch(() => {});
}
