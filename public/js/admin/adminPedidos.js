import '../componentes/cafeAdminHeader.js?v=6';
import '../componentes/cafeFooter.js';
import '../componentes/cafeTemaBoton.js';
import { obtenerTodosPedidos, actualizarEstadoPedido } from '../core/api.js?v=12';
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

function renderizarPedidos(pedidos) {
  if (!pedidos || pedidos.length === 0) {
    listaPedidos.innerHTML = '<p class="text-center py-8 opacity-75">Aún no hay pedidos registrados.</p>';
    return;
  }

  listaPedidos.innerHTML = pedidos.map((ped) => {
    const itemsHtml = (ped.items || [])
      .map((it) => `<li class="flex justify-between text-xs sm:text-sm opacity-85"><span>${escaparHtml(it.cantidad)}× ${escaparHtml(it.nombre)}</span><span>$${Number(it.subtotal).toFixed(2)}</span></li>`)
      .join('');
    const fecha = ped.creado_en ? new Date(ped.creado_en).toLocaleString('es-MX') : '';
    const infoCliente = ped.usuario_eliminado
      ? '<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white">Usuario eliminado</span>'
      : `<span class="text-xs opacity-80">Cuenta: ${escaparHtml(ped.usuario_nombre || '')} ${escaparHtml(ped.usuario_apellidos || '')} (${escaparHtml(ped.usuario_email || '')})</span>`;

    const etiquetaEstado = ped.estado === 'entregado' ? 'completado' : ped.estado;
    const siguiente = SIGUIENTE_ESTADO[ped.estado];
    const accionesHtml = siguiente
      ? `
        <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button type="button" data-pedido-id="${escaparHtml(ped.id)}" data-nuevo-estado="cancelado"
            class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-red-600 text-white hover:bg-red-700 transition cursor-pointer">
            Cancelar pedido
          </button>
          <button type="button" data-pedido-id="${escaparHtml(ped.id)}" data-nuevo-estado="${escaparHtml(siguiente.estado)}"
            class="btn-ver-mas px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer">
            ${escaparHtml(siguiente.etiqueta)}
          </button>
        </div>
      `
      : '';

    return `
      <article class="tarjeta rounded-2xl p-5 sm:p-6 shadow-md flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-lg font-extrabold">Pedido #${escaparHtml(ped.id)}</h2>
            <span class="precio-badge text-xs font-bold uppercase px-2.5 py-0.5 rounded-full">${escaparHtml(etiquetaEstado)}</span>
            ${infoCliente}
          </div>
          <span class="text-xs opacity-70">${escaparHtml(fecha)}</span>
        </div>

        <p class="text-sm font-semibold">Nombre en pedido: ${escaparHtml(ped.nombre)}</p>
        ${ped.notas ? `<p class="text-xs italic opacity-75">Notas: ${escaparHtml(ped.notas)}</p>` : ''}

        <ul class="flex flex-col gap-1 pt-1">${itemsHtml}</ul>

        <div class="flex justify-between font-extrabold text-base pt-2">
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
  const btn = e.target.closest('button[data-pedido-id]');
  if (!btn) return;

  const id = Number(btn.dataset.pedidoId);
  const nuevoEstado = btn.dataset.nuevoEstado;
  if (!id || !nuevoEstado) return;

  const botonesTarjeta = btn.closest('article')?.querySelectorAll('button[data-pedido-id]') || [];
  botonesTarjeta.forEach((b) => { b.disabled = true; b.classList.add('opacity-50'); });

  try {
    if (mensajePedidos) mensajePedidos.classList.add('hidden');
    await actualizarEstadoPedido(id, nuevoEstado);
    await cargarPedidos();
  } catch (error) {
    mostrarMensajePedidos(error.message || 'No se pudo actualizar el estado del pedido.', true);
    botonesTarjeta.forEach((b) => { b.disabled = false; b.classList.remove('opacity-50'); });
  }
});

cargarPedidos();
