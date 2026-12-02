import { obtenerSeccionesActivas } from '../core/api.js?v=13';
import { obtenerSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';

function capitalizar(texto) {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function normalizar(texto) {
  return (texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

class CafeHeader extends HTMLElement {
  connectedCallback() {
    const base = this.getAttribute('base') || '../..';
    const sesion = obtenerSesion();
    const logueado = Boolean(sesion && sesion.nombre);
    const textoUsuario = logueado ? escaparHtml(sesion.nombre) : 'Iniciar sesión';
    const hrefUsuario = logueado ? `${base}/pages/auth/perfil.html` : `${base}/pages/auth/formularioInicioSesion.html`;
    const esStaff = sesion && (sesion.rol === 'admin' || sesion.rol === 'empleado');
    const hrefPanel = sesion?.rol === 'admin' ? `${base}/pages/admin/admin.html` : `${base}/pages/admin/adminPedidos.html`;

    const paginaActual = window.location.pathname.split('/').pop();
    const params = new URLSearchParams(window.location.search);
    const catUrl = normalizar(params.get('categoria') || '');

    const claseActiva = (activa) => (activa ? 'underline decoration-2 underline-offset-4 font-extrabold' : '');

    this.style.display = 'block';
    this.style.width = '100%';
    this.classList.add('sticky', 'top-0', 'z-30');

    this.innerHTML = `
      <header class="w-full shadow-md transition-colors duration-300" id="header">
        <div class="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-6 px-4 sm:px-8 py-3">
          <a href="${base}/index.html" class="shrink-0" aria-label="Ir a la página principal de 40-20 Café">
            <img src="${base}/assets/img/recursos/logo.png" alt="Logo de 40-20 Café"
              class="h-12 sm:h-16 w-auto transition-transform duration-300 hover:scale-105">
          </a>

          <input type="search" id="busqueda" name="busqueda" aria-label="Buscar producto en el catálogo"
            placeholder="Buscar producto..."
            class="flex-1 max-w-xl h-10 sm:h-11 rounded-xl px-4 shadow-sm transition">

          <div class="hidden md:flex items-center gap-2 shrink-0">
            ${esStaff ? `
              <a href="${hrefPanel}" class="btn-ver-mas px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition">
                Panel
              </a>
            ` : ''}
            <a href="${hrefUsuario}"
              class="shrink-0 px-2.5 py-1.5 rounded-lg transition-all duration-300 hover:opacity-75 flex items-center justify-center gap-2 ${claseActiva(paginaActual === 'perfil.html')}"
              aria-label="${textoUsuario}">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
                class="lucide lucide-user preview-icon shrink-0">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span class="text-sm font-semibold whitespace-nowrap">${textoUsuario}</span>
            </a>
          </div>
        </div>

        <nav class="subnav hidden md:block w-full" aria-label="Secciones de la tienda">
          <ul id="subnav-lista"
            class="max-w-7xl mx-auto flex items-center gap-2 sm:gap-5 px-4 sm:px-8 py-2 overflow-x-auto text-sm sm:text-base font-semibold whitespace-nowrap">
            <li><a href="${base}/pages/tienda/productos.html" class="px-3 py-1 rounded-lg transition ${claseActiva(paginaActual === 'productos.html')}">Catálogo</a></li>
            <li><a href="${base}/pages/tienda/promociones.html" class="px-3 py-1 rounded-lg transition ${claseActiva(paginaActual === 'promociones.html')}">Promociones</a></li>
            <li><a href="${base}/pages/tienda/busqueda.html" class="px-3 py-1 rounded-lg transition ${claseActiva(paginaActual === 'busqueda.html' && !catUrl)}">Todo el menú</a></li>
            <li><a href="${base}/pages/tienda/ubicaciones.html" class="px-3 py-1 rounded-lg transition ${claseActiva(paginaActual === 'ubicaciones.html')}">Ubicaciones</a></li>
          </ul>
        </nav>
      </header>
    `;

    this.cargarSecciones(base, paginaActual, catUrl);
  }

  async cargarSecciones(base, paginaActual, catUrl) {
    const lista = this.querySelector('#subnav-lista');
    if (!lista) return;

    try {
      const secciones = await obtenerSeccionesActivas();
      const enlaces = secciones
        .map((sec) => {
          const activa = paginaActual === 'busqueda.html' && catUrl === normalizar(sec.nombre);
          const clase = activa ? 'underline decoration-2 underline-offset-4 font-extrabold' : '';
          return `<li><a href="${base}/pages/tienda/busqueda.html?categoria=${encodeURIComponent(sec.nombre)}" class="px-3 py-1 rounded-lg transition ${clase}">${escaparHtml(capitalizar(sec.nombre))}</a></li>`;
        })
        .join('');
      lista.insertAdjacentHTML('beforeend', enlaces);
    } catch (error) {
      console.error('No se pudieron cargar las secciones del menú:', error);
    }
  }
}

if (!customElements.get('cafe-header')) {
  customElements.define('cafe-header', CafeHeader);
}
