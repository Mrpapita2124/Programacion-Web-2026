import '../componentes/cafeHeader.js?v=8';
import '../componentes/cafeFooter.js?v=2';
import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=6';
import { obtenerUbicaciones, obtenerProductos } from '../core/api.js?v=13';
import { iniciarSugerenciasBusqueda } from './buscadorSugerencias.js?v=2';
import { iniciarCarrito, renderizarCarrito } from './carrito.js?v=3';
import { escaparHtml } from '../core/seguridad.js';

const contenedorUbicaciones = document.querySelector('#contenedor-ubicaciones');
const busquedaInput = document.querySelector('#busqueda');

let listaProductos = [];

function crearTarjetaUbicacionHtml(ub) {
  const telLimpio = String(ub.telefono || '').replace(/\D+/g, '');
  return `
    <article class="tarjeta rounded-2xl p-6 shadow-xl flex flex-col justify-between gap-4 border borde-suave">
      <div class="flex flex-col gap-3">
        <div class="flex items-start justify-between gap-3">
          <h2 class="text-xl sm:text-2xl font-extrabold">${escaparHtml(ub.nombre)}</h2>
          <span class="categoria-badge text-xs font-bold uppercase px-2.5 py-1 rounded-full shrink-0">Sucursal</span>
        </div>

        <div class="flex flex-col gap-2 text-sm sm:text-base opacity-90">
          <p class="leading-relaxed">
            <strong class="font-bold">Dirección:</strong> ${escaparHtml(ub.direccion)}
          </p>
          ${ub.horario ? `
            <p>
              <strong class="font-bold">Horario:</strong> ${escaparHtml(ub.horario)}
            </p>
          ` : ''}
          ${ub.telefono ? `
            <p>
              <strong class="font-bold">Teléfono:</strong>
              <a href="tel:${escaparHtml(telLimpio)}" class="enlace-tema underline font-semibold">${escaparHtml(ub.telefono)}</a>
            </p>
          ` : ''}
        </div>
      </div>

      <div class="pt-2">
        <a href="${escaparHtml(ub.mapa_url)}" target="_blank" rel="noopener noreferrer"
          class="btn-ver-mas w-full min-h-[42px] px-4 py-2.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 shadow transition">
          <span>Ver en Google Maps</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  `;
}

async function cargarPaginaUbicaciones() {
  try {
    const [ubicaciones, productos] = await Promise.all([
      obtenerUbicaciones(),
      obtenerProductos()
    ]);
    listaProductos = Array.isArray(productos) ? productos : [];
    renderizarCarrito();

    if (!Array.isArray(ubicaciones) || ubicaciones.length === 0) {
      contenedorUbicaciones.innerHTML = `
        <div class="col-span-full tarjeta rounded-2xl p-8 text-center">
          <p class="text-lg opacity-80">Próximamente publicaremos nuevas sucursales de 40-20 Café.</p>
        </div>
      `;
      return;
    }

    contenedorUbicaciones.innerHTML = ubicaciones.map(crearTarjetaUbicacionHtml).join('');
  } catch (error) {
    console.error(error);
    contenedorUbicaciones.innerHTML = '<p class="col-span-full text-center text-red-500 py-8">No se pudieron cargar las sucursales.</p>';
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

iniciarSugerenciasBusqueda(busquedaInput, () => listaProductos);
iniciarCarrito(() => listaProductos);

cargarPaginaUbicaciones();
