import '../componentes/cafeHeader.js?v=13';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=8';
import {
  actualizarPerfilUsuario,
  eliminarCuentaUsuario,
  obtenerHistorialPedidos,
  obtenerProductos
} from '../core/api.js?v=13';
import { obtenerSesion, guardarSesion, cerrarSesion, bloquearTiendaParaStaff } from '../core/sesion.js?v=2';
import { validarNombre, validarTelefono, validarEstado } from '../core/validaciones.js?v=2';
import { iniciarSugerenciasBusqueda } from '../tienda/buscadorSugerencias.js?v=2';
import { iniciarCarrito, renderizarCarrito } from '../tienda/carrito.js?v=7';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || !sesion.id) {
  window.location.href = 'formularioInicioSesion.html';
} else {
  bloquearTiendaParaStaff('../..');
}

const formPerfil = document.querySelector('#form-perfil');
const mensajeBox = document.querySelector('#perfil-mensaje');
const historialBox = document.querySelector('#historial-pedidos');
const navBotones = document.querySelector('#perfil-nav-botones');
const busquedaInput = document.querySelector('#busqueda');

const navFiltros = document.querySelector('#nav');
const btnAbrirFiltros = document.querySelector('#btn-abrir-filtros');
const btnCerrarFiltros = document.querySelector('#btn-cerrar-filtros');
const filtrosBackdrop = document.querySelector('#filtros-backdrop');
const mqDesktop = window.matchMedia('(min-width: 768px)');

let listaProductos = [];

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

const seccionesMap = {
  editar: document.querySelector('#sec-editar'),
  historial: document.querySelector('#sec-historial'),
  eliminar: document.querySelector('#sec-eliminar')
};

function mostrarSeccion(clave) {
  Object.entries(seccionesMap).forEach(([k, el]) => {
    if (!el) return;
    el.classList.toggle('hidden', k !== clave);
  });

  navBotones.querySelectorAll('button[data-seccion]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.seccion === clave);
  });
}

navBotones.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-seccion]');
  if (!btn) return;
  mostrarSeccion(btn.dataset.seccion);
  if (!mqDesktop.matches) cerrarFiltros(false);
});

