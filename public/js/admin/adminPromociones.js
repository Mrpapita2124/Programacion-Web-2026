import '../componentes/cafeAdminHeader.js?v=11';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import {
  obtenerProductos,
  obtenerPromociones,
  crearPromocion,
  actualizarPromocion,
  eliminarPromocion,
  subirImagenPromocion
} from '../core/api.js?v=15';
import { obtenerSesion } from '../core/sesion.js';
import { mostrarError } from '../core/validaciones.js?v=2';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || sesion.rol !== 'admin') {
  window.location.href = '../auth/formularioInicioSesion.html';
}

const panelPromocion = document.querySelector('#panel-promocion');
const btnTogglePromocion = document.querySelector('#btn-toggle-promocion');
const formPromo = document.querySelector('#form-promocion');
const tituloForm = document.querySelector('#titulo-form-promo');
const btnGuardar = document.querySelector('#btn-guardar-promocion');
const btnResetPromo = document.querySelector('#btn-reset-promocion');
const btnCancelarPromo = document.querySelector('#btn-cancelar-promocion');
const selectProducto = document.querySelector('#select-producto-combo');
const inputCantidadProd = document.querySelector('#input-cantidad-combo');
const btnAgregarProd = document.querySelector('#btn-agregar-prod-combo');
const listaProductosComboEl = document.querySelector('#lista-productos-combo');
const resumenPreciosEl = document.querySelector('#resumen-precios-combo');
const listaPromocionesEl = document.querySelector('#lista-promociones-admin');
const mensajeBox = document.querySelector('#promo-admin-mensaje');
const inputImagen = document.querySelector('#promo-imagen');
const previewImagen = document.querySelector('#promo-preview');
const nombreArchivoEl = document.querySelector('#promo-nombre-archivo');
const btnQuitarFoto = document.querySelector('#btn-quitar-foto-promo');

const PLACEHOLDER_URL = new URL('../../../api/img/promociones/placeholder.png', import.meta.url).href;

let catalogoProductos = [];
let promociones = [];
let productosSeleccionados = [];
let promoEditando = null;
let archivoSeleccionado = null;
let urlPreviewTemporal = null;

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
    previewImagen.src = promoEditando?.imagen || PLACEHOLDER_URL;
  }
}

