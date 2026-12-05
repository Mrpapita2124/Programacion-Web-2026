import { bloquearTiendaParaStaff, estaLogueado } from '../core/sesion.js?v=2';
bloquearTiendaParaStaff('../..');

import '../componentes/cafeHeader.js?v=13';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=8';
import { obtenerProductos, obtenerProductoPorId } from '../core/api.js?v=13';
import { iniciarSugerenciasBusqueda } from './buscadorSugerencias.js?v=2';
import { iniciarCarrito, agregarAlCarrito, renderizarCarrito } from './carrito.js?v=7';
import { escaparHtml } from '../core/seguridad.js';

const contenedorProducto = document.querySelector('#contenedor-producto');
const contenedorRecomendaciones = document.querySelector('#contenedor-recomendaciones');
const busquedaInput = document.querySelector('#busqueda');

let menuCafeteria = [];

function normalizar(texto) {
  return (texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function crearTarjetaHtml(item) {
  const unidadTexto = item.unidad_medida ? ` / ${escaparHtml(item.unidad_medida)}` : '';
  const agotado = item.disponibles !== undefined && item.disponibles <= 0;
  return `
    <article class="estanteria text-[var(--texto)] w-full max-w-[300px] mx-auto flex flex-col h-full rounded-xl overflow-hidden shadow-lg relative transform transition-all duration-300 ease-in-out hover:scale-[1.03] hover:-translate-y-1.5 hover:shadow-2xl hover:z-10">
      <a href="producto.html?id=${encodeURIComponent(item.id)}" class="flex flex-col flex-1 cursor-pointer">
        <div class="w-full h-44 sm:h-52 shrink-0 flex items-center justify-center overflow-hidden">
          <img class="w-full h-full object-contain" src="${escaparHtml(item.imagen)}" alt="${escaparHtml(item.nombre)}">
        </div>
        <div class="px-4 sm:px-6 pt-4 flex-1 flex flex-col">
          <div class="font-bold text-base sm:text-xl mb-2 truncate">${escaparHtml(item.nombre)}</div>
          <p class="text-xs sm:text-base mb-2 line-clamp-2 opacity-85">${escaparHtml(item.descripcion)}</p>
        </div>
      </a>
      <div class="px-4 sm:px-5 pb-4 pt-2 flex flex-wrap items-center justify-between gap-2">
        <span class="precio-badge inline-block rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap">$${escaparHtml(item.precio)}${unidadTexto}</span>
        <button type="button" data-agregar-id="${escaparHtml(item.id)}" ${agotado ? 'disabled' : ''}
          class="btn-ver-mas min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer">
          ${agotado ? 'Agotado' : '+ Agregar'}
        </button>
      </div>
    </article>
  `;
}

function renderizarProducto(item) {
  const unidadTexto = item.unidad_medida ? ` / ${escaparHtml(item.unidad_medida)}` : '';
  const descripcionLarga = item.descripcion_larga || item.descripcion;
  const agotado = item.disponibles !== undefined && item.disponibles <= 0;
  const sesionActiva = estaLogueado();
  const textoStock = agotado ? 'Agotado' : `Disponibles: ${item.disponibles}`;
  const accionPrincipalHtml = (!sesionActiva && !agotado)
    ? `<a href="../auth/formularioInicioSesion.html" class="btn-ver-mas px-6 py-3 rounded-xl font-bold text-sm sm:text-base shadow-md transition inline-block">Inicia sesión para comprar</a>`
    : `<button type="button" id="btn-agregar-producto" data-agregar-id="${escaparHtml(item.id)}" ${agotado ? 'disabled' : ''}
        class="btn-ver-mas px-6 py-3 rounded-xl font-bold text-sm sm:text-base shadow-md transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer">
        ${agotado ? 'Sin disponibilidad' : 'Agregar al carrito'}
      </button>`;
  const imagenes = Array.isArray(item.imagenes) && item.imagenes.length > 0
    ? item.imagenes
    : [item.imagen];

  const miniaturasHtml = imagenes.map((url, idx) => `
    <button type="button" data-thumb-src="${escaparHtml(url)}" aria-label="Ver foto ${idx + 1} de ${escaparHtml(item.nombre)}"
      class="thumb-btn shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 transition cursor-pointer ${idx === 0 ? 'border-[var(--selecionado)] opacity-100 scale-105' : 'border-transparent opacity-65 hover:opacity-100'}">
      <img src="${escaparHtml(url)}" alt="${escaparHtml(item.nombre)} miniatura ${idx + 1}" class="w-full h-full object-cover">
    </button>
  `).join('');

  contenedorProducto.innerHTML = `
    <div class="estanteria text-[var(--texto)] rounded-2xl overflow-hidden shadow-xl p-6 sm:p-8 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-x-12 md:gap-y-4 items-stretch">
      <div class="w-full flex justify-center items-center md:col-start-1 md:row-start-1">
        <img id="imagen-principal" src="${escaparHtml(imagenes[0])}" alt="${escaparHtml(item.nombre)}" class="h-72 sm:h-80 md:h-96 w-auto max-w-full object-contain rounded-xl drop-shadow-md transition-all duration-200">
      </div>
      <div class="flex items-center justify-center gap-2.5 overflow-x-auto max-w-full py-1 px-1 md:col-start-1 md:row-start-2">
        ${miniaturasHtml}
      </div>
      <div class="w-full flex flex-col justify-between items-start gap-6 md:col-start-2 md:row-start-1">
        <div class="flex flex-col items-start gap-4">
          <h1 class="text-3xl sm:text-4xl md:text-5xl font-bold">${escaparHtml(item.nombre)}</h1>
          <p class="text-base sm:text-lg opacity-90 leading-relaxed">${escaparHtml(descripcionLarga)}</p>
        </div>
        <div class="flex flex-col items-start gap-3">
          <div class="flex flex-wrap items-center gap-3">
            <div class="flex items-baseline gap-2">
              <span class="text-3xl sm:text-4xl font-extrabold">$${escaparHtml(item.precio)}</span>
              <span class="text-base sm:text-lg opacity-75 font-semibold">${unidadTexto}</span>
            </div>
            <span class="precio-badge inline-block font-bold text-sm px-3.5 py-1.5 rounded-full">
              ${escaparHtml(textoStock)}
            </span>
          </div>
          <div>
            ${accionPrincipalHtml}
          </div>
        </div>
      </div>
    </div>
  `;
  document.title = `${item.nombre} - 40-20 Café`;
}

function renderizarRecomendaciones(productoActual) {
  const catActual = normalizar(productoActual.categoria);
  let recomendaciones = menuCafeteria.filter((item) =>
    normalizar(item.categoria) === catActual && item.id !== productoActual.id
  );

  if (recomendaciones.length === 0) {
    recomendaciones = menuCafeteria.filter((item) => item.id !== productoActual.id).slice(0, 5);
  }

  const subtitulo = document.querySelector('#subtitulo-recomendaciones');
  if (subtitulo) {
    subtitulo.textContent = `Otras opciones en ${productoActual.categoria}`;
  }

  contenedorRecomendaciones.innerHTML = recomendaciones.map(crearTarjetaHtml).join('');
}

async function cargarProducto() {
  contenedorProducto.innerHTML = '<p class="text-center w-full py-12">Cargando producto...</p>';

  try {
    menuCafeteria = await obtenerProductos();
    renderizarCarrito();

    const urlParams = new URLSearchParams(window.location.search);
    const idParam = parseInt(urlParams.get('id'), 10);
    const idObjetivo = Number.isNaN(idParam) ? menuCafeteria[0]?.id : idParam;
    const productoActual = await obtenerProductoPorId(idObjetivo);

    renderizarProducto(productoActual);
    renderizarRecomendaciones(productoActual);
  } catch (error) {
    console.error(error);
    const noDisponible = (error?.message || '').toLowerCase().includes('no encontrado');
    contenedorProducto.innerHTML = noDisponible
      ? `
        <div class="estanteria text-[var(--texto)] rounded-2xl p-8 text-center flex flex-col items-center gap-4 shadow-xl">
          <h1 class="text-2xl sm:text-3xl font-extrabold">Producto no disponible</h1>
          <p class="text-sm sm:text-base opacity-80">Este producto fue dado de baja o ya no está disponible en el menú.</p>
          <a href="productos.html" class="btn-ver-mas px-5 py-2.5 rounded-xl font-bold text-sm">Explorar menú</a>
        </div>
      `
      : `
        <p class="text-center text-red-500 w-full py-12">
          No se pudo cargar la información del producto. Intenta nuevamente.
        </p>
      `;

    if (noDisponible && menuCafeteria.length > 0 && contenedorRecomendaciones) {
      const subtitulo = document.querySelector('#subtitulo-recomendaciones');
      if (subtitulo) {
        subtitulo.textContent = 'Algunas opciones disponibles en el menú';
      }
      contenedorRecomendaciones.innerHTML = menuCafeteria.slice(0, 5).map(crearTarjetaHtml).join('');
    }
  }
}

if (busquedaInput) {
  busquedaInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && busquedaInput.value.trim() !== '') {
      window.location.href = `busqueda.html?busqueda=${encodeURIComponent(busquedaInput.value.trim())}`;
    }
  });
}

