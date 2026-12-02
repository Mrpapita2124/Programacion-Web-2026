import { obtenerSeccionesActivas } from '../core/api.js?v=12';
import { obtenerSesion } from '../core/sesion.js';

function capitalizar(texto) {
          if (!texto) return '';
          return texto.charAt(0).toUpperCase() + texto.slice(1);
}

class CafeHeader extends HTMLElement {
          connectedCallback() {
                    const base = this.getAttribute('base') || '../..';
                    const sesion = obtenerSesion();
                    const logueado = Boolean(sesion && sesion.nombre);
                    const textoUsuario = logueado ? sesion.nombre : 'Iniciar sesión';
                    const hrefUsuario = logueado ? `${base}/pages/auth/perfil.html` : `${base}/pages/auth/formularioInicioSesion.html`;
                    this.style.display = 'block';
                    this.style.width = '100%';
                    this.classList.add('sticky', 'top-0', 'z-30');

                    this.innerHTML = `
 <header class="w-full shadow-md" id="header">
 <div class="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-6 px-4 sm:px-8 py-3">
 <a href="${base}/index.html" class="shrink-0">
 <img src="${base}/assets/img/recursos/logo.png" alt="Logo de 40-20 Café"
 class="h-12 sm:h-16 w-auto transition-transform duration-300 hover:scale-105">
 </a>

 <input type="text" id="busqueda" name="usuario" placeholder="Buscar Producto..."
 class="flex-1 max-w-xl h-10 sm:h-11 rounded-xl px-4 placeholder:opacity-60 shadow-sm transition">

 <a href="${hrefUsuario}"
 class="shrink-0 px-2 py-1.5 transition-all duration-300 hover:opacity-75 hidden md:flex items-center justify-center gap-2"
 aria-label="${textoUsuario}">
 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none"
 stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
 class="lucide lucide-user preview-icon shrink-0">
 <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
 <circle cx="12" cy="7" r="4" />
 </svg>
 <span class="text-sm font-semibold whitespace-nowrap">${textoUsuario}</span>
 </a>
 </div>

 <nav class="subnav hidden md:block w-full ">
 <ul id="subnav-lista"
 class="max-w-7xl mx-auto flex items-center gap-2 sm:gap-6 px-4 sm:px-8 py-2 overflow-x-auto text-sm sm:text-base font-semibold whitespace-nowrap">
 <li><a href="${base}/pages/tienda/productos.html" class="px-3 py-1 rounded-lg transition">Inicio</a></li>
 <li><a href="${base}/pages/tienda/busqueda.html" class="px-3 py-1 rounded-lg transition">Todo el menú</a></li>
 </ul>
 </nav>
 </header>
 `;

                    this.cargarSecciones(base);
          }

          async cargarSecciones(base) {
                    const lista = this.querySelector('#subnav-lista');
                    if (!lista) return;

                    try {
                              const secciones = await obtenerSeccionesActivas();
                              const enlaces = secciones
                                        .map(
                                                  sec =>
                                                            `<li><a href="${base}/pages/tienda/busqueda.html?categoria=${encodeURIComponent(sec.nombre)}" class="px-3 py-1 rounded-lg transition">${capitalizar(sec.nombre)}</a></li>`
                                        )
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
