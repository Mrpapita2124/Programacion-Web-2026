
import './componentes/cafeHeader.js';
import './componentes/cafeFooter.js';
import { iniciarBotonTema } from './botonTema.js';
import { iniciarMenuDesplegable } from './menuDesplegable.js';
import { obtenerProductos, obtenerSeccionesActivas } from './api.js?v=3';
import { iniciarSugerenciasBusqueda } from './buscadorSugerencias.js';
import { iniciarCarrito, agregarAlCarrito, renderizarCarrito } from './carrito.js';
import { estaLogueado } from './sesion.js';

iniciarBotonTema();
iniciarMenuDesplegable();

const contenedorTarjetas = document.querySelector('#contenedor-tarjetas');
const busquedaInput = document.querySelector("#busqueda");
const contenedorFiltros = document.querySelector('#contenedor-filtros');
const navFiltros = document.querySelector('#nav');
const btnAbrirFiltros = document.querySelector('#btn-abrir-filtros');
const btnCerrarFiltros = document.querySelector('#btn-cerrar-filtros');
const filtrosBackdrop = document.querySelector('#filtros-backdrop');

function abrirFiltros() {
  navFiltros.classList.remove('translate-y-full');
  filtrosBackdrop.classList.remove('hidden');
}

function cerrarFiltros() {
  navFiltros.classList.add('translate-y-full');
  filtrosBackdrop.classList.add('hidden');
}

btnAbrirFiltros.addEventListener('click', abrirFiltros);
btnCerrarFiltros.addEventListener('click', cerrarFiltros);
filtrosBackdrop.addEventListener('click', cerrarFiltros);

let menuCafeteria = [];
let categoriaActual = 'todas';

function capitalizar(texto) {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function marcarFiltroActivo(categoria) {
  const catBuscada = normalizar(categoria);
  const botones = contenedorFiltros.querySelectorAll('button[data-categoria]');
  botones.forEach(boton => {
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
    .map(sec => `<button data-categoria="${sec.nombre}" class="w-full px-4">${capitalizar(sec.nombre)}</button>`)
    .join('');
  contenedorFiltros.insertAdjacentHTML('beforeend', html);
}

async function cargarMenu() {
  contenedorTarjetas.innerHTML = '<p class="text-center w-full">Cargando menu...</p>';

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
  }
  catch (error) {
    console.error(error);

    contenedorTarjetas.innerHTML = `
      <p class="text-center text-red-500 w-full">
        No se pudo cargar el menu. Intenta nuevamente.
      </p>
    `;
  }
}

function crearTarjetaHtml(item) {
  const unidadTexto = item.unidad_medida ? ` / ${item.unidad_medida}` : '';
  const agotado = item.disponibles !== undefined && item.disponibles <= 0;
  const sesionActiva = estaLogueado();
  const deshabilitado = agotado || !sesionActiva;
  return `
    <a href="producto.html?id=${item.id}" class="tarjeta block rounded-xl overflow-hidden shadow-lg relative transform transition-all duration-300 ease-in-out hover:scale-105 hover:-translate-y-2 hover:shadow-2xl hover:z-10 cursor-pointer">
      <img class="w-full" src="${item.imagen}" alt="${item.nombre}">
      <div class="p-3 sm:px-6 sm:py-4">
        <div class="font-bold text-sm sm:text-xl mb-1 sm:mb-2 truncate">${item.nombre}</div>
        <p class="text-xs sm:text-base opacity-85 mb-2 line-clamp-2">${item.descripcion}</p>
        <div class="flex flex-wrap items-center justify-between gap-2 mt-2">
          <span class="precio-badge inline-block rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-xs sm:text-sm font-semibold">$${item.precio}${unidadTexto}</span>
          <button type="button" data-agregar-id="${item.id}" ${deshabilitado ? 'disabled' : ''}
            title="${!sesionActiva && !agotado ? 'Inicia sesión para agregar al carrito' : ''}"
            class="btn-ver-mas px-2.5 py-1 rounded-lg text-xs font-bold transition disabled:opacity-45 disabled:cursor-not-allowed">
            ${agotado ? 'Agotado' : '+ Agregar'}
          </button>
        </div>
      </div>
    </a>
  `;
}

function rellenarCompleto() {
  contenedorTarjetas.innerHTML = menuCafeteria.map(crearTarjetaHtml).join('');
}

function rellenarFiltrado(resultados) {
  if (resultados.length === 0) {
    contenedorTarjetas.innerHTML = '<p class="col-span-full text-center text-lg opacity-75 py-12">No se encontraron productos que coincidan con tu búsqueda.</p>';
    return;
  }
  contenedorTarjetas.innerHTML = resultados.map(crearTarjetaHtml).join('');
}

function filtrar() {
  const texto = busquedaInput.value.toLowerCase().trim();

  if (categoriaActual === 'todas' && texto === '') {
    rellenarCompleto();
    return;
  }

  const resultados = menuCafeteria.filter(item => {
    const coincideCategoria = categoriaActual === 'todas' || normalizar(item.categoria) === normalizar(categoriaActual);

    const coincideNombre = item.nombre.toLowerCase().includes(texto);
    const coincideDescripcion = item.descripcion.toLowerCase().includes(texto);

    return coincideCategoria && (coincideNombre || coincideDescripcion);
  });

  rellenarFiltrado(resultados);
}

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

contenedorFiltros.addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-categoria]');
  if (!boton) return;
  marcarFiltroActivo(boton.dataset.categoria);
  filtrar();
});

function normalizar(texto) {
  return (texto || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

const urlParams = new URLSearchParams(window.location.search);
const categoriaURL = urlParams.get('categoria');
const busquedaURL = urlParams.get('busqueda');

if (busquedaURL) {
  busquedaInput.value = busquedaURL;
}

contenedorTarjetas.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-agregar-id]');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  agregarAlCarrito(btn.dataset.agregarId);
});

iniciarSugerenciasBusqueda(busquedaInput, () => menuCafeteria);
iniciarCarrito(() => menuCafeteria);

cargarMenu();
