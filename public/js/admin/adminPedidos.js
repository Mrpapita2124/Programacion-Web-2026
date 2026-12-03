import '../componentes/cafeAdminHeader.js?v=11';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import { obtenerTodosPedidos, actualizarEstadoPedido } from '../core/api.js?v=13';
import { obtenerSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || (sesion.rol !== 'admin' && sesion.rol !== 'empleado')) {
  window.location.href = '../auth/formularioInicioSesion.html';
}

const listaPedidos = document.querySelector('#lista-pedidos-admin');
const mensajePedidos = document.querySelector('#pedidos-mensaje');

function mostrarMensajePedidos(texto, esError = false) {
  if (!mensajePedidos) return;
  mensajePedidos.textContent = texto;
  mensajePedidos.classList.remove('hidden');
  mensajePedidos.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

const SIGUIENTE_ESTADO = {
  pendiente: { estado: 'preparando', etiqueta: 'Pasar a preparando' },
  preparando: { estado: 'listo', etiqueta: 'Pasar a listo' },
  listo: { estado: 'entregado', etiqueta: 'Marcar completado' }
};

const BADGE_ESTADO = {
  pendiente: { clase: 'estado-pendiente', texto: '⏳ Pendiente' },
  preparando: { clase: 'estado-preparando', texto: '👨‍🍳 Preparando' },
  listo: { clase: 'estado-listo', texto: '🔔 Listo' },
  entregado: { clase: 'estado-entregado', texto: '✓ Completado' },
  cancelado: { clase: 'estado-cancelado', texto: '✕ Cancelado' }
};

function crearLineaPromocionHtml(promo, pedidoId, idx) {
  const uid = `${pedidoId}-${promo.pedido_promocion_id || idx}`;
  const productosHtml = (promo.productos || [])
    .map((pr) => {
      const detalleCant = promo.cantidad > 1
        ? `${escaparHtml(pr.cantidad_total)}× ${escaparHtml(pr.nombre)} <span class="opacity-70">(${escaparHtml(pr.cantidad_por_combo)} por combo)</span>`
        : `${escaparHtml(pr.cantidad_por_combo)}× ${escaparHtml(pr.nombre)}`;
      return `<li class="py-0.5">• ${detalleCant}</li>`;
    })
    .join('');

  return `
    <li class="flex flex-col">
      <button type="button" data-toggle-promo="${escaparHtml(uid)}" aria-expanded="false" aria-controls="promo-items-${escaparHtml(uid)}"
        class="w-full flex items-center justify-between gap-2 text-left text-xs sm:text-sm py-1.5 px-2.5 -mx-2.5 rounded-lg hover:bg-black/5 transition cursor-pointer">
        <span class="flex flex-wrap items-center gap-2 font-semibold">
          <span data-chevron class="inline-block text-[10px] transition-transform duration-200" aria-hidden="true">▶</span>
          <span>${escaparHtml(promo.cantidad)}× ${escaparHtml(promo.nombre)}</span>
          <span class="categoria-badge text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">Combo · ver productos</span>
        </span>
        <span class="font-semibold shrink-0">$${Number(promo.subtotal).toFixed(2)}</span>
      </button>
      <ul id="promo-items-${escaparHtml(uid)}"
        class="hidden mt-1 mb-1.5 ml-6 pl-3.5 border-l-2 borde-suave flex flex-col gap-0.5 text-xs sm:text-sm opacity-85">
        ${productosHtml || '<li class="opacity-70">Sin desglose registrado</li>'}
      </ul>
    </li>
  `;
}

function renderizarPedidos(pedidos) {
  if (!pedidos || pedidos.length === 0) {
    listaPedidos.innerHTML = '<p class="text-center py-8 opacity-75">Aún no hay pedidos registrados.</p>';
    return;
  }

  listaPedidos.innerHTML = pedidos.map((ped) => {
    const promosHtml = (ped.promociones || [])
      .map((pr, idx) => crearLineaPromocionHtml(pr, ped.id, idx))
      .join('');

    const itemsHtml = (ped.items || [])
      .map((it) => `<li class="flex justify-between text-xs sm:text-sm opacity-90 py-0.5"><span>${escaparHtml(it.cantidad)}× ${escaparHtml(it.nombre)}</span><span>$${Number(it.subtotal).toFixed(2)}</span></li>`)
      .join('');

    const fecha = ped.creado_en ? new Date(ped.creado_en).toLocaleString('es-MX') : '';
    const infoCliente = ped.usuario_eliminado
      ? '<span class="estado-cancelado px-2.5 py-0.5 rounded-full text-xs font-bold">Usuario eliminado</span>'
      : `<span class="text-xs opacity-80">Cuenta: ${escaparHtml(ped.usuario_nombre || '')} ${escaparHtml(ped.usuario_apellidos || '')} (${escaparHtml(ped.usuario_email || '')})</span>`;

    const badge = BADGE_ESTADO[ped.estado] || { clase: 'precio-badge', texto: ped.estado };
    const siguiente = SIGUIENTE_ESTADO[ped.estado];
    const accionesHtml = siguiente
      ? `
        <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button type="button" data-pedido-id="${escaparHtml(ped.id)}" data-nuevo-estado="cancelado"
            class="min-h-[38px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-red-600 text-white hover:bg-red-700 transition cursor-pointer">
            Cancelar pedido
          </button>
          <button type="button" data-pedido-id="${escaparHtml(ped.id)}" data-nuevo-estado="${escaparHtml(siguiente.estado)}"
            class="btn-ver-mas min-h-[38px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer">
            ${escaparHtml(siguiente.etiqueta)}
          </button>
        </div>
      `
      : '';

    return `
      <article class="estanteria text-[var(--texto)] rounded-2xl p-5 sm:p-6 shadow-md flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-lg font-extrabold">Pedido #${escaparHtml(ped.id)}</h2>
            <span class="${badge.clase} text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full">${escaparHtml(badge.texto)}</span>
            ${infoCliente}
          </div>
          <span class="text-xs opacity-70">${escaparHtml(fecha)}</span>
        </div>

        <p class="text-sm font-semibold">Nombre en pedido: ${escaparHtml(ped.nombre)}</p>
        ${ped.notas ? `<p class="text-xs italic opacity-75">Notas: ${escaparHtml(ped.notas)}</p>` : ''}

        <ul class="flex flex-col gap-1 pt-1">
          ${promosHtml}
          ${itemsHtml}
        </ul>

        <div class="flex justify-between font-extrabold text-base pt-2 border-t borde-suave">
          <span>Total</span>
          <span>$${Number(ped.total).toFixed(2)}</span>
        </div>

        ${accionesHtml}
      </article>
    `;
  }).join('');
}

async function cargarPedidos() {
  try {
    const pedidos = await obtenerTodosPedidos();
    renderizarPedidos(pedidos);
  } catch (error) {
    listaPedidos.innerHTML = `<p class="text-center text-red-500 py-8">${escaparHtml(error.message || 'Error al cargar los pedidos.')}</p>`;
  }
}

listaPedidos.addEventListener('click', async (e) => {
  const btnPromo = e.target.closest('button[data-toggle-promo]');
  if (btnPromo) {
    const uid = btnPromo.dataset.togglePromo;
    const sublista = document.getElementById(`promo-items-${uid}`);
    const chevron = btnPromo.querySelector('[data-chevron]');
    if (!sublista) return;
    const abierto = !sublista.classList.contains('hidden');
    sublista.classList.toggle('hidden', abierto);
    btnPromo.setAttribute('aria-expanded', String(!abierto));
    if (chevron) chevron.classList.toggle('rotate-90', !abierto);
    return;
  }

  const btn = e.target.closest('button[data-pedido-id]');
  if (!btn) return;

  const id = Number(btn.dataset.pedidoId);
  const nuevoEstado = btn.dataset.nuevoEstado;
  if (!id || !nuevoEstado) return;

  if (nuevoEstado === 'cancelado') {
    if (!confirm(`¿Seguro que deseas cancelar el Pedido #${id}? Se devolverán las unidades al inventario.`)) {
      return;
    }
  }

  const botonesTarjeta = btn.closest('article')?.querySelectorAll('button[data-pedido-id]') || [];
  botonesTarjeta.forEach((b) => {
    b.disabled = true;
    b.classList.add('opacity-50');
  });

  try {
    if (mensajePedidos) mensajePedidos.classList.add('hidden');
    await actualizarEstadoPedido(id, nuevoEstado);
    await cargarPedidos();
  } catch (error) {
    mostrarMensajePedidos(error.message || 'No se pudo actualizar el estado del pedido.', true);
    botonesTarjeta.forEach((b) => {
      b.disabled = false;
      b.classList.remove('opacity-50');
    });
  }
});

cargarPedidos();