function mostrarMensaje(texto, esError = false) {
  if (!mensajeBox) return;
  mensajeBox.textContent = texto;
  mensajeBox.classList.remove('hidden');
  mensajeBox.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

function aDatetimeLocal(fechaBase) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${fechaBase.getFullYear()}-${pad(fechaBase.getMonth() + 1)}-${pad(fechaBase.getDate())}T${pad(fechaBase.getHours())}:${pad(fechaBase.getMinutes())}`;
}

function sqlADatetimeLocal(sql) {
  if (!sql) return '';
  const limpio = String(sql).trim().replace(' ', 'T');
  return limpio.slice(0, 16);
}

function formatearFechaHora(sql) {
  if (!sql) return '';
  const d = new Date(String(sql).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return sql;
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function inicializarFechasPorDefecto() {
  const inicio = new Date();
  const fin = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  formPromo.fecha_inicio.value = aDatetimeLocal(inicio);
  formPromo.fecha_fin.value = aDatetimeLocal(fin);
}

function renderizarSelectProductos() {
  if (!selectProducto) return;
  selectProducto.innerHTML = catalogoProductos
    .map((p) => `<option value="${escaparHtml(p.id)}">${escaparHtml(p.nombre)} — $${Number(p.precio).toFixed(2)} (Stock: ${escaparHtml(p.disponibles)})</option>`)
    .join('');
}

function actualizarResumenPrecios() {
  const sumaIndividual = productosSeleccionados.reduce((acc, item) => {
    const prod = catalogoProductos.find((p) => p.id === item.id);
    return prod ? acc + Number(prod.precio) * item.cantidad : acc;
  }, 0);
  const precioCombo = Number(formPromo.precio.value || 0);
  const ahorro = Math.max(0, sumaIndividual - (precioCombo > 0 ? precioCombo : sumaIndividual));

  if (productosSeleccionados.length === 0) {
    resumenPreciosEl.textContent = 'Sin productos seleccionados';
    return;
  }

  resumenPreciosEl.textContent = precioCombo > 0
    ? `Suma individual: $${sumaIndividual.toFixed(2)} · Ahorro para cliente: $${ahorro.toFixed(2)}`
    : `Suma individual: $${sumaIndividual.toFixed(2)}`;
}

function renderizarProductosSeleccionados() {
  if (productosSeleccionados.length === 0) {
    listaProductosComboEl.innerHTML = '<li class="text-xs sm:text-sm opacity-70 py-2">Aún no has agregado productos a esta promoción.</li>';
    actualizarResumenPrecios();
    return;
  }

  listaProductosComboEl.innerHTML = productosSeleccionados.map((item) => {
    const prod = catalogoProductos.find((p) => p.id === item.id);
    const nombre = prod ? prod.nombre : item.nombre || `Producto #${item.id}`;
    const precio = prod ? Number(prod.precio) : Number(item.precio || 0);
    const img = prod ? prod.imagen : (item.imagen || '');
    const accionesItem = promoEditando
      ? ''
      : `<div class="flex items-center gap-2">
          <button type="button" data-combo-accion="menos" aria-label="Reducir cantidad" class="w-8 h-8 rounded-lg font-bold hover:opacity-75 cursor-pointer">-</button>
          <span class="font-extrabold text-sm min-w-[22px] text-center">${escaparHtml(item.cantidad)}</span>
          <button type="button" data-combo-accion="mas" aria-label="Aumentar cantidad" class="w-8 h-8 rounded-lg font-bold hover:opacity-75 cursor-pointer">+</button>
          <button type="button" data-combo-accion="quitar" class="px-2.5 py-1 rounded-lg text-xs font-bold text-red-500 hover:opacity-75 cursor-pointer">Quitar</button>
        </div>`;
    return `
      <li class="tarjeta rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3" data-combo-prod-id="${escaparHtml(item.id)}">
        <div class="flex items-center gap-2.5 min-w-0">
          ${img ? `<img src="${escaparHtml(img)}" alt="${escaparHtml(nombre)}" class="w-9 h-9 rounded-lg object-cover shrink-0">` : ''}
          <div class="min-w-0">
            <div class="font-bold text-sm truncate">${escaparHtml(item.cantidad)}× ${escaparHtml(nombre)}</div>
            <div class="text-xs opacity-75">$${precio.toFixed(2)} c/u · Subtotal: $${(precio * item.cantidad).toFixed(2)}</div>
          </div>
        </div>
        ${accionesItem}
      </li>
    `;
  }).join('');

  actualizarResumenPrecios();
}

function limpiarErroresFormulario() {
  ['nombre', 'precio', 'fecha_inicio', 'fecha_fin', 'descripcion', 'descripcion_larga', 'productos'].forEach((campo) => {
    mostrarError(campo, '');
  });
}

function actualizarBloqueoEdicion(bloqueado) {
  formPromo.precio.disabled = bloqueado;
  if (selectProducto) selectProducto.disabled = bloqueado;
  if (inputCantidadProd) inputCantidadProd.disabled = bloqueado;
  if (btnAgregarProd) btnAgregarProd.disabled = bloqueado;
  document.querySelector('#nota-edicion-promo')?.classList.toggle('hidden', !bloqueado);
}

function resetearModoCreacion() {
  promoEditando = null;
  actualizarBloqueoEdicion(false);
  formPromo.reset();
  productosSeleccionados = [];
  limpiarErroresFormulario();
  limpiarSeleccionFoto();
  if (previewImagen) previewImagen.src = PLACEHOLDER_URL;
  inicializarFechasPorDefecto();
  renderizarProductosSeleccionados();
  tituloForm.textContent = 'Crear nueva promoción';
  btnGuardar.textContent = 'Crear promoción';
}

