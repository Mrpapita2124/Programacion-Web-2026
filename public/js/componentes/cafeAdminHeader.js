import { obtenerSesion, cerrarSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';

class CafeAdminHeader extends HTMLElement {
          connectedCallback() {
                    const sesion = obtenerSesion();
                    const esAdmin = sesion && sesion.rol === 'admin';
                    const rolActual = sesion?.rol || 'empleado';
                    const nombreAdmin = sesion && sesion.nombre ? sesion.nombre : (esAdmin ? 'Admin' : 'Empleado');
                    const paginaActual = window.location.pathname.split('/').pop();

                    const opcionesNav = [
                              {
                                        href: 'admin.html',
                                        texto: esAdmin ? 'Productos y Secciones' : 'Productos',
                                        paginas: ['admin.html', 'adminProducto.html'],
                                        roles: ['admin', 'empleado']
                              },
                              {
                                        href: 'adminUsuarios.html',
                                        texto: 'Usuarios',
                                        paginas: ['adminUsuarios.html'],
                                        roles: ['admin']
                              },
                              {
                                        href: 'adminPedidos.html',
                                        texto: 'Pedidos',
                                        paginas: ['adminPedidos.html'],
                                        roles: ['admin', 'empleado']
                              }
                    ];

                    const linksNavHtml = opcionesNav
                              .filter((op) => op.roles.includes(rolActual))
                              .map((op) => {
                                        const activa = op.paginas.includes(paginaActual) ? 'underline decoration-2 underline-offset-4' : '';
                                        return `
 <li>
 <a href="${op.href}" class="px-3 py-1 rounded-lg transition ${activa}">
 ${op.texto}
 </a>
 </li>
 `;
                              })
                              .join('');

                    this.style.display = 'block';
                    this.style.width = '100%';
                    this.classList.add('sticky', 'top-0', 'z-30');

                    this.innerHTML = `
 <header class="w-full shadow-md transition-colors duration-300" id="header">
 <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-6 px-4 sm:px-8 py-3">
 <a href="${esAdmin ? 'admin.html' : 'adminPedidos.html'}" class="shrink-0">
 <img src="../../assets/img/recursos/logo.png" alt="Logo de 40-20 Café"
 class="h-12 sm:h-16 w-auto transition-transform duration-300 hover:scale-105">
 </a>

 <input type="search" id="busqueda-admin" placeholder="Buscar producto por nombre o descripción..."
 class="flex-1 min-w-[200px] max-w-xl h-10 sm:h-11 rounded-xl px-4 placeholder:opacity-60 shadow-sm transition">

 <div class="flex items-center gap-3 shrink-0">
 <span class="text-sm font-semibold hidden sm:inline">${escaparHtml(nombreAdmin)}</span>
 <button type="button" id="btn-cerrar-sesion"
 class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold hover:opacity-75 transition cursor-pointer">
 Cerrar sesión
 </button>
 </div>
 </div>

 <nav class="subnav w-full ">
 <ul
 class="max-w-7xl mx-auto flex items-center gap-2 sm:gap-6 px-4 sm:px-8 py-2 overflow-x-auto text-sm sm:text-base font-semibold whitespace-nowrap">
 ${linksNavHtml}
 </ul>
 </nav>
 </header>
 `;

                    this.querySelector('#btn-cerrar-sesion').addEventListener('click', () => {
                              cerrarSesion();
                              window.location.href = '../auth/formularioInicioSesion.html';
                    });

                    const inputBusqueda = this.querySelector('#busqueda-admin');
                    if (inputBusqueda && paginaActual !== 'admin.html') {
                              inputBusqueda.addEventListener('keydown', (e) => {
                                        if (e.key === 'Enter') {
                                                  const q = inputBusqueda.value.trim();
                                                  window.location.href = q ? `admin.html?buscar=${encodeURIComponent(q)}` : 'admin.html';
                                        }
                              });
                    }
          }
}

if (!customElements.get('cafe-admin-header')) {
          customElements.define('cafe-admin-header', CafeAdminHeader);
}
