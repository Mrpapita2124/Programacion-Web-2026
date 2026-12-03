import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=8';
import { obtenerSesion, bloquearTiendaParaStaff } from '../core/sesion.js?v=2';
import { obtenerSeccionesActivas, obtenerPromociones } from '../core/api.js?v=15';
import { normalizarIconoLucide, renderizarIconosLucide } from '../core/iconos.js';
import { escaparHtml } from '../core/seguridad.js';

const PLACEHOLDER_COMBO = new URL('../../api/img/promociones/placeholder.png', import.meta.url).href;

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

async function cargarCarruselCombos() {
  const carrusel = document.querySelector('#carrusel-combos-index');
  if (!carrusel) return;

  try {
    const promos = await obtenerPromociones(false);
    const vigentes = (Array.isArray(promos) ? promos : []).filter((p) => p.estado_vigencia === 'vigente');

    if (vigentes.length === 0) {
      carrusel.innerHTML = '<p class="text-sm opacity-75 py-4">Por el momento no hay combos vigentes.</p>';
      return;
    }

    carrusel.innerHTML = vigentes.map((promo) => `
      <article class="estanteria text-[var(--texto)] w-64 sm:w-72 shrink-0 snap-center rounded-2xl overflow-hidden shadow-xl flex flex-col">
        <div class="w-full h-44 overflow-hidden shrink-0">
          <img src="${escaparHtml(promo.imagen || PLACEHOLDER_COMBO)}" alt="${escaparHtml(promo.nombre)}"
            class="w-full h-full object-cover" loading="lazy">
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <h3 class="text-lg font-extrabold truncate">${escaparHtml(promo.nombre)}</h3>
          <a href="pages/tienda/promociones.html?combo=${encodeURIComponent(promo.id)}#combo-${encodeURIComponent(promo.id)}"
            class="btn-ver-mas w-full min-h-[40px] px-4 py-2 rounded-xl font-bold text-sm text-center transition shadow">
            Ver detalles
          </a>
        </div>
      </article>
    `).join('');
  } catch (error) {
    console.error('No se pudieron cargar los combos en el carrusel:', error);
    carrusel.innerHTML = '<p class="text-sm opacity-75 py-4">No se pudieron cargar las promociones.</p>';
  }
}

if (!bloquearTiendaParaStaff('.')) {
  const sesion = obtenerSesion();
  const enlaceSesion = document.querySelector('#enlace-sesion-header');
  const textoSesion = document.querySelector('#texto-sesion-header');
  if (enlaceSesion && sesion && sesion.nombre) {
    if (textoSesion) {
      textoSesion.textContent = sesion.nombre;
    } else {
      enlaceSesion.textContent = sesion.nombre;
    }
    enlaceSesion.href = 'pages/auth/perfil.html';
  }
  cargarIconosNavegacion();
  cargarCarruselCombos();
}