function cargarPromoEnFormulario(promo) {
  promoEditando = promo;
  actualizarBloqueoEdicion(true);
  limpiarErroresFormulario();
  limpiarSeleccionFoto();
  formPromo.nombre.value = promo.nombre || '';
  formPromo.precio.value = Number(promo.precio || 0).toFixed(2);
  formPromo.fecha_inicio.value = sqlADatetimeLocal(promo.fecha_inicio);
  formPromo.fecha_fin.value = sqlADatetimeLocal(promo.fecha_fin);
  formPromo.descripcion.value = promo.descripcion || '';
  formPromo.descripcion_larga.value = promo.descripcion_larga || '';
  if (previewImagen) previewImagen.src = promo.imagen || PLACEHOLDER_URL;
  productosSeleccionados = (promo.productos || []).map((pr) => ({
    id: Number(pr.id),
    cantidad: Number(pr.cantidad),
    nombre: pr.nombre,
    precio: pr.precio,
    imagen: pr.imagen
  }));
  renderizarProductosSeleccionados();
  tituloForm.textContent = `Editando promoción #${promo.id}: ${promo.nombre}`;
  btnGuardar.textContent = 'Guardar cambios';
  panelPromocion?.classList.remove('hidden');
  requestAnimationFrame(() => {
    panelPromocion?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formPromo.nombre?.focus({ preventScroll: true });
  });
}

function badgeEstadoVigencia(promo) {
  const estado = promo.estado || promo.estado_vigencia;
  if (estado === 'disponible' || estado === 'vigente') {
    return '<span class="estado-entregado text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full">✓ Disponible</span>';
  }
  if (estado === 'pendiente' || estado === 'proxima') {
    return '<span class="estado-preparando text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full">⏳ Pendiente</span>';
  }
  if (estado === 'terminada' || estado === 'expirada') {
    return '<span class="estado-cancelado text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full">Terminada</span>';
  }
  return '<span class="estado-cancelado text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full">Cancelada</span>';
}

function renderizarPromocionesAdmin() {
  if (promociones.length === 0) {
    listaPromocionesEl.innerHTML = '<p class="col-span-full text-center py-8 opacity-75">Aún no hay promociones registradas.</p>';
    return;
  }

  listaPromocionesEl.innerHTML = promociones.map((promo) => {
    const prodsHtml = (promo.productos || [])
      .map((pr) => `<li class="text-xs sm:text-sm flex justify-between"><span>${escaparHtml(pr.cantidad)}× ${escaparHtml(pr.nombre)}</span><span class="opacity-75">$${Number(pr.precio).toFixed(2)} c/u</span></li>`)
      .join('');

    return `
      <article class="estanteria text-[var(--texto)] rounded-2xl p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4">
        <div class="flex flex-col gap-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-lg sm:text-xl font-extrabold">${escaparHtml(promo.nombre)}</h3>
              ${badgeEstadoVigencia(promo)}
            </div>
            <span class="precio-badge text-sm font-extrabold px-3 py-1 rounded-full">$${Number(promo.precio).toFixed(2)}</span>
          </div>

          <p class="text-xs opacity-75">
            <strong>Inicio:</strong> ${escaparHtml(formatearFechaHora(promo.fecha_inicio))} ·
            <strong>Fin:</strong> ${escaparHtml(formatearFechaHora(promo.fecha_fin))}
          </p>

          <div class="w-full h-40 rounded-xl overflow-hidden bg-black/10">
            <img src="${escaparHtml(promo.imagen || PLACEHOLDER_URL)}" alt="Foto de ${escaparHtml(promo.nombre)}"
              class="w-full h-full object-cover">
          </div>

          <p class="text-sm font-semibold opacity-90">${escaparHtml(promo.descripcion)}</p>
          <p class="text-xs opacity-80 leading-relaxed">${escaparHtml(promo.descripcion_larga)}</p>

          <div class="bg-black/15 rounded-xl p-3 mt-1">
            <span class="block text-xs font-extrabold uppercase opacity-75 mb-1">Productos (${escaparHtml(promo.disponibles)} combos disponibles):</span>
            <ul class="flex flex-col gap-1">${prodsHtml}</ul>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
          ${promo.estado === 'cancelada'
            ? '<span class="text-xs font-bold opacity-65">Promoción cancelada (solo historial)</span>'
            : `<button type="button" data-editar-promo="${escaparHtml(promo.id)}"
                class="btn-ver-mas min-h-[38px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer">
                Editar
              </button>
              <button type="button" data-eliminar-promo="${escaparHtml(promo.id)}"
                class="min-h-[38px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-red-600 text-white hover:bg-red-700 transition cursor-pointer">
                Cancelar promoción
              </button>`}
        </div>
      </article>
    `;
  }).join('');
}

