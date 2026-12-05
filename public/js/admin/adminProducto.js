import '../componentes/cafeAdminHeader.js?v=11';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import {
 obtenerProductoPorId,
 obtenerTodasSecciones,
 actualizarProducto,
 actualizarDisponiblesProducto,
 eliminarProducto,
 subirImagenProducto,
 eliminarImagenProducto
} from '../core/api.js?v=13';
import { obtenerSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';

const sesion = obtenerSesion();
if (!sesion || (sesion.rol !== 'admin' && sesion.rol !== 'empleado')) {
 window.location.href = '../auth/formularioInicioSesion.html';
}
const esAdmin = sesion?.rol === 'admin';

const contenedor = document.querySelector('#contenedor-editor-producto');
const urlParams = new URLSearchParams(window.location.search);
const productoId = parseInt(urlParams.get('id'), 10);

let productoActual = null;
let secciones = [];
let snapshotOriginal = '';
let timerComprobacion = null;

function capitalizar(texto) {
 return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
}

function obtenerValoresFormulario() {
 const form = document.querySelector('#form-editar-producto');
 if (!form) return null;
 if (!esAdmin) {
 const raw = document.querySelector('#edit-disponibles')?.value ?? '';
 return {
 disponibles: raw === '' ? NaN : Number(raw)
 };
 }
 const datos = new FormData(form);
 return {
 nombre: String(datos.get('nombre') || '').trim(),
 categoria: String(datos.get('categoria') || '').trim(),
 precio: Number(datos.get('precio') || 0),
 unidad_medida: String(datos.get('unidad_medida') || '').trim(),
 disponibles: Number(datos.get('disponibles') || 0),
 descripcion: String(datos.get('descripcion') || '').trim(),
 descripcion_larga: String(datos.get('descripcion_larga') || '').trim()
 };
}

function comprobarCambios() {
 const btn = document.querySelector('#btn-confirmar-edicion');
 if (!btn) return;
 const actuales = obtenerValoresFormulario();
 if (!actuales) return;
 const hayCambios = JSON.stringify(actuales) !== snapshotOriginal;
 btn.disabled = !hayCambios;
}

function programarComprobacion() {
 clearTimeout(timerComprobacion);
 timerComprobacion = setTimeout(comprobarCambios, 250);
}

function mostrarEstado(texto, esError = false) {
 const el = document.querySelector('#editor-estado');
 if (!el) return;
 el.textContent = texto;
 el.classList.remove('hidden');
 el.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

function renderizarEditor() {
 const fotos = Array.isArray(productoActual.imagenes_detalle) ? productoActual.imagenes_detalle : [];
 const fotoPrincipal = fotos[0]?.url || productoActual.imagen;
 const limiteAlcanzado = fotos.length >= 5;

 const miniaturasHtml = fotos.map((img, idx) => `
 <div class="relative shrink-0 group">
 <button type="button" data-thumb-src="${escaparHtml(img.url)}"
 class="thumb-btn w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden transition cursor-pointer ${idx === 0 ? 'border-[var(--selecionado)] opacity-100 scale-105' : ' opacity-70 hover:opacity-100'}">
 <img src="${escaparHtml(img.url)}" alt="Foto ${idx + 1}" class="w-full h-full object-cover">
 </button>
 ${esAdmin ? `
 <button type="button" data-eliminar-img-id="${escaparHtml(img.id)}" title="Quitar foto"
 class="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center shadow hover:scale-110 transition cursor-pointer">
 ✕
 </button>
 ` : ''}
 </div>
 `).join('');

 const opcionesCategoria = secciones.map((s) => {
 const selected = s.nombre.toLowerCase() === (productoActual.categoria || '').toLowerCase() ? 'selected' : '';
 return `<option value="${escaparHtml(s.nombre)}" ${selected}>${escaparHtml(capitalizar(s.nombre))}</option>`;
 }).join('');

 const camposAdmin = [
 { id: 'edit-nombre', name: 'nombre', label: 'Nombre', tipo: 'text', valor: productoActual.nombre, required: true, clase: 'text-lg font-bold' },
 {
 grupo: [
 { id: 'edit-categoria', name: 'categoria', label: 'Sección', tipo: 'select', opcionesHtml: opcionesCategoria },
 { id: 'edit-disponibles', name: 'disponibles', label: 'Disponibles', tipo: 'number', valor: productoActual.disponibles, min: '0', step: '1', required: true }
 ]
 },
 {
 grupo: [
 { id: 'edit-precio', name: 'precio', label: 'Precio ($)', tipo: 'number', valor: productoActual.precio, step: '0.01', min: '1', required: true },
 { id: 'edit-unidad', name: 'unidad_medida', label: 'Unidad de medida', tipo: 'text', valor: productoActual.unidad_medida || '' }
 ]
 },
 { id: 'edit-desc-corta', name: 'descripcion', label: 'Descripción corta', tipo: 'text', valor: productoActual.descripcion || '' },
 { id: 'edit-desc-larga', name: 'descripcion_larga', label: 'Descripción larga', tipo: 'textarea', valor: productoActual.descripcion_larga || '', rows: 4 }
 ];

 const renderizarCampo = (c) => {
 if (c.grupo) {
 return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${c.grupo.map(renderizarCampo).join('')}</div>`;
 }
 const req = c.required ? 'required' : '';
 let control = '';
 if (c.tipo === 'select') {
 control = `<select id="${c.id}" name="${c.name}" class="w-full rounded-xl px-3 py-2 input-tema">${c.opcionesHtml}</select>`;
 } else if (c.tipo === 'textarea') {
 control = `<textarea id="${c.id}" name="${c.name}" rows="${c.rows || 3}" class="w-full rounded-xl px-3 py-2 input-tema">${escaparHtml(c.valor)}</textarea>`;
 } else {
 const minAttr = c.min !== undefined ? `min="${c.min}"` : '';
 const stepAttr = c.step !== undefined ? `step="${c.step}"` : '';
 control = `<input id="${c.id}" name="${c.name}" type="${c.tipo}" ${minAttr} ${stepAttr} ${req} value="${escaparHtml(c.valor)}" class="w-full rounded-xl px-3 py-2 input-tema ${c.clase || ''}">`;
 }
 return `
 <div>
 <label class="block text-xs font-bold uppercase tracking-wider mb-1 opacity-75" for="${c.id}">${c.label}</label>
 ${control}
 </div>
 `;
 };

 const unidadTexto = productoActual.unidad_medida ? ` / ${escaparHtml(productoActual.unidad_medida)}` : '';
 const camposFormularioHtml = esAdmin
 ? camposAdmin.map(renderizarCampo).join('')
 : `
 <div class="flex flex-col gap-2">
 <span class="text-xs font-bold uppercase tracking-wider opacity-70">${escaparHtml(capitalizar(productoActual.categoria || ''))}</span>
 <h1 class="text-2xl sm:text-3xl font-extrabold">${escaparHtml(productoActual.nombre)}</h1>
 <span class="precio-badge self-start rounded-full px-3 py-1 text-sm font-bold">$${escaparHtml(productoActual.precio)}${unidadTexto}</span>
 ${productoActual.descripcion ? `<p class="text-sm sm:text-base opacity-90 pt-1">${escaparHtml(productoActual.descripcion)}</p>` : ''}
 ${productoActual.descripcion_larga ? `<p class="text-xs sm:text-sm opacity-75 leading-relaxed">${escaparHtml(productoActual.descripcion_larga)}</p>` : ''}
 </div>
 <div class="pt-2">
 <label class="block text-xs font-bold uppercase tracking-wider mb-1 opacity-75" for="edit-disponibles">Disponibles</label>
 <input id="edit-disponibles" name="disponibles" type="number" min="0" step="1" required value="${escaparHtml(productoActual.disponibles)}"
 class="w-full sm:w-48 rounded-xl px-3 py-2 input-tema font-bold">
 </div>
 `;

 contenedor.innerHTML = `
 <div class="estanteria text-[var(--texto)] rounded-2xl overflow-hidden shadow-xl p-6 sm:p-8 md:p-10 flex flex-col md:flex-row items-start gap-8 md:gap-12">
 <div class="w-full md:w-1/2 flex flex-col items-center gap-4">
 <div class="w-full flex justify-center">
 <img id="imagen-principal" src="${escaparHtml(fotoPrincipal)}" alt="${escaparHtml(productoActual.nombre)}"
 class="h-72 sm:h-80 md:h-96 w-auto max-w-full object-contain rounded-xl drop-shadow-md">
 </div>

 <div class="flex items-center justify-center gap-3 overflow-x-auto max-w-full py-2 px-1">
 ${miniaturasHtml || '<p class="text-sm opacity-70">Sin imágenes.</p>'}
 </div>

 ${esAdmin ? `
 <div class="w-full flex flex-col items-center gap-2 pt-2 ">
 <span class="text-xs font-semibold opacity-75">Fotos del producto: ${fotos.length} / 5</span>
 <label class="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${limiteAlcanzado ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer hover:opacity-80'}">
 ${limiteAlcanzado ? 'Límite de 5 fotos alcanzado' : '+ Subir foto(s)'}
 <input type="file" id="input-subir-foto" accept="image/*" multiple class="hidden" ${limiteAlcanzado ? 'disabled' : ''}>
 </label>
 </div>
 ` : ''}
 </div>

 <form id="form-editar-producto" class="w-full md:w-1/2 flex flex-col gap-4">
 ${camposFormularioHtml}

 <p id="editor-estado" class="hidden text-sm font-semibold"></p>

 <div class="mt-2 flex flex-wrap items-center gap-3">
 <button type="submit" id="btn-confirmar-edicion" disabled
 class="btn-ver-mas px-6 py-3 rounded-xl font-bold text-sm sm:text-base shadow-md transition disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer">
 ${esAdmin ? 'Confirmar edición' : 'Actualizar disponibilidad'}
 </button>
 ${esAdmin ? `
 <button type="button" id="btn-eliminar-producto"
 class="px-4 py-3 rounded-xl font-bold text-sm text-red-500 hover:opacity-75 transition cursor-pointer">
 Dar de baja producto
 </button>
 ` : ''}
 </div>
 </form>
 </div>
 `;

 document.title = `Editar ${productoActual.nombre} - 40-20 Café`;
 snapshotOriginal = JSON.stringify(obtenerValoresFormulario());

 const form = document.querySelector('#form-editar-producto');
 form.addEventListener('input', programarComprobacion);
 form.addEventListener('change', comprobarCambios);

 form.addEventListener('submit', async (e) => {
 e.preventDefault();
 const valores = obtenerValoresFormulario();
 if (!Number.isInteger(valores.disponibles) || valores.disponibles < 0) {
 mostrarEstado('La cantidad disponible debe ser un número entero mayor o igual a 0.', true);
 return;
 }
 const btnGuardar = document.querySelector('#btn-confirmar-edicion');
 const textoOriginal = btnGuardar ? btnGuardar.textContent : '';
 if (btnGuardar) {
 btnGuardar.disabled = true;
 btnGuardar.textContent = 'Guardando...';
 }
 try {
 if (esAdmin) {
 await actualizarProducto(productoActual.id, valores);
 } else {
 await actualizarDisponiblesProducto(productoActual.id, valores.disponibles);
 }
 snapshotOriginal = JSON.stringify(valores);
 mostrarEstado('Cambios guardados correctamente.');
 } catch (error) {
 mostrarEstado(error.message || 'No se pudieron guardar los cambios.', true);
 } finally {
 if (btnGuardar) {
 btnGuardar.textContent = textoOriginal;
 }
 comprobarCambios();
 }
 });

 document.querySelector('#btn-eliminar-producto')?.addEventListener('click', async () => {
 if (!confirm(`¿Seguro que deseas dar de baja "${productoActual.nombre}"? Si pertenece a alguna promoción, dicha promoción se marcará como cancelada.`)) return;
 try {
 await eliminarProducto(productoActual.id);
 window.location.href = 'admin.html';
 } catch (error) {
 mostrarEstado(error.message || 'No se pudo dar de baja el producto.', true);
 }
 });

 const inputFoto = document.querySelector('#input-subir-foto');
 if (inputFoto) {
 inputFoto.addEventListener('change', async () => {
 const archivos = Array.from(inputFoto.files || []);
 if (archivos.length === 0) return;
 const disponibles = 5 - fotos.length;
 if (archivos.length > disponibles) {
 mostrarEstado(`Solo puedes subir ${disponibles} foto(s) más (máximo 5).`, true);
 return;
 }
 try {
 for (const archivo of archivos) {
 await subirImagenProducto(productoActual.id, archivo);
 }
 await recargarProducto();
 mostrarEstado('Foto(s) agregada(s) correctamente.');
 } catch (error) {
 mostrarEstado(error.message || 'No se pudo subir la imagen.', true);
 }
 });
 }
}

contenedor.addEventListener('click', async (e) => {
 const thumb = e.target.closest('[data-thumb-src]');
 if (thumb) {
 const imgPrincipal = document.querySelector('#imagen-principal');
 if (imgPrincipal) imgPrincipal.src = thumb.dataset.thumbSrc;
 contenedor.querySelectorAll('.thumb-btn').forEach((btn) => {
 btn.classList.remove('border-[var(--selecionado)]', 'opacity-100', 'scale-105');
 btn.classList.add('', 'opacity-70');
 });
 thumb.classList.remove('', 'opacity-70');
 thumb.classList.add('border-[var(--selecionado)]', 'opacity-100', 'scale-105');
 return;
 }

 const btnEliminarImg = e.target.closest('[data-eliminar-img-id]');
 if (btnEliminarImg) {
 const imgId = Number(btnEliminarImg.dataset.eliminarImgId);
 if (!confirm('¿Quitar esta foto del producto?')) return;
 try {
 await eliminarImagenProducto(imgId);
 await recargarProducto();
 mostrarEstado('Foto eliminada.');
 } catch (error) {
 mostrarEstado(error.message || 'No se pudo eliminar la foto.', true);
 }
 }
});

async function recargarProducto() {
 if (!productoId || Number.isNaN(productoId)) {
 contenedor.innerHTML = '<p class="text-center text-red-500 py-12">ID de producto no válido.</p>';
 return;
 }
 try {
 [productoActual, secciones] = await Promise.all([
 obtenerProductoPorId(productoId),
 obtenerTodasSecciones()
 ]);
 renderizarEditor();
 } catch (error) {
 console.error(error);
 contenedor.innerHTML = '<p class="text-center text-red-500 py-12">No se pudo cargar el producto.</p>';
 }
}

recargarProducto();