contenedorProducto.addEventListener('click', (e) => {
  const thumb = e.target.closest('[data-thumb-src]');
  if (!thumb) return;

  const imgPrincipal = document.querySelector('#imagen-principal');
  if (imgPrincipal) {
    imgPrincipal.src = thumb.dataset.thumbSrc;
  }

  contenedorProducto.querySelectorAll('.thumb-btn').forEach((btn) => {
    btn.classList.remove('border-[var(--selecionado)]', 'opacity-100', 'scale-105');
    btn.classList.add('border-transparent', 'opacity-65');
  });
  thumb.classList.remove('border-transparent', 'opacity-65');
  thumb.classList.add('border-[var(--selecionado)]', 'opacity-100', 'scale-105');
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-agregar-id]');
  if (!btn) return;
  agregarAlCarrito(btn.dataset.agregarId);
});

if (document.referrer && !document.referrer.includes('producto.html')) {
  sessionStorage.setItem('paginaAnteriorProducto', document.referrer);
}

const btnVolver = document.querySelector('#btn-volver');
if (btnVolver) {
  btnVolver.addEventListener('click', () => {
    const paginaAnterior = sessionStorage.getItem('paginaAnteriorProducto');
    window.location.href = paginaAnterior || 'productos.html';
  });
}

iniciarSugerenciasBusqueda(busquedaInput, () => menuCafeteria);
iniciarCarrito(() => menuCafeteria);

cargarProducto();