async function cargarDatos() {
  try {
    const [prods, promos] = await Promise.all([
      obtenerProductos(),
      obtenerPromociones(true)
    ]);
    catalogoProductos = Array.isArray(prods) ? prods : [];
    promociones = Array.isArray(promos) ? promos : [];
    renderizarSelectProductos();
    renderizarProductosSeleccionados();
    renderizarPromocionesAdmin();
  } catch (error) {
    console.error(error);
    mostrarMensaje(error.message || 'No se pudieron cargar las promociones.', true);
  }
}

btnAgregarProd.addEventListener('click', () => {
  const idProd = Number(selectProducto.value);
  const cantidad = Math.max(1, parseInt(inputCantidadProd.value, 10) || 1);
  if (!idProd) return;

  const existente = productosSeleccionados.find((p) => p.id === idProd);
  if (existente) {
    existente.cantidad += cantidad;
  } else {
    productosSeleccionados.push({ id: idProd, cantidad });
  }
  inputCantidadProd.value = '1';
  mostrarError('productos', '');
  renderizarProductosSeleccionados();
});

listaProductosComboEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-combo-accion]');
  if (!btn) return;
  const li = btn.closest('[data-combo-prod-id]');
  if (!li) return;
  const id = Number(li.dataset.comboProdId);
  const accion = btn.dataset.comboAccion;

  if (accion === 'mas') {
    const item = productosSeleccionados.find((p) => p.id === id);
    if (item) item.cantidad += 1;
  } else if (accion === 'menos') {
    productosSeleccionados = productosSeleccionados
      .map((p) => (p.id === id ? { ...p, cantidad: p.cantidad - 1 } : p))
      .filter((p) => p.cantidad > 0);
  } else if (accion === 'quitar') {
    productosSeleccionados = productosSeleccionados.filter((p) => p.id !== id);
  }
  renderizarProductosSeleccionados();
});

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

formPromo.precio.addEventListener('input', actualizarResumenPrecios);
btnTogglePromocion?.addEventListener('click', () => {
  const estabaOculto = panelPromocion?.classList.contains('hidden');
  if (estabaOculto) {
    resetearModoCreacion();
    panelPromocion.classList.remove('hidden');
  } else if (promoEditando) {
    resetearModoCreacion();
  } else {
    panelPromocion?.classList.add('hidden');
  }
});

function limpiarEnBlancoFormularioPromo() {
  formPromo.nombre.value = '';
  formPromo.precio.value = '';
  formPromo.fecha_inicio.value = '';
  formPromo.fecha_fin.value = '';
  formPromo.descripcion.value = '';
  formPromo.descripcion_larga.value = '';
  productosSeleccionados = [];
  limpiarErroresFormulario();
  limpiarSeleccionFoto();
  if (previewImagen) previewImagen.src = PLACEHOLDER_URL;
  renderizarProductosSeleccionados();
}

btnResetPromo?.addEventListener('click', limpiarEnBlancoFormularioPromo);

btnCancelarPromo?.addEventListener('click', () => {
  resetearModoCreacion();
  panelPromocion?.classList.add('hidden');
});

