import './componentes/cafeHeader.js';
import './componentes/cafeFooter.js';
import { iniciarBotonTema } from './botonTema.js';
import { obtenerProductos, obtenerProductoPorId } from './api.js?v=3';
import { iniciarSugerenciasBusqueda } from './buscadorSugerencias.js';
import { iniciarCarrito, agregarAlCarrito, renderizarCarrito } from './carrito.js';
import { estaLogueado } from './sesion.js';

iniciarBotonTema();

const contenedorProducto = document.querySelector('#contenedor-producto');
const contenedorRecomendaciones = document.querySelector('#contenedor-recomendaciones');
const busquedaInput = document.querySelector("#busqueda");

let menuCafeteria = [];

function normalizar(texto) {
  return (texto || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function crearTarjetaHtml(item) {
  const unidadTexto = item.unidad_medida ? ` / ${item.unidad_medida}` : '';
  const agotado = item.disponibles !== undefined && item.disponibles <= 0;
  const sesionActiva = estaLogueado();
  const deshabilitado = agotado || !sesionActiva;
  return `
    <a href="producto.html?id=${item.id}" class="tarjeta block max-w-sm rounded overflow-hidden shadow-lg relative transform transition-all duration-300 ease-in-out hover:scale-105 hover:-translate-y-2 hover:shadow-2xl hover:z-10 cursor-pointer">
      <img class="w-full" src="${item.imagen}" alt="${item.nombre}">
      <div class="px-6 py-4">
        <div class="font-bold text-xl mb-2">${item.nombre}</div>
        <p class="text-base">${item.descripcion}</p>
        <div class="flex flex-wrap items-center justify-between gap-2 mt-3">
          <span class="precio-badge inline-block rounded-full px-3 py-1 text-sm font-semibold">$${item.precio}${unidadTexto}</span>
          <button type="button" data-agregar-id="${item.id}" ${deshabilitado ? 'disabled' : ''}
            title="${!sesionActiva && !agotado ? 'Inicia sesión para agregar al carrito' : ''}"
            class="btn-ver-mas px-3 py-1 rounded-lg text-xs font-bold transition disabled:opacity-45 disabled:cursor-not-allowed">
            ${agotado ? 'Agotado' : '+ Agregar'}
          </button>
        </div>
      </div>
    </a>
  `;
}

function renderizarProducto(item) {
  const unidadTexto = item.unidad_medida ? ` / ${item.unidad_medida}` : '';
  const descripcionLarga = item.descripcion_larga || item.descripcion;
  const agotado = item.disponibles !== undefined && item.disponibles <= 0;
  const sesionActiva = estaLogueado();
  const deshabilitado = agotado || !sesionActiva;
  const textoStock = agotado ? 'Agotado' : `Disponibles: ${item.disponibles}`;
  const imagenes = Array.isArray(item.imagenes) && item.imagenes.length > 0
    ? item.imagenes
    : [item.imagen];

  const miniaturasHtml = imagenes.map((url, idx) => `
    <button type="button" data-thumb-src="${url}" aria-label="Ver foto ${idx + 1} de ${item.nombre}"
      class="thumb-btn shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 transition cursor-pointer ${idx === 0 ? 'border-[var(--selecionado)] opacity-100 scale-105' : 'border-transparent opacity-65 hover:opacity-100'}">
      <img src="${url}" alt="${item.nombre} miniatura ${idx + 1}" class="w-full h-full object-cover">
    </button>
  `).join('');

  contenedorProducto.innerHTML = `
    <div class="tarjeta rounded-2xl overflow-hidden shadow-xl p-6 sm:p-8 md:p-10 flex flex-col md:flex-row items-center gap-8 md:gap-12">
      <div class="w-full md:w-1/2 flex flex-col items-center gap-4">
        <div class="w-full flex justify-center">
          <img id="imagen-principal" src="${imagenes[0]}" alt="${item.nombre}" class="h-72 sm:h-80 md:h-96 w-auto max-w-full object-contain rounded-xl drop-shadow-md transition-all duration-200">
        </div>
        <div class="flex items-center justify-center gap-2.5 overflow-x-auto max-w-full py-1 px-1">
          ${miniaturasHtml}
        </div>
      </div>
      <div class="w-full md:w-1/2 flex flex-col items-start gap-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="categoria-badge inline-block font-semibold text-xs uppercase tracking-wider px-3.5 py-1.5 rounded-full shadow-sm">
            ${item.categoria}
          </span>
          <span class="precio-badge inline-block font-semibold text-xs px-3 py-1.5 rounded-full">
            ${textoStock}
          </span>
        </div>
        <h1 class="text-3xl sm:text-4xl md:text-5xl font-bold">${item.nombre}</h1>
        <p class="text-base sm:text-lg opacity-90 leading-relaxed">${descripcionLarga}</p>
        <div class="mt-4 flex flex-wrap items-center gap-4">
          <div class="flex items-baseline gap-2">
            <span class="text-3xl sm:text-4xl font-extrabold">$${item.precio}</span>
            <span class="text-base sm:text-lg opacity-75 font-semibold">${unidadTexto}</span>
          </div>
          <button type="button" id="btn-agregar-producto" data-agregar-id="${item.id}" ${deshabilitado ? 'disabled' : ''}
            title="${!sesionActiva && !agotado ? 'Inicia sesión para agregar al carrito' : ''}"
            class="btn-ver-mas px-6 py-3 rounded-xl font-bold text-sm sm:text-base shadow-md transition disabled:opacity-45 disabled:cursor-not-allowed">
            ${agotado ? 'Sin disponibilidad' : (sesionActiva ? 'Agregar al carrito' : 'Inicia sesión para comprar')}
          </button>
        </div>
      </div>
    </div>
  `;
  document.title = `${item.nombre} - 40-20 Café`;
}

function renderizarRecomendaciones(productoActual) {
  const catActual = normalizar(productoActual.categoria);
  let recomendaciones = menuCafeteria.filter(item =>
    normalizar(item.categoria) === catActual && item.id !== productoActual.id
  );

  if (recomendaciones.length === 0) {
    recomendaciones = menuCafeteria.filter(item => item.id !== productoActual.id).slice(0, 4);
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
    contenedorProducto.innerHTML = `
      <p class="text-center text-red-500 w-full py-12">
        No se pudo cargar la información del producto. Intenta nuevamente.
      </p>
    `;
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
  e.preventDefault();
  e.stopPropagation();
  agregarAlCarrito(btn.dataset.agregarId);
});

if (document.referrer && !document.referrer.includes('producto.html')) {
  sessionStorage.setItem('paginaAnteriorProducto', document.referrer);
}

const btnVolver = document.querySelector('#btn-volver');
btnVolver.addEventListener('click', () => {
  const paginaAnterior = sessionStorage.getItem('paginaAnteriorProducto');
  window.location.href = paginaAnterior;
});

iniciarSugerenciasBusqueda(busquedaInput, () => menuCafeteria);
iniciarCarrito(() => menuCafeteria);

cargarProducto();
