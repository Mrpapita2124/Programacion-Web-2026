import { obtenerSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';

class CafeMenuLateral extends HTMLElement {
  connectedCallback() {
    const base = this.getAttribute('base') || '../..';
    const top = this.getAttribute('top') || 'top-20';
    const pt = base === '.' ? 'pt-20' : 'pt-36';
    const sesion = obtenerSesion();
    const logueado = Boolean(sesion && sesion.nombre);
    const textoUsuario = logueado ? escaparHtml(sesion.nombre) : 'Iniciar sesión';
    const hrefUsuario = logueado ? `${base}/pages/auth/perfil.html` : `${base}/pages/auth/formularioInicioSesion.html`;
    const esStaff = sesion && (sesion.rol === 'admin' || sesion.rol === 'empleado');
    const hrefPanel = sesion?.rol === 'admin' ? `${base}/pages/admin/admin.html` : `${base}/pages/admin/adminPedidos.html`;

    const itemPanel = esStaff
      ? `<li><a class="btn-ver-mas px-4 py-3 rounded-xl font-bold transition-all duration-200 block text-center"
          href="${hrefPanel}">Ir al Panel</a></li>`
      : '';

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
          flex flex-col justify-start gap-2 ${pt} pb-8 px-5 text-lg font-bold -z-10 shadow-2xl overflow-y-auto">
          <li class="aside-menu__nav pb-4 mb-2">
            <div class="grid grid-cols-2 gap-2.5">
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                href="${base}/pages/tienda/busqueda.html?categoria=calientes" aria-label="Bebidas calientes" title="Bebidas calientes" class="flex items-center justify-center p-3"><svg
                xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M10 2v2" /><path d="M14 2v2" />
                <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
                <path d="M6 2v2" />
              </svg></a></div>
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                href="${base}/pages/tienda/busqueda.html?categoria=bebidas frías" aria-label="Bebidas frías" title="Bebidas frías" class="flex items-center justify-center p-3"><svg
                xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m10 20-1.25-2.5L6 18" /><path d="M10 4 8.75 6.5 6 6" />
                <path d="m14 20 1.25-2.5L18 18" /><path d="m14 4 1.25 2.5L18 6" />
                <path d="m17 21-3-6h-4" /><path d="m17 3-3 6 1.5 3" />
                <path d="M2 12h6.5L10 9" /><path d="m20 10-1.5 2 1.5 2" />
                <path d="M22 12h-6.5L14 15" /><path d="m4 10 1.5 2L4 14" />
                <path d="m7 21 3-6-1.5-3" /><path d="m7 3 3 6h4" />
              </svg></a></div>
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                href="${base}/pages/tienda/busqueda.html?categoria=postres" aria-label="Postres" title="Postres" class="flex items-center justify-center p-3"><svg
                xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
                <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
                <path d="M2 21h20" /><path d="M7 8v3" /><path d="M12 8v3" /><path d="M17 8v3" />
                <path d="M7 4h.01" /><path d="M12 4h.01" /><path d="M17 4h.01" />
              </svg></a></div>
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                href="${base}/pages/tienda/busqueda.html?categoria=extras" aria-label="Extras" title="Extras" class="flex items-center justify-center p-3"><svg
                xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8 2h8" />
                <path d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2" />
                <path d="M7 15a6.472 6.472 0 0 1 5 0 6.47 6.47 0 0 0 5 0" />
              </svg></a></div>
            </div>
          </li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/productos.html">Catálogo</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/promociones.html">Promociones</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/busqueda.html">Todo el menú</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${base}/pages/tienda/ubicaciones.html">Ubicaciones</a></li>
          ${itemPanel}
          <li class="mt-auto pt-4"><a
            class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
            href="${hrefUsuario}">${textoUsuario}</a></li>
          ${itemRegistro}
        </ul>
      </aside>
    `;

    const asideMenu = this.querySelector('#aside-menu');
    const menuButton = this.querySelector('#menu-toggle');
    if (!asideMenu || !menuButton) return;
    asideMenu.inert = true;

    const backdrop = document.createElement('div');
    backdrop.className = 'hidden fixed inset-0 bg-black/50 z-[35] md:hidden';
    document.body.appendChild(backdrop);

    const cerrar = (devolverFoco = false) => {
      asideMenu.classList.add('-translate-x-full');
      asideMenu.inert = true;
      backdrop.classList.add('hidden');
      menuButton.setAttribute('aria-expanded', 'false');
      if (devolverFoco) menuButton.focus();
    };

    menuButton.addEventListener('click', () => {
      const open = asideMenu.classList.toggle('-translate-x-full') === false;
      asideMenu.inert = !open;
      backdrop.classList.toggle('hidden', !open);
      menuButton.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !asideMenu.classList.contains('-translate-x-full')) {
        cerrar(true);
      }
    });

    backdrop.addEventListener('click', () => cerrar(false));
  }
}

if (!customElements.get('cafe-menu-lateral')) {
  customElements.define('cafe-menu-lateral', CafeMenuLateral);
}