formPromo.addEventListener('submit', async (e) => {
  e.preventDefault();
  limpiarErroresFormulario();
  mensajeBox.classList.add('hidden');

  const nombre = (formPromo.nombre.value || '').trim();
  const precio = Number(formPromo.precio.value);
  const fechaInicioRaw = (formPromo.fecha_inicio.value || '').trim();
  const fechaFinRaw = (formPromo.fecha_fin.value || '').trim();
  const descripcion = (formPromo.descripcion.value || '').trim();
  const descripcionLarga = (formPromo.descripcion_larga.value || '').trim();

  let valido = true;

  if (nombre.length < 3) {
    mostrarError('nombre', 'El nombre debe tener al menos 3 caracteres.');
    valido = false;
  }
  if (!Number.isFinite(precio) || precio <= 0) {
    mostrarError('precio', 'Ingresa un precio mayor a $0.00.');
    valido = false;
  }

  const tsInicio = fechaInicioRaw ? new Date(fechaInicioRaw).getTime() : NaN;
  const tsFin = fechaFinRaw ? new Date(fechaFinRaw).getTime() : NaN;
  const inicioOriginalLocal = promoEditando ? sqlADatetimeLocal(promoEditando.fecha_inicio) : null;
  const cambioFechaInicio = !promoEditando || inicioOriginalLocal !== fechaInicioRaw;

  const estaActiva = Boolean(promoEditando && promoEditando.estado === 'disponible');
  const minutoActual = Math.floor(Date.now() / 60000) * 60000;
  if (Number.isNaN(tsInicio)) {
    mostrarError('fecha_inicio', 'Selecciona una fecha y hora de inicio válida.');
    valido = false;
  } else if (!estaActiva && cambioFechaInicio && tsInicio < minutoActual) {
    mostrarError('fecha_inicio', 'La fecha de inicio no puede ser anterior a la fecha y hora actual.');
    valido = false;
  }

  if (Number.isNaN(tsFin)) {
    mostrarError('fecha_fin', 'Selecciona una fecha y hora final válida.');
    valido = false;
  } else if (!Number.isNaN(tsInicio) && tsFin <= tsInicio) {
    mostrarError('fecha_fin', 'La fecha final debe ser posterior a la fecha de inicio.');
    valido = false;
  }

  if (descripcion.length < 3) {
    mostrarError('descripcion', 'Ingresa una descripción corta (mínimo 3 caracteres).');
    valido = false;
  }
  if (descripcionLarga.length < 5) {
    mostrarError('descripcion_larga', 'Ingresa una descripción larga (mínimo 5 caracteres).');
    valido = false;
  }
  if (productosSeleccionados.length === 0) {
    mostrarError('productos', 'Agrega al menos un producto al combo.');
    valido = false;
  }

  if (!valido) return;

  const payload = promoEditando
    ? {
        nombre,
        fecha_inicio: fechaInicioRaw,
        fecha_fin: fechaFinRaw,
        descripcion,
        descripcion_larga: descripcionLarga
      }
    : {
        nombre,
        precio,
        fecha_inicio: fechaInicioRaw,
        fecha_fin: fechaFinRaw,
        descripcion,
        descripcion_larga: descripcionLarga,
        productos: productosSeleccionados.map((p) => ({ id: p.id, cantidad: p.cantidad }))
      };

  const textoOriginal = btnGuardar.textContent;
  btnGuardar.disabled = true;
  btnGuardar.textContent = 'Guardando...';

  try {
    let guardada;
    if (promoEditando) {
      guardada = await actualizarPromocion(promoEditando.id, payload);
    } else {
      guardada = await crearPromocion(payload);
    }

    if (archivoSeleccionado && guardada?.id) {
      await subirImagenPromocion(guardada.id, archivoSeleccionado);
    }

    mostrarMensaje(promoEditando ? 'Promoción actualizada correctamente.' : 'Promoción creada correctamente.');
    resetearModoCreacion();
    panelPromocion?.classList.add('hidden');
    await cargarDatos();
  } catch (error) {
    mostrarMensaje(error.message || 'No se pudo guardar la promoción.', true);
  } finally {
    btnGuardar.disabled = false;
    btnGuardar.textContent = textoOriginal;
  }
});

listaPromocionesEl.addEventListener('click', async (e) => {
  const btnEditar = e.target.closest('[data-editar-promo]');
  if (btnEditar) {
    const id = Number(btnEditar.dataset.editarPromo);
    const promo = promociones.find((p) => p.id === id);
    if (promo) cargarPromoEnFormulario(promo);
    return;
  }

  const btnEliminar = e.target.closest('[data-eliminar-promo]');
  if (btnEliminar) {
    const id = Number(btnEliminar.dataset.eliminarPromo);
    const promo = promociones.find((p) => p.id === id);
    if (!confirm(`¿Seguro que deseas cancelar la promoción "${promo?.nombre || id}"? Se quitará de los carritos y no podrá reactivarse.`)) return;
    btnEliminar.disabled = true;
    try {
      await eliminarPromocion(id);
      if (promoEditando && promoEditando.id === id) {
        resetearModoCreacion();
      }
      mostrarMensaje('Promoción cancelada correctamente.');
      await cargarDatos();
    } catch (error) {
      mostrarMensaje(error.message || 'No se pudo cancelar la promoción.', true);
      btnEliminar.disabled = false;
    }
  }
});

inicializarFechasPorDefecto();
cargarDatos();
