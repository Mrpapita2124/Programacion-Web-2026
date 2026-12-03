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

const gridCategorias = document.querySelector('#grid-categorias');
const seccionesCategorias = document.querySelector('#secciones-categorias');
const busquedaInput = document.querySelector('#busqueda');

let listaProductos = [];

function capitalizar(texto) {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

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
        <div class="px-3 pt-3 sm:px-5 sm:pt-4 flex-1 flex flex-col">
          <div class="font-bold text-sm sm:text-xl mb-1 sm:mb-1.5 truncate">${escaparHtml(item.nombre)}</div>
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

function mezclarProductos(productos) {
  const copia = [...productos];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function crearMiniTarjetaHtml(item) {
  return `
    <a href="producto.html?id=${encodeURIComponent(item.id)}" class="mini-tarjeta group flex flex-col gap-2 p-2 rounded-xl transition">
      <div class="aspect-square w-full overflow-hidden rounded-lg">
        <img src="${escaparHtml(item.imagen)}" alt="${escaparHtml(item.nombre)}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300">
      </div>
      <span class="text-sm sm:text-base font-bold truncate">${escaparHtml(item.nombre)}</span>
    </a>
  `;
}

function renderizarCajasCategoria(productos) {
  const aleatorios = mezclarProductos(productos);
  const masVendidos = aleatorios.slice(0, 12);
  const nuevasAdiciones = aleatorios.slice(12, 16);

  gridCategorias.innerHTML = `
    <div class="tarjeta sm:col-span-2 lg:col-span-3 rounded-2xl shadow-xl p-5">
      <h2 class="text-xl sm:text-2xl font-bold mb-4">Los más vendidos</h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        ${masVendidos.map(crearMiniTarjetaHtml).join('')}
      </div>
    </div>

    <div class="tarjeta sm:col-span-2 lg:col-span-1 rounded-2xl shadow-xl p-5">
      <h2 class="text-xl sm:text-2xl font-bold mb-4">Nuevas adiciones</h2>
      <div class="grid grid-cols-2 gap-3">
        ${nuevasAdiciones.map(crearMiniTarjetaHtml).join('')}
      </div>
    </div>
  `;
}

function renderizarEstanterias(productos, secciones) {
  seccionesCategorias.innerHTML = secciones.map((sec) => {
    const itemsCat = productos.filter((p) => normalizar(p.categoria) === normalizar(sec.nombre)).slice(0, 5);
    if (itemsCat.length === 0) return '';

    return `
      <div class="estanteria-seccion rounded-2xl p-5 sm:p-7 shadow-md">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 class="text-2xl sm:text-3xl font-bold">${escaparHtml(capitalizar(sec.nombre))}</h2>
            ${sec.descripcion ? `<p class="text-sm opacity-75">${escaparHtml(sec.descripcion)}</p>` : ''}
          </div>
          <a href="busqueda.html?categoria=${encodeURIComponent(sec.nombre)}" class="btn-ver-mas text-sm sm:text-base font-bold px-4 py-2 rounded-xl transition-colors duration-300">
            Ver más →
          </a>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5">
          ${itemsCat.map(crearTarjetaHtml).join('')}
        </div>
      </div>
    `;
  }).join('');
}

async function cargarTienda() {
  try {
    const [productos, secciones] = await Promise.all([
      obtenerProductos(),
      obtenerSeccionesActivas()
    ]);
    listaProductos = productos;
    renderizarCarrito();

    renderizarCajasCategoria(productos);
    renderizarEstanterias(productos, secciones);
  } catch (error) {
    console.error(error);
    gridCategorias.innerHTML = '<p class="col-span-full text-center text-red-500 py-8">No se pudieron cargar los productos.</p>';
  }
}

if (busquedaInput) {
  busquedaInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const termino = busquedaInput.value.trim();
      window.location.href = termino
        ? `busqueda.html?busqueda=${encodeURIComponent(termino)}`
        : 'busqueda.html';
    }
  });
}

seccionesCategorias.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-agregar-id]');
  if (!btn) return;
  agregarAlCarrito(btn.dataset.agregarId);
});

iniciarSugerenciasBusqueda(busquedaInput, () => listaProductos);
iniciarCarrito(() => listaProductos);

cargarTienda();
