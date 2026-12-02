import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=5';
import { obtenerSesion } from '../core/sesion.js';

const sesion = obtenerSesion();
const enlaceSesion = document.querySelector('#enlace-sesion-header');
if (enlaceSesion && sesion && sesion.nombre) {
  enlaceSesion.textContent = sesion.nombre;
  enlaceSesion.href = 'pages/auth/perfil.html';
}

