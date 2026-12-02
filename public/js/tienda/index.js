import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=8';
import { obtenerSesion, bloquearTiendaParaStaff } from '../core/sesion.js?v=2';
import { obtenerSeccionesActivas } from '../core/api.js?v=15';
import { normalizarIconoLucide, renderizarIconosLucide } from '../core/iconos.js';
import { escaparHtml } from '../core/seguridad.js';

function capitalizar(texto) {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
}

async function cargarIconosNavegacion() {
  const navIconos = document.querySelector('#nav-iconos-index');
  if (!navIconos) return;

  try {
    const secciones = await obtenerSeccionesActivas();
    navIconos.innerHTML = secciones.map((sec) => {
      const nombre = capitalizar(sec.nombre);
      const icono = normalizarIconoLucide(sec.icono);
      return `
        <li>
          <a href="pages/tienda/busqueda.html?categoria=${encodeURIComponent(sec.nombre)}"
            aria-label="${escaparHtml(nombre)}" title="${escaparHtml(nombre)}"
            class="btn-icono flex items-center justify-center p-2.5 rounded-xl hover:scale-110 transition-all duration-300">
            <i data-lucide="${escaparHtml(icono)}" class="w-[30px] h-[30px]" aria-hidden="true"></i>
          </a>
        </li>
      `;
    }).join('');
    await renderizarIconosLucide(navIconos, { width: 30, height: 30 });
  } catch (error) {
    console.error('No se pudieron cargar los íconos de secciones:', error);
  }
}

if (!bloquearTiendaParaStaff('.')) {
  const sesion = obtenerSesion();
  const enlaceSesion = document.querySelector('#enlace-sesion-header');
  if (enlaceSesion && sesion && sesion.nombre) {
    enlaceSesion.textContent = sesion.nombre;
    enlaceSesion.href = 'pages/auth/perfil.html';
  }
  cargarIconosNavegacion();
}
