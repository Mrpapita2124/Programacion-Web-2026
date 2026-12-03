import { obtenerSesion } from '../core/sesion.js?v=2';
import { obtenerSeccionesActivas } from '../core/api.js?v=15';
import { normalizarIconoLucide, renderizarIconosLucide } from '../core/iconos.js';
import { escaparHtml } from '../core/seguridad.js';

function capitalizar(texto) {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
}

class CafeMenuLateral extends HTMLElement {
  connectedCallback() {
    const base = this.getAttribute('base') || '../..';
    const top = this.getAttribute('top') || 'top-20';
    const sesion = obtenerSesion();
    const logueado = Boolean(sesion && sesion.nombre);
    const textoUsuario = logueado ? escaparHtml(sesion.nombre) : 'Iniciar sesión';
    const hrefUsuario = logueado ? `${base}/pages/auth/perfil.html` : `${base}/pages/auth/formularioInicioSesion.html`;

    const itemRegistro = logueado
      ? ''
      : `<li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
          href="${base}/pages/auth/formularioRegistro.html">Registrarse</a></li>`;

    this.innerHTML = `
      <aside class="fixed ${top} left-0 z-40 md:hidden">
        <button id="menu-toggle" type="button" aria-label="Abrir menú de navegación" aria-expanded="false"
          class="menu-toggle aside-panel flex flex-col gap-1.5 rounded-r-xl py-4 px-3.5 shadow-lg transition-all duration-300 cursor-pointer">
          <span class="menu-toggle__bar--top"></span>
          <span class="menu-toggle__bar--middle"></span>
          <span class="menu-toggle__bar--bottom"></span>
        </button>

        <ul id="aside-menu"
          class="aside-panel fixed top-0 left-0 h-screen w-72 -translate-x-full transition-transform duration-300
          flex flex-col justify-start gap-2 pt-4 pb-8 px-5 text-lg font-bold -z-10 shadow-2xl overflow-y-auto">
          <li class="flex justify-end">
            <button type="button" id="aside-menu-cerrar"
              class="aside-link w-11 h-11 flex items-center justify-center rounded-xl text-2xl font-bold transition cursor-pointer"
              aria-label="Cerrar menú">✕</button>
          </li>
          <li class="aside-menu__nav pb-4 mb-2">
            <div id="aside-menu-iconos" class="grid grid-cols-2 gap-2.5"></div>
          </li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/index.html">Inicio</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/productos.html">Catálogo</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/promociones.html">Promociones</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/busqueda.html">Todo el menú</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/ubicaciones.html">Ubicaciones</a></li>
          <li class="mt-auto pt-4"><a
            class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${hrefUsuario}">${textoUsuario}</a></li>
          ${itemRegistro}
        </ul>
      </aside>
    `;

    const asideMenu = this.querySelector('#aside-menu');
    const menuButton = this.querySelector('#menu-toggle');
    const closeButton = this.querySelector('#aside-menu-cerrar');
    if (!asideMenu || !menuButton) return;
    asideMenu.inert = true;

    const backdrop = document.createElement('div');
    backdrop.className = 'hidden fixed inset-0 bg-black/50 z-[35] md:hidden';
    document.body.appendChild(backdrop);

    const cerrar = (devolverFoco = false) => {
      asideMenu.classList.add('-translate-x-full');
      asideMenu.inert = true;
      backdrop.classList.add('hidden');
      menuButton.classList.remove('hidden');
      menuButton.setAttribute('aria-expanded', 'false');
      if (devolverFoco) menuButton.focus();
    };

    menuButton.addEventListener('click', () => {
      const open = asideMenu.classList.toggle('-translate-x-full') === false;
      asideMenu.inert = !open;
      backdrop.classList.toggle('hidden', !open);
      menuButton.classList.toggle('hidden', open);
      menuButton.setAttribute('aria-expanded', String(open));
      if (open && closeButton) closeButton.focus();
    });

    if (closeButton) {
      closeButton.addEventListener('click', () => cerrar(true));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !asideMenu.classList.contains('-translate-x-full')) {
        cerrar(true);
      }
    });

    backdrop.addEventListener('click', () => cerrar(false));

    this.cargarIconosSecciones(base);
  }

  async cargarIconosSecciones(base) {
    const contenedor = this.querySelector('#aside-menu-iconos');
    if (!contenedor) return;

    try {
      const secciones = await obtenerSeccionesActivas();
      contenedor.innerHTML = secciones.map((sec) => {
        const nombre = capitalizar(sec.nombre);
        const icono = normalizarIconoLucide(sec.icono);
        return `
          <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition">
            <a href="${base}/pages/tienda/busqueda.html?categoria=${encodeURIComponent(sec.nombre)}"
              aria-label="${escaparHtml(nombre)}" title="${escaparHtml(nombre)}"
              class="flex items-center justify-center p-3">
              <i data-lucide="${escaparHtml(icono)}" class="w-7 h-7" aria-hidden="true"></i>
            </a>
          </div>
        `;
      }).join('');
      await renderizarIconosLucide(contenedor, { width: 28, height: 28 });
    } catch (error) {
      console.error('No se pudieron cargar los íconos del menú lateral:', error);
    }
  }
}

if (!customElements.get('cafe-menu-lateral')) {
  customElements.define('cafe-menu-lateral', CafeMenuLateral);
}
