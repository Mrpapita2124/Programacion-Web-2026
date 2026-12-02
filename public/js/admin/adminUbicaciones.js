import '../componentes/cafeAdminHeader.js?v=7';
import '../componentes/cafeFooter.js?v=2';
import '../componentes/cafeTemaBoton.js';
import {
  obtenerUbicaciones,
  crearUbicacion,
  actualizarUbicacion,
  eliminarUbicacion
} from '../core/api.js?v=13';
import { obtenerSesion } from '../core/sesion.js';
import { mostrarError } from '../core/validaciones.js?v=2';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || sesion.rol !== 'admin') {
  window.location.href = '../auth/formularioInicioSesion.html';
}

const formUbicacion = document.querySelector('#form-ubicacion');
const tituloForm = document.querySelector('#titulo-form-ubicacion');
const btnGuardar = document.querySelector('#btn-guardar-ubicacion');
const btnCancelar = document.querySelector('#btn-cancelar-edicion-ubicacion');
const listaUbicacionesEl = document.querySelector('#lista-ubicaciones-admin');
const mensajeBox = document.querySelector('#ubicacion-admin-mensaje');

const REGEX_GOOGLE_MAPS = /^https?:\/\/([a-z0-9-]+\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;

let ubicaciones = [];
let ubicacionEditando = null;

function mostrarMensaje(texto, esError = false) {
  if (!mensajeBox) return;
  mensajeBox.textContent = texto;
  mensajeBox.classList.remove('hidden');
  mensajeBox.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

function limpiarErrores() {
  ['nombre', 'horario', 'telefono', 'direccion', 'mapa_url'].forEach((c) => mostrarError(c, ''));
}

function resetearFormulario() {
  ubicacionEditando = null;
  formUbicacion.reset();
  limpiarErrores();
  tituloForm.textContent = 'Registrar nueva sucursal';
  btnGuardar.textContent = 'Crear ubicación';
  btnCancelar.classList.add('hidden');
}

function cargarUbicacionEnFormulario(ub) {
  ubicacionEditando = ub;
  limpiarErrores();
  formUbicacion.nombre.value = ub.nombre || '';
  formUbicacion.horario.value = ub.horario || '';
  formUbicacion.telefono.value = ub.telefono || '';
  formUbicacion.direccion.value = ub.direccion || '';
  formUbicacion.mapa_url.value = ub.mapa_url || '';
  tituloForm.textContent = `Editando sucursal #${ub.id}: ${ub.nombre}`;
  btnGuardar.textContent = 'Guardar cambios';
  btnCancelar.classList.remove('hidden');
  formUbicacion.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderizarUbicaciones() {
  if (ubicaciones.length === 0) {
    listaUbicacionesEl.innerHTML = '<p class="col-span-full text-center py-8 opacity-75">Aún no hay sucursales registradas.</p>';
    return;
  }

  listaUbicacionesEl.innerHTML = ubicaciones.map((ub) => `
    <article class="tarjeta rounded-2xl p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4 border borde-suave">
      <div class="flex flex-col gap-2">
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-lg sm:text-xl font-extrabold">${escaparHtml(ub.nombre)}</h3>
          <a href="${escaparHtml(ub.mapa_url)}" target="_blank" rel="noopener noreferrer"
            class="enlace-tema text-xs sm:text-sm font-bold underline shrink-0">
            Abrir Maps ↗
          </a>
        </div>
        <p class="text-sm opacity-90"><strong>Dirección:</strong> ${escaparHtml(ub.direccion)}</p>
        ${ub.horario ? `<p class="text-xs sm:text-sm opacity-80"><strong>Horario:</strong> ${escaparHtml(ub.horario)}</p>` : ''}
        ${ub.telefono ? `<p class="text-xs sm:text-sm opacity-80"><strong>Teléfono:</strong> ${escaparHtml(ub.telefono)}</p>` : ''}
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
        <button type="button" data-editar-ubicacion="${escaparHtml(ub.id)}"
          class="btn-ver-mas min-h-[38px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer">
          Editar
        </button>
        <button type="button" data-eliminar-ubicacion="${escaparHtml(ub.id)}"
          class="min-h-[38px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-red-600 text-white hover:bg-red-700 transition cursor-pointer">
          Eliminar
        </button>
      </div>
    </article>
  `).join('');
}

async function cargarUbicaciones() {
  try {
    const datos = await obtenerUbicaciones();
    ubicaciones = Array.isArray(datos) ? datos : [];
    renderizarUbicaciones();
  } catch (error) {
    console.error(error);
    mostrarMensaje(error.message || 'No se pudieron cargar las sucursales.', true);
  }
}

btnCancelar.addEventListener('click', resetearFormulario);

formUbicacion.addEventListener('submit', async (e) => {
  e.preventDefault();
  limpiarErrores();
  mensajeBox.classList.add('hidden');

  const nombre = (formUbicacion.nombre.value || '').trim();
  const horario = (formUbicacion.horario.value || '').trim();
  const telefono = (formUbicacion.telefono.value || '').trim().replace(/\s+/g, '');
  const direccion = (formUbicacion.direccion.value || '').trim();
  const mapaUrl = (formUbicacion.mapa_url.value || '').trim();

  let valido = true;

  if (nombre.length < 3) {
    mostrarError('nombre', 'El nombre de la sucursal debe tener al menos 3 caracteres.');
    valido = false;
  }
  if (horario.length < 3) {
    mostrarError('horario', 'Ingresa el horario de atención (mínimo 3 caracteres).');
    valido = false;
  }
  if (telefono !== '' && !/^\d{10}$/.test(telefono)) {
    mostrarError('telefono', 'El teléfono debe tener exactamente 10 dígitos numéricos.');
    valido = false;
  }
  if (direccion.length < 5) {
    mostrarError('direccion', 'Ingresa una dirección válida (mínimo 5 caracteres).');
    valido = false;
  }
  if (!mapaUrl || !REGEX_GOOGLE_MAPS.test(mapaUrl)) {
    mostrarError('mapa_url', 'Ingresa un enlace válido de Google Maps (ej. https://maps.app.goo.gl/... o https://www.google.com/maps/...).');
    valido = false;
  }

  if (!valido) return;

  const payload = {
    nombre,
    horario,
    telefono,
    direccion,
    mapa_url: mapaUrl
  };

  const textoOriginal = btnGuardar.textContent;
  btnGuardar.disabled = true;
  btnGuardar.textContent = 'Guardando...';

  try {
    if (ubicacionEditando) {
      await actualizarUbicacion(ubicacionEditando.id, payload);
      mostrarMensaje('Sucursal actualizada correctamente.');
    } else {
      await crearUbicacion(payload);
      mostrarMensaje('Sucursal creada correctamente.');
    }
    resetearFormulario();
    await cargarUbicaciones();
  } catch (error) {
    mostrarMensaje(error.message || 'No se pudo guardar la sucursal.', true);
  } finally {
    btnGuardar.disabled = false;
    if (ubicacionEditando) {
      btnGuardar.textContent = textoOriginal;
    }
  }
});

listaUbicacionesEl.addEventListener('click', async (e) => {
  const btnEditar = e.target.closest('[data-editar-ubicacion]');
  if (btnEditar) {
    const id = Number(btnEditar.dataset.editarUbicacion);
    const ub = ubicaciones.find((u) => u.id === id);
    if (ub) cargarUbicacionEnFormulario(ub);
    return;
  }

  const btnEliminar = e.target.closest('[data-eliminar-ubicacion]');
  if (btnEliminar) {
    const id = Number(btnEliminar.dataset.eliminarUbicacion);
    const ub = ubicaciones.find((u) => u.id === id);
    if (!confirm(`¿Seguro que deseas eliminar la sucursal "${ub?.nombre || id}"?`)) return;
    btnEliminar.disabled = true;
    try {
      await eliminarUbicacion(id);
      if (ubicacionEditando && ubicacionEditando.id === id) {
        resetearFormulario();
      }
      mostrarMensaje('Sucursal eliminada correctamente.');
      await cargarUbicaciones();
    } catch (error) {
      mostrarMensaje(error.message || 'No se pudo eliminar la sucursal.', true);
      btnEliminar.disabled = false;
    }
  }
});

cargarUbicaciones();