function mostrarMensaje(texto, esError = false) {
  mensajeBox.textContent = texto;
  mensajeBox.classList.remove('hidden');
  mensajeBox.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

function rellenarFormulario() {
  if (!sesion) return;
  formPerfil.nombre.value = sesion.nombre || '';
  formPerfil.apellidos.value = sesion.apellidos || '';
  formPerfil.telefono.value = sesion.telefono || '';
  formPerfil.estado.value = sesion.estado || 'Default text';
  formPerfil.notificaciones.checked = Boolean(sesion.acepta_notificaciones);
}

const BADGE_ESTADO = {
  pendiente: { clase: 'estado-pendiente', texto: '⏳ Pendiente' },
  preparando: { clase: 'estado-preparando', texto: '👨‍🍳 Preparando' },
  listo: { clase: 'estado-listo', texto: '🔔 Listo' },
  entregado: { clase: 'estado-entregado', texto: '✓ Completado' },
  cancelado: { clase: 'estado-cancelado', texto: '✕ Cancelado' }
};

function crearLineaPromoHistorialHtml(promo, pedidoId, idx) {
  const uid = `hist-${pedidoId}-${promo.pedido_promocion_id || idx}`;
  const productosHtml = (promo.productos || [])
    .map((pr) => {
      const detalleCant = promo.cantidad > 1
        ? `${escaparHtml(pr.cantidad_total)}× ${escaparHtml(pr.nombre)} (${escaparHtml(pr.cantidad_por_combo)} por combo)`
        : `${escaparHtml(pr.cantidad_por_combo)}× ${escaparHtml(pr.nombre)}`;
      return `<li class="py-0.5">• ${detalleCant}</li>`;
    })
    .join('');

  return `
    <li class="flex flex-col">
      <button type="button" data-toggle-promo="${escaparHtml(uid)}" aria-expanded="false" aria-controls="promo-items-${escaparHtml(uid)}"
        class="w-full flex items-center justify-between gap-2 text-left text-sm py-1 px-2 -mx-2 rounded-lg hover:bg-black/5 transition cursor-pointer">
        <span class="flex flex-wrap items-center gap-1.5 font-semibold">
          <span data-chevron class="inline-block text-xs transition-transform duration-200" aria-hidden="true">▶</span>
          <span>${escaparHtml(promo.cantidad)}× ${escaparHtml(promo.nombre)}</span>
          <span class="categoria-badge text-xs font-extrabold uppercase px-2 py-0.5 rounded-full">Combo</span>
        </span>
        <span class="font-semibold shrink-0">$${Number(promo.subtotal).toFixed(2)}</span>
      </button>
      <ul id="promo-items-${escaparHtml(uid)}"
        class="hidden mt-1 mb-1 ml-5 pl-3 border-l-2 borde-suave flex flex-col gap-0.5 text-sm opacity-80">
        ${productosHtml}
      </ul>
    </li>
  `;
}

async function cargarHistorial() {
  if (!sesion) return;
  try {
    const pedidos = await obtenerHistorialPedidos(sesion.id);
    if (!pedidos || pedidos.length === 0) {
      historialBox.innerHTML = '<p class="text-sm opacity-75">Aún no has realizado pedidos.</p>';
      return;
    }

    historialBox.innerHTML = pedidos.map((ped) => {
      const promosHtml = (ped.promociones || [])
        .map((pr, idx) => crearLineaPromoHistorialHtml(pr, ped.id, idx))
        .join('');
      const itemsHtml = (ped.items || [])
        .map((it) => `<li class="flex justify-between text-sm opacity-85 py-0.5"><span>${escaparHtml(it.cantidad)}× ${escaparHtml(it.nombre)}</span><span>$${Number(it.subtotal).toFixed(2)}</span></li>`)
        .join('');
      const fecha = ped.creado_en ? new Date(ped.creado_en).toLocaleString('es-MX') : '';
      const badge = BADGE_ESTADO[ped.estado] || { clase: 'precio-badge', texto: ped.estado };

      return `
        <div class="bg-black/15 text-[var(--texto)] rounded-xl p-4 flex flex-col gap-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-base">Pedido #${escaparHtml(ped.id)}</span>
            <span class="${badge.clase} text-sm font-extrabold uppercase px-2.5 py-0.5 rounded-full">${escaparHtml(badge.texto)}</span>
          </div>
          <div class="text-sm opacity-70">${escaparHtml(fecha)}</div>
          <ul class="flex flex-col gap-1 pt-1">
            ${promosHtml}
            ${itemsHtml}
          </ul>
          ${ped.notas ? `<p class="text-sm italic opacity-75">Notas: ${escaparHtml(ped.notas)}</p>` : ''}
          <div class="flex justify-between font-extrabold text-base pt-1 border-t borde-suave">
            <span>Total</span>
            <span>$${Number(ped.total).toFixed(2)}</span>
          </div>
        </div>
      `;
    }).join('');
  } catch (error) {
    historialBox.innerHTML = `<p class="text-sm text-red-500">${escaparHtml(error.message || 'No se pudo cargar el historial.')}</p>`;
  }
}

historialBox.addEventListener('click', (e) => {
  const btnPromo = e.target.closest('button[data-toggle-promo]');
  if (!btnPromo) return;
  const uid = btnPromo.dataset.togglePromo;
  const sublista = document.getElementById(`promo-items-${uid}`);
  const chevron = btnPromo.querySelector('[data-chevron]');
  if (!sublista) return;
  const abierto = !sublista.classList.contains('hidden');
  sublista.classList.toggle('hidden', abierto);
  btnPromo.setAttribute('aria-expanded', String(!abierto));
  if (chevron) chevron.classList.toggle('rotate-90', !abierto);
});

formPerfil.addEventListener('submit', async (e) => {
  e.preventDefault();
  mensajeBox.classList.add('hidden');

  const nombre = (formPerfil.nombre.value || '').trim();
  const apellidos = (formPerfil.apellidos.value || '').trim();
  const estado = formPerfil.estado.value || '';
  const telefono = (formPerfil.telefono.value || '').trim();
  const notificaciones = formPerfil.notificaciones.checked;

  const nombreValido = validarNombre(nombre, 'nombre');
  const apellidosValidos = validarNombre(apellidos, 'apellidos');
  const estadoValido = validarEstado(estado, 'estado');
  const telefonoValido = validarTelefono(telefono, 'telefono');

  if (nombreValido && apellidosValidos && estadoValido && telefonoValido) {
    const btnGuardar = formPerfil.querySelector('button[type="submit"]');
    const textoOriginal = btnGuardar ? btnGuardar.textContent : '';
    if (btnGuardar) {
      btnGuardar.disabled = true;
      btnGuardar.textContent = 'Guardando...';
    }
    try {
      const actualizado = await actualizarPerfilUsuario(sesion.id, {
        nombre,
        apellidos,
        estado,
        telefono,
        notificaciones
      });
      guardarSesion(actualizado);
      Object.assign(sesion, actualizado);
      mostrarMensaje('Perfil actualizado correctamente.');
    } catch (error) {
      mostrarMensaje(error.message || 'No se pudo actualizar el perfil.', true);
    } finally {
      if (btnGuardar) {
        btnGuardar.disabled = false;
        btnGuardar.textContent = textoOriginal;
      }
    }
  }
});

document.querySelector('#btn-cerrar-sesion').addEventListener('click', () => {
  cerrarSesion();
  window.location.href = 'formularioInicioSesion.html';
});

document.querySelector('#btn-eliminar-cuenta').addEventListener('click', async () => {
  if (!confirm('¿Estás seguro de que deseas eliminar tu cuenta y todos tus datos? Esta acción no se puede deshacer.')) {
    return;
  }
  try {
    await eliminarCuentaUsuario(sesion.id);
    cerrarSesion();
    localStorage.removeItem('cafeteria_carrito');
    window.location.href = 'formularioInicioSesion.html';
  } catch (error) {
    mostrarMensaje(error.message || 'No se pudo eliminar la cuenta.', true);
  }
});

if (busquedaInput) {
  busquedaInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const termino = busquedaInput.value.trim();
      window.location.href = termino
        ? `../tienda/busqueda.html?busqueda=${encodeURIComponent(termino)}`
        : '../tienda/busqueda.html';
    }
  });
}

// Precargar productos para sugerencias de búsqueda y carrito desde Mi Perfil
obtenerProductos()
  .then((datos) => {
    listaProductos = Array.isArray(datos) ? datos : [];
    renderizarCarrito();
  })
  .catch(() => { });

// Nota: en perfil.html estamos en pages/auth/, así que las rutas relativas de carrito/sugerencias apuntan bien a ../auth/
iniciarSugerenciasBusqueda(busquedaInput, () => listaProductos);
iniciarCarrito(() => listaProductos);

rellenarFormulario();
cargarHistorial();
