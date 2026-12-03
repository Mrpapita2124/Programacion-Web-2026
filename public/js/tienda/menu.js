import { bloquearTiendaParaStaff } from '../core/sesion.js?v=2';
bloquearTiendaParaStaff('../..');

import '../componentes/cafeHeader.js?v=13';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=8';
import { obtenerProductos, obtenerSeccionesActivas } from '../core/api.js?v=13';
import { iniciarSugerenciasBusqueda } from './buscadorSugerencias.js?v=2';
import { iniciarCarrito, agregarAlCarrito, renderizarCarrito } from './carrito.js?v=7';
import { escaparHtml } from '../core/seguridad.js';

const contenedorTarjetas = document.querySelector('#contenedor-tarjetas');
const busquedaInput = document.querySelector('#busqueda');
const contenedorFiltros = document.querySelector('#contenedor-filtros');
const navFiltros = document.querySelector('#nav');
const btnAbrirFiltros = document.querySelector('#btn-abrir-filtros');
const btnCerrarFiltros = document.querySelector('#btn-cerrar-filtros');
const filtrosBackdrop = document.querySelector('#filtros-backdrop');

const mqDesktop = window.matchMedia('(min-width: 768px)');

function sincronizarInertFiltros() {
  if (!navFiltros) return;
  if (mqDesktop.matches) {
    navFiltros.inert = false;
  } else {
    navFiltros.inert = navFiltros.classList.contains('translate-y-full');
  }
}

function abrirFiltros() {
  navFiltros.classList.remove('translate-y-full');
  filtrosBackdrop.classList.remove('hidden');
  sincronizarInertFiltros();
}

function cerrarFiltros(devolverFoco = false) {
  navFiltros.classList.add('translate-y-full');
  filtrosBackdrop.classList.add('hidden');
  sincronizarInertFiltros();
  if (devolverFoco && btnAbrirFiltros) btnAbrirFiltros.focus();
}

btnAbrirFiltros.addEventListener('click', abrirFiltros);
btnCerrarFiltros.addEventListener('click', () => cerrarFiltros(true));
filtrosBackdrop.addEventListener('click', () => cerrarFiltros(false));
mqDesktop.addEventListener('change', sincronizarInertFiltros);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !mqDesktop.matches && !navFiltros.classList.contains('translate-y-full')) {
    cerrarFiltros(true);
  }
});
sincronizarInertFiltros();

let menuCafeteria = [];
let categoriaActual = 'todas';

