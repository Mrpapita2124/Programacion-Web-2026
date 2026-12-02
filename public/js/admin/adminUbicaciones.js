import '../componentes/cafeAdminHeader.js?v=11';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import {
  obtenerUbicaciones,
  crearUbicacion,
  actualizarUbicacion,
  eliminarUbicacion,
  subirImagenUbicacion
} from '../core/api.js?v=14';
import { obtenerSesion } from '../core/sesion.js?v=2';
import { mostrarError } from '../core/validaciones.js?v=2';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || sesion.rol !== 'admin') {
  window.location.href = '../auth/formularioInicioSesion.html';
}

const panelUbicacion = document.querySelector('#panel-ubicacion');
const btnToggleUbicacion = document.querySelector('#btn-toggle-ubicacion');
const formUbicacion = document.querySelector('#form-ubicacion');
const tituloForm = document.querySelector('#titulo-form-ubicacion');
const btnGuardar = document.querySelector('#btn-guardar-ubicacion');
const btnResetUb = document.querySelector('#btn-reset-ubicacion');
const btnCancelarUb = document.querySelector('#btn-cancelar-ubicacion');
const btnCancelar = document.querySelector('#btn-cancelar-edicion-ubicacion');
const listaUbicacionesEl = document.querySelector('#lista-ubicaciones-admin');
const mensajeBox = document.querySelector('#ubicacion-admin-mensaje');

const inputImagen = document.querySelector('#ub-imagen');
const previewImagen = document.querySelector('#ub-preview');
const nombreArchivoEl = document.querySelector('#ub-nombre-archivo');
const btnQuitarFoto = document.querySelector('#btn-quitar-foto-ub');

const PLACEHOLDER_URL = new URL('../../../api/img/ubicaciones/placeholder.png', import.meta.url).href;
const REGEX_GOOGLE_MAPS = /^https?:\/\/([a-z0-9-]+\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;

let ubicaciones = [];
let ubicacionEditando = null;
let archivoSeleccionado = null;
let urlPreviewTemporal = null;

function mostrarMensaje(texto, esError = false) {
  if (!mensajeBox) return;
  mensajeBox.textContent = texto;
  mensajeBox.classList.remove('hidden');
  mensajeBox.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

function limpiarSeleccionFoto() {
  if (urlPreviewTemporal) {
    URL.revokeObjectURL(urlPreviewTemporal);
    urlPreviewTemporal = null;
  }
  archivoSeleccionado = null;
  if (inputImagen) inputImagen.value = '';
  if (nombreArchivoEl) nombreArchivoEl.textContent = '';
  if (btnQuitarFoto) btnQuitarFoto.classList.add('hidden');
  if (previewImagen) {
    previewImagen.src = ubicacionEditando?.imagen || PLACEHOLDER_URL;
  }
}

function limpiarErrores() {
  ['nombre', 'horario', 'telefono', 'direccion', 'mapa_url'].forEach((c) => mostrarError(c, ''));
}

function resetearFormulario() {
  ubicacionEditando = null;
  formUbicacion.reset();
  limpiarErrores();
  limpiarSeleccionFoto();
  if (previewImagen) previewImagen.src = PLACEHOLDER_URL;
  tituloForm.textContent = 'Registrar nueva sucursal';
  btnGuardar.textContent = 'Crear ubicación';
  btnCancelar.classList.add('hidden');
}

function cargarUbicacionEnFormulario(ub) {
  ubicacionEditando = ub;
  limpiarErrores();
  limpiarSeleccionFoto();
  formUbicacion.nombre.value = ub.nombre || '';
  formUbicacion.horario.value = ub.horario || '';
  formUbicacion.telefono.value = ub.telefono || '';
  formUbicacion.direccion.value = ub.direccion || '';
  formUbicacion.mapa_url.value = ub.mapa_url || '';
  if (previewImagen) previewImagen.src = ub.imagen || PLACEHOLDER_URL;
  tituloForm.textContent = `Editando sucursal #${ub.id}: ${ub.nombre}`;
  btnGuardar.textContent = 'Guardar cambios';
  btnCancelar.classList.remove('hidden');
  panelUbicacion?.classList.remove('hidden');
  panelUbicacion?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderizarUbicaciones() {
  if (ubicaciones.length === 0) {
    listaUbicacionesEl.innerHTML = '<p class="col-span-full text-center py-8 opacity-75">Aún no hay sucursales registradas.</p>';
    return;
  }

  listaUbicacionesEl.innerHTML = ubicaciones.map((ub) => `
    <article class="tarjeta rounded-2xl p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4">
      <div class="flex flex-col gap-3">
        <div class="flex items-start justify-between gap-2">
          <h3 class="text-lg sm:text-xl font-extrabold">${escaparHtml(ub.nombre)}</h3>
          <a href="${escaparHtml(ub.mapa_url)}" target="_blank" rel="noopener noreferrer"
            class="enlace-tema text-xs sm:text-sm font-bold underline shrink-0">
            Abrir Maps ↗
          </a>
        </div>

        <div class="w-full h-44 rounded-xl overflow-hidden bg-black/10">
          <img src="${escaparHtml(ub.imagen || PLACEHOLDER_URL)}" alt="Foto de ${escaparHtml(ub.nombre)}"
            class="w-full h-full object-cover">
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

inputImagen?.addEventListener('change', () => {
  const archivo = inputImagen.files?.[0];
  if (!archivo) return;
  if (urlPreviewTemporal) URL.revokeObjectURL(urlPreviewTemporal);
  archivoSeleccionado = archivo;
  urlPreviewTemporal = URL.createObjectURL(archivo);
  if (previewImagen) previewImagen.src = urlPreviewTemporal;
  if (nombreArchivoEl) nombreArchivoEl.textContent = archivo.name;
  if (btnQuitarFoto) btnQuitarFoto.classList.remove('hidden');
});

btnQuitarFoto?.addEventListener('click', limpiarSeleccionFoto);

btnToggleUbicacion?.addEventListener('click', () => {
  const estabaOculto = panelUbicacion?.classList.contains('hidden');
  if (estabaOculto) {
    resetearFormulario();
    panelUbicacion.classList.remove('hidden');
  } else if (ubicacionEditando) {
    resetearFormulario();
  } else {
    panelUbicacion?.classList.add('hidden');
  }
});

btnResetUb?.addEventListener('click', () => {
  formUbicacion.nombre.value = '';
  formUbicacion.horario.value = '';
  formUbicacion.telefono.value = '';
  formUbicacion.direccion.value = '';
  formUbicacion.mapa_url.value = '';
  limpiarErrores();
  limpiarSeleccionFoto();
  if (previewImagen) previewImagen.src = PLACEHOLDER_URL;
});

btnCancelarUb?.addEventListener('click', () => {
  resetearFormulario();
  panelUbicacion?.classList.add('hidden');
});

btnCancelar.addEventListener('click', () => {
  resetearFormulario();
  panelUbicacion?.classList.add('hidden');
});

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
    let guardada;
    if (ubicacionEditando) {
      guardada = await actualizarUbicacion(ubicacionEditando.id, payload);
    } else {
      guardada = await crearUbicacion(payload);
    }

    if (archivoSeleccionado && guardada?.id) {
      await subirImagenUbicacion(guardada.id, archivoSeleccionado);
    }

    mostrarMensaje(ubicacionEditando ? 'Sucursal actualizada correctamente.' : 'Sucursal creada correctamente.');
    resetearFormulario();
    panelUbicacion?.classList.add('hidden');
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
