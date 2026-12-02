import '../componentes/cafeHeader.js?v=7';
import '../componentes/cafeFooter.js';
import '../componentes/cafeTemaBoton.js';
import '../componentes/cafeMenuLateral.js?v=5';
import {
  actualizarPerfilUsuario,
  eliminarCuentaUsuario,
  obtenerHistorialPedidos
} from '../core/api.js?v=12';
import { obtenerSesion, guardarSesion, cerrarSesion } from '../core/sesion.js';
import { validarNombre, validarTelefono, validarEstado } from '../core/validaciones.js';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || !sesion.id) {
  window.location.href = 'formularioInicioSesion.html';
}

const formPerfil = document.querySelector('#form-perfil');
const mensajeBox = document.querySelector('#perfil-mensaje');
const historialBox = document.querySelector('#historial-pedidos');
const navBotones = document.querySelector('#perfil-nav-botones');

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
  cerrarFiltros();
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

async function cargarHistorial() {
  if (!sesion) return;
  try {
    const pedidos = await obtenerHistorialPedidos(sesion.id);
    if (!pedidos || pedidos.length === 0) {
      historialBox.innerHTML = '<p class="text-sm opacity-75">Aún no has realizado pedidos.</p>';
      return;
    }

    historialBox.innerHTML = pedidos.map((ped) => {
      const itemsHtml = (ped.items || [])
        .map((it) => `<li class="flex justify-between text-xs opacity-85"><span>${escaparHtml(it.cantidad)}× ${escaparHtml(it.nombre)}</span><span>$${Number(it.subtotal).toFixed(2)}</span></li>`)
        .join('');
      const fecha = ped.creado_en ? new Date(ped.creado_en).toLocaleString('es-MX') : '';

      return `
        <div class="mini-tarjeta rounded-xl p-4 flex flex-col gap-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-sm">Pedido #${escaparHtml(ped.id)}</span>
            <span class="precio-badge text-xs font-bold uppercase px-2.5 py-0.5 rounded-full">${escaparHtml(ped.estado)}</span>
          </div>
          <div class="text-xs opacity-70">${escaparHtml(fecha)}</div>
          <ul class="flex flex-col gap-1 pt-1">${itemsHtml}</ul>
          ${ped.notas ? `<p class="text-xs italic opacity-75">Notas: ${escaparHtml(ped.notas)}</p>` : ''}
          <div class="flex justify-between font-extrabold text-sm pt-1">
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

rellenarFormulario();
cargarHistorial();
