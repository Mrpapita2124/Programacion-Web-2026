import { bloquearTiendaParaStaff } from '../core/sesion.js?v=2';
bloquearTiendaParaStaff('../..');

import '../componentes/cafeHeader.js?v=13';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=8';
import { obtenerPromociones, obtenerProductos } from '../core/api.js?v=15';
import { iniciarSugerenciasBusqueda } from './buscadorSugerencias.js?v=2';
import { iniciarCarrito, agregarPromocionAlCarrito, renderizarCarrito } from './carrito.js?v=7';
import { escaparHtml } from '../core/seguridad.js';

const contenedorVigentes = document.querySelector('#contenedor-promociones');
const seccionProximas = document.querySelector('#seccion-proximas');
const contenedorProximas = document.querySelector('#contenedor-proximas');
const busquedaInput = document.querySelector('#busqueda');
const PLACEHOLDER_URL = new URL('../../../api/img/promociones/placeholder.png', import.meta.url).href;

let listaProductos = [];
let listaPromociones = [];

function formatearFecha(fechaSql) {
  if (!fechaSql) return '';
  const fecha = new Date(String(fechaSql).replace(' ', 'T'));
  if (Number.isNaN(fecha.getTime())) return fechaSql;
  return fecha.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function crearTarjetaComboHtml(promo, esProxima = false) {
  const productosCombo = Array.isArray(promo.productos) ? promo.productos : [];
  const agotado = promo.disponibles !== undefined && promo.disponibles <= 0;
  const ahorro = Number(promo.ahorro || 0);
  const precioIndividual = Number(promo.precio_individual || 0);
  const imgUrl = promo.imagen || PLACEHOLDER_URL;

  const listaIncluyeHtml = productosCombo.map((pr) => `
    <li class="flex items-center justify-between gap-2 text-sm py-1 border-b borde-suave last:border-b-0">
      <a href="producto.html?id=${encodeURIComponent(pr.id)}" class="flex items-center gap-2.5 min-w-0 hover:underline">
        <img src="${escaparHtml(pr.imagen)}" alt="${escaparHtml(pr.nombre)}" class="w-8 h-8 rounded-lg object-cover shrink-0">
        <span class="font-bold shrink-0">${escaparHtml(pr.cantidad)}×</span>
        <span class="truncate font-semibold">${escaparHtml(pr.nombre)}</span>
      </a>
      <span class="font-semibold shrink-0">$${Number(pr.precio ?? pr.precio_unitario ?? 0).toFixed(2)} c/u</span>
    </li>
  `).join('');

  const textoVigencia = esProxima
    ? `Inicia el ${formatearFecha(promo.fecha_inicio)}`
    : `Válido hasta el ${formatearFecha(promo.fecha_fin)}`;

  const botonHtml = esProxima
    ? `<span class="estado-preparando px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold">Disponible pronto</span>`
    : `<button type="button" data-agregar-promo-id="${escaparHtml(promo.id)}" ${agotado ? 'disabled' : ''}
        class="btn-ver-mas min-h-[42px] px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer">
        ${agotado ? 'Agotado' : '+ Agregar combo'}
      </button>`;

  return `
    <article id="combo-${escaparHtml(promo.id)}" class="estanteria text-[var(--texto)] scroll-mt-36 rounded-2xl overflow-hidden shadow-xl p-5 sm:p-6 flex flex-col gap-4 transition-all duration-300">
      <div class="flex justify-end">
        <span class="text-xs font-semibold opacity-75">${escaparHtml(textoVigencia)}</span>
      </div>

      <div class="w-full h-48 sm:h-56 rounded-xl overflow-hidden bg-black/10 shadow-sm">
        <img src="${escaparHtml(imgUrl)}" alt="${escaparHtml(promo.nombre)}" class="w-full h-full object-cover">
      </div>

      <div class="flex flex-col gap-1.5">
        <h3 class="text-xl sm:text-2xl font-extrabold">${escaparHtml(promo.nombre)}</h3>
        ${promo.descripcion_larga ? `<p class="text-xs sm:text-sm opacity-85 leading-relaxed">${escaparHtml(promo.descripcion_larga)}</p>` : ''}
      </div>

      <div class="bg-black/15 rounded-xl p-3.5">
        <span class="block text-xs font-extrabold uppercase tracking-wider opacity-75 mb-2">Tu combo incluye:</span>
        <ul class="flex flex-col">
          ${listaIncluyeHtml}
        </ul>
      </div>

      <div class="mt-auto pt-2 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-col gap-1">
          ${ahorro > 0 ? `<span class="text-xs line-through opacity-65">Individual: $${precioIndividual.toFixed(2)}</span>` : ''}
          <div class="flex flex-wrap items-center gap-3">
            <span class="text-2xl sm:text-3xl font-extrabold">$${Number(promo.precio).toFixed(2)}</span>
            ${!esProxima ? `<span class="precio-badge text-sm sm:text-base font-extrabold px-3.5 py-1 rounded-full">${agotado ? 'Sin stock' : `Disponibles: ${escaparHtml(promo.disponibles)}`}</span>` : ''}
          </div>
        </div>
        ${botonHtml}
      </div>
    </article>
  `;
}

async function cargarPromociones() {
  try {
    const [promos, productos] = await Promise.all([
      obtenerPromociones(false),
      obtenerProductos()
    ]);
    listaPromociones = Array.isArray(promos) ? promos : [];
    listaProductos = Array.isArray(productos) ? productos : [];
    renderizarCarrito();

    const vigentes = listaPromociones.filter((p) => p.estado_vigencia === 'vigente');
    const proximas = listaPromociones.filter((p) => p.estado_vigencia === 'proxima');

    if (vigentes.length === 0) {
      contenedorVigentes.innerHTML = `
        <div class="col-span-full tarjeta rounded-2xl p-8 text-center flex flex-col items-center gap-4">
          <p class="text-lg font-semibold opacity-85">Por el momento no hay combos vigentes.</p>
          <a href="productos.html" class="btn-ver-mas px-5 py-2.5 rounded-xl font-bold text-sm">Explorar catálogo individual</a>
        </div>
      `;
    } else {
      contenedorVigentes.innerHTML = vigentes.map((p) => crearTarjetaComboHtml(p, false)).join('');
    }

    if (proximas.length > 0) {
      seccionProximas.classList.remove('hidden');
      contenedorProximas.innerHTML = proximas.map((p) => crearTarjetaComboHtml(p, true)).join('');
    } else {
      seccionProximas.classList.add('hidden');
    }

    enfocarComboSeleccionado();
  } catch (error) {
    console.error(error);
    contenedorVigentes.innerHTML = '<p class="col-span-full text-center text-red-500 py-8">No se pudieron cargar las promociones.</p>';
  }
}

function enfocarComboSeleccionado() {
  const params = new URLSearchParams(window.location.search);
  let comboId = params.get('combo');
  if (!comboId && window.location.hash.startsWith('#combo-')) {
    comboId = window.location.hash.replace('#combo-', '');
  }
  if (!comboId) return;

  const tarjeta = document.getElementById(`combo-${comboId}`);
  if (!tarjeta) return;

  requestAnimationFrame(() => {
    tarjeta.scrollIntoView({ behavior: 'smooth', block: 'center' });
    tarjeta.classList.add('ring-4', 'ring-[var(--selecionado)]');
    setTimeout(() => {
      tarjeta.classList.remove('ring-4', 'ring-[var(--selecionado)]');
    }, 2500);
  });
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

contenedorVigentes.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-agregar-promo-id]');
  if (!btn) return;
  agregarPromocionAlCarrito(Number(btn.dataset.agregarPromoId), 1);
});

iniciarSugerenciasBusqueda(busquedaInput, () => listaProductos);
iniciarCarrito(() => listaProductos, () => listaPromociones);

cargarPromociones();
