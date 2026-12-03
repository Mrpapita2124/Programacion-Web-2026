import '../componentes/cafeAdminHeader.js?v=11';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import { buscarUsuarios, cambiarRolUsuario } from '../core/api.js?v=13';
import { obtenerSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || sesion.rol !== 'admin') {
  window.location.href = '../auth/formularioInicioSesion.html';
}

const listaUsuarios = document.querySelector('#lista-usuarios');
const formBuscar = document.querySelector('#form-buscar-usuario');
const inputEmail = document.querySelector('#input-buscar-email');
const mensajeBox = document.querySelector('#usuarios-mensaje');

function mostrarMensaje(texto, esError = false) {
  mensajeBox.textContent = texto;
  mensajeBox.classList.remove('hidden');
  mensajeBox.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

function renderizarUsuarios(usuarios) {
  if (!usuarios || usuarios.length === 0) {
    listaUsuarios.innerHTML = '<p class="text-center py-8 opacity-75">No se encontraron usuarios con ese correo.</p>';
    return;
  }

  listaUsuarios.innerHTML = usuarios.map((u) => {
    const esAdmin = u.rol === 'admin';
    const siguienteRol = u.rol === 'cliente' ? 'empleado' : 'cliente';
    const botonRol = esAdmin
      ? '<span class="text-xs font-bold uppercase px-3 py-1.5 rounded-lg opacity-70">Administrador</span>'
      : `<button type="button" data-usuario-id="${escaparHtml(u.id)}" data-nuevo-rol="${escaparHtml(siguienteRol)}"
          class="btn-ver-mas px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
          Cambiar a ${escaparHtml(siguienteRol)}
        </button>`;

    return `
      <div class="estanteria text-[var(--texto)] rounded-2xl p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex flex-col gap-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-lg font-bold">${escaparHtml(u.nombre)} ${escaparHtml(u.apellidos)}</h2>
            <span class="precio-badge text-xs font-bold uppercase px-2.5 py-0.5 rounded-full">${escaparHtml(u.rol)}</span>
          </div>
          <p class="text-sm opacity-85">${escaparHtml(u.email)}</p>
          <p class="text-xs opacity-70">Tel: ${escaparHtml(u.telefono || 'N/A')} · Estado: ${escaparHtml(u.estado || 'N/A')}</p>
        </div>
        <div class="shrink-0">${botonRol}</div>
      </div>
    `;
  }).join('');
}

async function cargarUsuarios(email = '') {
  try {
    const usuarios = await buscarUsuarios(email);
    renderizarUsuarios(usuarios);
  } catch (error) {
    mostrarMensaje(error.message || 'Error al cargar usuarios.', true);
  }
}

formBuscar.addEventListener('submit', (e) => {
  e.preventDefault();
  cargarUsuarios(inputEmail.value);
});

let timerBuscar = null;
inputEmail.addEventListener('input', () => {
  clearTimeout(timerBuscar);
  timerBuscar = setTimeout(() => cargarUsuarios(inputEmail.value), 300);
});

listaUsuarios.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-usuario-id]');
  if (!btn) return;
  const id = Number(btn.dataset.usuarioId);
  const nuevoRol = btn.dataset.nuevoRol;
  const textoOrig = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Actualizando...';
  try {
    await cambiarRolUsuario(id, nuevoRol);
    mostrarMensaje(`Rol actualizado a "${nuevoRol}".`);
    await cargarUsuarios(inputEmail.value);
  } catch (error) {
    mostrarMensaje(error.message || 'No se pudo cambiar el rol.', true);
    btn.disabled = false;
    btn.textContent = textoOrig;
  }
});

cargarUsuarios();
