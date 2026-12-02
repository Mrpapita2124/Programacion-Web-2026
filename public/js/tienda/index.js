import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=6';
import { obtenerSesion } from '../core/sesion.js';

const sesion = obtenerSesion();
const enlaceSesion = document.querySelector('#enlace-sesion-header');
const accionesHeader = document.querySelector('#header-acciones-index');

if (enlaceSesion && sesion && sesion.nombre) {
  enlaceSesion.textContent = sesion.nombre;
  enlaceSesion.href = 'pages/auth/perfil.html';
}

if (accionesHeader && sesion && (sesion.rol === 'admin' || sesion.rol === 'empleado')) {
  const enlacePanel = document.createElement('a');
  enlacePanel.href = sesion.rol === 'admin' ? 'pages/admin/admin.html' : 'pages/admin/adminPedidos.html';
  enlacePanel.textContent = 'Panel';
  enlacePanel.className = 'btn-ver-mas text-xs sm:text-sm font-bold px-3 py-1.5 rounded-lg transition';
  accionesHeader.insertBefore(enlacePanel, enlaceSesion);
}
