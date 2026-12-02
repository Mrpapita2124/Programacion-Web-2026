import '../componentes/cafeHeader.js?v=8';
import '../componentes/cafeFooter.js?v=2';
import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=6';
import { obtenerPromociones, obtenerProductos } from '../core/api.js?v=13';
import { iniciarSugerenciasBusqueda } from './buscadorSugerencias.js?v=2';
import { iniciarCarrito, agregarPromocionAlCarrito, renderizarCarrito } from './carrito.js?v=3';
import { escaparHtml } from '../core/seguridad.js';

const contenedorVigentes = document.querySelector('#contenedor-promociones');
const seccionProximas = document.querySelector('#seccion-proximas');
const contenedorProximas = document.querySelector('#contenedor-proximas');
const busquedaInput = document.querySelector('#busqueda');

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

  const imagenesGaleria = productosCombo.slice(0, 3);
  const collageHtml = imagenesGaleria.length > 0
    ? imagenesGaleria.map((pr) => `
        <div class="flex-1 min-w-0 h-full flex items-center justify-center p-2 bg-black/10 rounded-xl overflow-hidden">
          <img src="${escaparHtml(pr.imagen)}" alt="${escaparHtml(pr.nombre)}" class="max-h-36 sm:max-h-40 w-auto object-contain drop-shadow-md">
        </div>
      `).join('<span class="text-xl sm:text-2xl font-extrabold opacity-70 shrink-0">+</span>')
    : `<div class="w-full h-full flex items-center justify-center bg-black/10 rounded-xl"><span class="text-sm opacity-70">Combo</span></div>`;

  const listaIncluyeHtml = productosCombo.map((pr) => `
    <li class="flex items-center justify-between gap-2 text-sm py-1 border-b borde-suave last:border-b-0">
      <a href="producto.html?id=${encodeURIComponent(pr.id)}" class="flex items-center gap-2.5 min-w-0 hover:underline">
        <img src="${escaparHtml(pr.imagen)}" alt="${escaparHtml(pr.nombre)}" class="w-8 h-8 rounded-lg object-cover shrink-0">
        <span class="font-bold shrink-0">${escaparHtml(pr.cantidad)}×</span>
        <span class="truncate font-semibold">${escaparHtml(pr.nombre)}</span>
      </a>
      <span class="text-xs opacity-75 shrink-0">$${Number(pr.precio ?? pr.precio_unitario ?? 0).toFixed(2)} c/u</span>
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
    <article class="tarjeta rounded-2xl overflow-hidden shadow-xl p-5 sm:p-6 flex flex-col gap-4 border borde-suave">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="categoria-badge text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
            Combo
          </span>
          ${ahorro > 0 ? `
            <span class="estado-entregado text-xs font-extrabold px-3 py-1 rounded-full">
              ¡Ahorras $${ahorro.toFixed(2)}!
            </span>
          ` : ''}
        </div>
        <span class="text-xs font-semibold opacity-75">${escaparHtml(textoVigencia)}</span>
      </div>

      <div class="w-full h-44 sm:h-48 flex items-center justify-center gap-2">
        ${collageHtml}
      </div>

      <div class="flex flex-col gap-1.5">
        <h3 class="text-xl sm:text-2xl font-extrabold">${escaparHtml(promo.nombre)}</h3>
        ${promo.descripcion ? `<p class="text-sm sm:text-base font-semibold opacity-90">${escaparHtml(promo.descripcion)}</p>` : ''}
        ${promo.descripcion_larga ? `<p class="text-xs sm:text-sm opacity-80 leading-relaxed">${escaparHtml(promo.descripcion_larga)}</p>` : ''}
      </div>

      <div class="mini-tarjeta rounded-xl p-3.5">
        <span class="block text-xs font-extrabold uppercase tracking-wider opacity-75 mb-2">Tu combo incluye:</span>
        <ul class="flex flex-col">
          ${listaIncluyeHtml}
        </ul>
      </div>

      <div class="mt-auto pt-2 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-col">
          ${ahorro > 0 ? `<span class="text-xs line-through opacity-65">Individual: $${precioIndividual.toFixed(2)}</span>` : ''}
          <div class="flex items-baseline gap-2">
            <span class="text-2xl sm:text-3xl font-extrabold">$${Number(promo.precio).toFixed(2)}</span>
            ${!esProxima ? `<span class="precio-badge text-xs font-semibold px-2.5 py-0.5 rounded-full">${agotado ? 'Sin stock' : `Disponibles: ${escaparHtml(promo.disponibles)}`}</span>` : ''}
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
  } catch (error) {
    console.error(error);
    contenedorVigentes.innerHTML = '<p class="col-span-full text-center text-red-500 py-8">No se pudieron cargar las promociones.</p>';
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

contenedorVigentes.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-agregar-promo-id]');
  if (!btn) return;
  agregarPromocionAlCarrito(Number(btn.dataset.agregarPromoId), 1);
});

iniciarSugerenciasBusqueda(busquedaInput, () => listaProductos);
iniciarCarrito(() => listaProductos, () => listaPromociones);

cargarPromociones();
