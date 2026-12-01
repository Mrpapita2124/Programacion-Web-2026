import { obtenerSesion } from '../sesion.js';

class CafeMenuLateral extends HTMLElement {
  connectedCallback() {
    const base = this.getAttribute('base') || '..';
    const top = this.getAttribute('top') || 'top-20';
    const pt = base === '.' ? 'pt-20' : 'pt-36';
    const sesion = obtenerSesion();
    const logueado = Boolean(sesion && sesion.nombre);
    const textoUsuario = logueado ? sesion.nombre : 'Iniciar sesión';
    const itemRegistro = logueado
      ? ''
      : `<li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
              href="${base}/pages/formularioRegistro.html">Registrarse</a></li>`;

    this.innerHTML = `
      <aside class="fixed ${top} left-0 z-40 md:hidden">
        <button id="menu-toggle" aria-label="Abrir menú" aria-expanded="false"
          class="menu-toggle aside-panel flex flex-col gap-1.5 backdrop-blur-lg rounded-r-xl py-4 px-3.5 shadow-lg transition-all duration-300">
          <span class="menu-toggle__bar--top"></span>
          <span class="menu-toggle__bar--middle"></span>
          <span class="menu-toggle__bar--bottom"></span>
        </button>

        <ul id="aside-menu"
          class="aside-panel fixed top-0 left-0 h-screen w-72 -translate-x-full transition-transform duration-300
           backdrop-blur-lg flex flex-col justify-start gap-2 ${pt} pb-8 px-5 text-lg font-bold -z-10 shadow-2xl border-r overflow-y-auto">
          <li class="aside-menu__nav pb-4 mb-2 border-b borde-suave">
            <div class="grid grid-cols-2 gap-2.5">
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                  href="${base}/pages/busqueda.html?categoria=calientes" class="flex items-center justify-center p-3"><svg
                    xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="M10 2v2" />
                    <path d="M14 2v2" />
                    <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
                    <path d="M6 2v2" />
                  </svg></a></div>
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                  href="${base}/pages/busqueda.html?categoria=bebidas frías" class="flex items-center justify-center p-3"><svg
                    xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="m10 20-1.25-2.5L6 18" />
                    <path d="M10 4 8.75 6.5 6 6" />
                    <path d="m14 20 1.25-2.5L18 18" />
                    <path d="m14 4 1.25 2.5L18 6" />
                    <path d="m17 21-3-6h-4" />
                    <path d="m17 3-3 6 1.5 3" />
                    <path d="M2 12h6.5L10 9" />
                    <path d="m20 10-1.5 2 1.5 2" />
                    <path d="M22 12h-6.5L14 15" />
                    <path d="m4 10 1.5 2L4 14" />
                    <path d="m7 21 3-6-1.5-3" />
                    <path d="m7 3 3 6h4" />
                  </svg></a></div>
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                  href="${base}/pages/busqueda.html?categoria=postres" class="flex items-center justify-center p-3"><svg
                    xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
                    <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
                    <path d="M2 21h20" />
                    <path d="M7 8v3" />
                    <path d="M12 8v3" />
                    <path d="M17 8v3" />
                    <path d="M7 4h.01" />
                    <path d="M12 4h.01" />
                    <path d="M17 4h.01" />
                  </svg></a></div>
              <div class="mini-tarjeta aside-link rounded-xl hover:scale-105 transition"><a
                  href="${base}/pages/busqueda.html?categoria=extras" class="flex items-center justify-center p-3"><svg
                    xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="M8 2h8" />
                    <path
                      d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2" />
                    <path d="M7 15a6.472 6.472 0 0 1 5 0 6.47 6.47 0 0 0 5 0" />
                  </svg></a></div>
            </div>
          </li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
              href="${base}/pages/promociones.html">Promociones</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
              href="${base}/pages/productos.html">Productos</a></li>
          <li><a class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
              href="${base}/pages/ubicaciones.html">Ubicaciones</a></li>
          <li class="mt-auto pt-4 border-t borde-suave"><a
              class="aside-link px-4 py-3 rounded-xl hover:translate-x-1 transition-all duration-200 block"
              href="${base}/pages/formularioInicioSesion.html">${textoUsuario}</a></li>
          ${itemRegistro}
        </ul>
      </aside>
    `;

    const asideMenu = this.querySelector('#aside-menu');
    const menuButton = this.querySelector('#menu-toggle');
    if (!asideMenu || !menuButton) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[35] md:hidden';
    document.body.appendChild(backdrop);

    const cerrar = () => {
      asideMenu.classList.add('-translate-x-full');
      backdrop.classList.add('hidden');
      menuButton.setAttribute('aria-expanded', 'false');
    };

    menuButton.addEventListener('click', () => {
      const open = asideMenu.classList.toggle('-translate-x-full') === false;
      backdrop.classList.toggle('hidden', !open);
      menuButton.setAttribute('aria-expanded', String(open));
    });

    backdrop.addEventListener('click', cerrar);
  }
}

if (!customElements.get('cafe-menu-lateral')) {
  customElements.define('cafe-menu-lateral', CafeMenuLateral);
}