function capitalizar(texto) {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function normalizar(texto) {
  return (texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function marcarFiltroActivo(categoria) {
  const catBuscada = normalizar(categoria);
  const botones = contenedorFiltros.querySelectorAll('button[data-categoria]');
  botones.forEach((boton) => {
    if (normalizar(boton.dataset.categoria) === catBuscada) {
      categoriaActual = boton.dataset.categoria;
      boton.classList.add('active');
    } else {
      boton.classList.remove('active');
    }
  });
}

function renderizarFiltros(secciones) {
  const html = secciones
    .map((sec) => `<button type="button" data-categoria="${escaparHtml(sec.nombre)}" class="w-full px-4">${escaparHtml(capitalizar(sec.nombre))}</button>`)
    .join('');
  contenedorFiltros.insertAdjacentHTML('beforeend', html);
}

async function cargarMenu() {
  contenedorTarjetas.innerHTML = '<p class="col-span-full text-center w-full py-8">Cargando menú...</p>';

  try {
    const [productos, secciones] = await Promise.all([
      obtenerProductos(),
      obtenerSeccionesActivas()
    ]);
    menuCafeteria = productos;
    renderizarFiltros(secciones);
    if (categoriaURL) {
      marcarFiltroActivo(categoriaURL);
    }
    renderizarCarrito();
    filtrar();
  } catch (error) {
    console.error(error);
    contenedorTarjetas.innerHTML = `
      <p class="col-span-full text-center text-red-500 w-full py-8">
        No se pudo cargar el menú. Intenta nuevamente.
      </p>
    `;
  }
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
        <div class="px-3 pt-3 sm:px-6 sm:pt-4 flex-1 flex flex-col">
          <div class="font-bold text-sm sm:text-xl mb-1 sm:mb-2 truncate">${escaparHtml(item.nombre)}</div>
          <p class="text-xs sm:text-base opacity-85 mb-2 line-clamp-2">${escaparHtml(item.descripcion)}</p>
        </div>
      </a>
      <div class="px-3 pb-3 sm:px-5 sm:pb-4 pt-2 flex flex-wrap items-center justify-between gap-2">
        <span class="precio-badge inline-block rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-xs sm:text-sm font-semibold whitespace-nowrap">$${escaparHtml(item.precio)}${unidadTexto}</span>
        <button type="button" data-agregar-id="${escaparHtml(item.id)}" ${agotado ? 'disabled' : ''}
          class="btn-ver-mas min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer">
          ${agotado ? 'Agotado' : '+ Agregar'}
        </button>
      </div>
    </article>
  `;
}

function rellenarCompleto() {
  contenedorTarjetas.innerHTML = menuCafeteria.map(crearTarjetaHtml).join('');
}

function rellenarFiltrado(resultados) {
  if (resultados.length === 0) {
    contenedorTarjetas.innerHTML = `
      <div class="col-span-full text-center py-12 flex flex-col items-center gap-4">
        <p class="text-lg opacity-75">No se encontraron productos que coincidan con tu búsqueda.</p>
        <button type="button" id="btn-limpiar-filtros" class="btn-ver-mas px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer">
          Ver todos los productos
        </button>
      </div>
    `;
    return;
  }
  contenedorTarjetas.innerHTML = resultados.map(crearTarjetaHtml).join('');
}

function filtrar() {
  const texto = normalizar(busquedaInput?.value || '');

  if (categoriaActual === 'todas' && texto === '') {
    rellenarCompleto();
    return;
  }

  const resultados = menuCafeteria.filter((item) => {
    const coincideCategoria = categoriaActual === 'todas' || normalizar(item.categoria) === normalizar(categoriaActual);
    const coincideNombre = normalizar(item.nombre).includes(texto);
    const coincideDescripcion = normalizar(item.descripcion).includes(texto);
    return coincideCategoria && (!texto || coincideNombre || coincideDescripcion);
  });

  rellenarFiltrado(resultados);
}

if (busquedaInput) {
  busquedaInput.addEventListener('input', filtrar);
  busquedaInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const termino = busquedaInput.value.trim();
      const params = new URLSearchParams();
      if (categoriaActual && categoriaActual !== 'todas') {
        params.set('categoria', categoriaActual);
      }
      if (termino !== '') {
        params.set('busqueda', termino);
      }
      const query = params.toString();
      window.location.href = query ? `busqueda.html?${query}` : 'busqueda.html';
    }
  });
}

contenedorFiltros.addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-categoria]');
  if (!boton) return;
  marcarFiltroActivo(boton.dataset.categoria);
  filtrar();
  if (!mqDesktop.matches) cerrarFiltros(false);
});

const urlParams = new URLSearchParams(window.location.search);
const categoriaURL = urlParams.get('categoria');
const busquedaURL = urlParams.get('busqueda');

if (busquedaURL && busquedaInput) {
  busquedaInput.value = busquedaURL;
}

contenedorTarjetas.addEventListener('click', (e) => {
  if (e.target.closest('#btn-limpiar-filtros')) {
    if (busquedaInput) busquedaInput.value = '';
    marcarFiltroActivo('todas');
    filtrar();
    return;
  }
  const btn = e.target.closest('[data-agregar-id]');
  if (!btn) return;
  agregarAlCarrito(btn.dataset.agregarId);
});

iniciarSugerenciasBusqueda(busquedaInput, () => menuCafeteria);
iniciarCarrito(() => menuCafeteria);

cargarMenu();
