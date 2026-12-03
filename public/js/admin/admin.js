import '../componentes/cafeAdminHeader.js?v=11';
import '../componentes/cafeFooter.js?v=5';
import '../componentes/cafeTemaBoton.js';
import {
  obtenerProductos,
  obtenerProductoPorId,
  obtenerTodasSecciones,
  crearSeccion,
  actualizarSeccion,
  eliminarSeccion,
  crearProducto,
  subirImagenProducto,
  eliminarImagenProducto,
  obtenerPanelAdminHtml
} from '../core/api.js?v=13';
import { obtenerSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';
import {
  iniciarSelectorIconos,
  renderizarSelectorIconos,
  normalizarIconoLucide
} from '../core/iconos.js';

const sesion = obtenerSesion();
if (!sesion || (sesion.rol !== 'admin' && sesion.rol !== 'empleado')) {
  window.location.href = '../auth/formularioInicioSesion.html';
}
const esAdmin = sesion?.rol === 'admin';

const contenedorTarjetas = document.querySelector('#contenedor-tarjetas');
const contenedorFiltros = document.querySelector('#contenedor-filtros');
const inputBusqueda = document.querySelector('#busqueda-admin');
const mensajeBox = document.querySelector('#admin-mensaje');
const accionesAdminBox = document.querySelector('#acciones-admin');
const panelesCreacionBox = document.querySelector('#paneles-admin-creacion');
const accionesSeccionBox = document.querySelector('#acciones-seccion-activa');

let panelSeccion = null;
let panelProducto = null;
let selectCategoria = null;

const navFiltros = document.querySelector('#nav');
const btnAbrirFiltros = document.querySelector('#btn-abrir-filtros');
const btnCerrarFiltros = document.querySelector('#btn-cerrar-filtros');
const filtrosBackdrop = document.querySelector('#filtros-backdrop');
const mqDesktop = window.matchMedia('(min-width: 768px)');

const barraSeccion = document.querySelector('#barra-seccion-activa');
const tituloSeccionActiva = document.querySelector('#titulo-seccion-activa');
const descSeccionActiva = document.querySelector('#desc-seccion-activa');
const formEditarSeccion = document.querySelector('#form-editar-seccion');
const inputEditarSecNombre = document.querySelector('#edit-sec-nombre');
const inputEditarSecDesc = document.querySelector('#edit-sec-desc');
const inputEditarSecIcono = document.querySelector('#edit-sec-icono');
const selectorIconoEditar = document.querySelector('#selector-icono-editar-seccion');

const PLACEHOLDER_URL = new URL('../../../api/img/productos/placeholder.png', import.meta.url).href;
let previewNuevaFoto = null;
let miniaturasNuevas = null;
let contadorFotosNuevas = null;
let inputFotosNuevas = null;

let secciones = [];
let productos = [];
let categoriaActual = 'todas';
let fotosNuevas = [];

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

function renderizarFotosNuevas() {
  if (!contadorFotosNuevas || !previewNuevaFoto || !miniaturasNuevas) return;
  contadorFotosNuevas.textContent = `Fotos seleccionadas: ${fotosNuevas.length} / 5`;
  if (fotosNuevas.length === 0) {
    previewNuevaFoto.src = PLACEHOLDER_URL;
    miniaturasNuevas.innerHTML = '';
    return;
  }
  previewNuevaFoto.src = fotosNuevas[0].url;
  miniaturasNuevas.innerHTML = fotosNuevas
    .map(
      (f, idx) => `
        <div class="relative shrink-0">
          <button type="button" data-preview-nueva="${idx}"
            class="w-14 h-14 rounded-lg overflow-hidden border-2 ${idx === 0 ? 'border-[var(--selecionado)]' : 'border-transparent opacity-75'} cursor-pointer">
            <img src="${f.url}" alt="Foto ${idx + 1}" class="w-full h-full object-cover">
          </button>
          <button type="button" data-quitar-nueva="${idx}" aria-label="Quitar foto ${idx + 1}"
            class="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center shadow cursor-pointer">
            ✕
          </button>
        </div>
      `
    )
    .join('');
}

function mostrarMensaje(texto, esError = false) {
  mensajeBox.textContent = texto;
  mensajeBox.classList.remove('hidden');
  mensajeBox.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

function normalizar(texto) {
  return (texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function capitalizar(texto) {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
}

function crearTarjetaAdminHtml(item) {
  const unidadTexto = item.unidad_medida ? ` / ${escaparHtml(item.unidad_medida)}` : '';
  return `
    <a href="adminProducto.html?id=${encodeURIComponent(item.id)}" class="estanteria text-[var(--texto)] w-full max-w-[300px] mx-auto flex flex-col h-full rounded-xl overflow-hidden shadow-lg relative transform transition-all duration-300 ease-in-out hover:scale-[1.03] hover:-translate-y-1.5 hover:shadow-2xl hover:z-10 cursor-pointer">
      <div class="w-full h-44 sm:h-52 shrink-0 flex items-center justify-center overflow-hidden">
        <img class="w-full h-full object-contain" src="${escaparHtml(item.imagen)}" alt="${escaparHtml(item.nombre)}">
      </div>
      <div class="p-3 sm:px-6 sm:py-4 flex-1 flex flex-col">
        <div class="font-bold text-sm sm:text-xl mb-1 sm:mb-2 truncate">${escaparHtml(item.nombre)}</div>
        <p class="text-xs sm:text-base opacity-85 mb-2 line-clamp-2">${escaparHtml(item.descripcion)}</p>
        <div class="mt-auto pt-2 flex flex-wrap items-center justify-between gap-2">
          <span class="precio-badge inline-block rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-xs sm:text-sm font-semibold">$${escaparHtml(item.precio)}${unidadTexto}</span>
          <span class="text-sm sm:text-base font-bold opacity-85">Stock: ${escaparHtml(item.disponibles)}</span>
        </div>
      </div>
    </a>
  `;
}

function seleccionarCategoriaActualEnNuevoProducto() {
  if (!selectCategoria || !selectCategoria.options?.length) return;
  if (categoriaActual && categoriaActual !== 'todas') {
    const match = Array.from(selectCategoria.options).find(
      (opt) => normalizar(opt.value) === normalizar(categoriaActual)
    );
    if (match) {
      selectCategoria.value = match.value;
      return;
    }
  }
  selectCategoria.selectedIndex = 0;
}

function renderizarSelectCategorias() {
  if (!selectCategoria) return;
  selectCategoria.innerHTML = secciones
    .map((s) => `<option value="${escaparHtml(s.nombre)}">${escaparHtml(capitalizar(s.nombre))}</option>`)
    .join('');
  seleccionarCategoriaActualEnNuevoProducto();
}

function renderizarFiltros() {
  contenedorFiltros.innerHTML = `
    <button type="button" data-categoria="todas" class="${categoriaActual === 'todas' ? 'active ' : ''}w-full px-4">Todas</button>
    ${secciones
      .map(
        (sec) =>
          `<button type="button" data-categoria="${escaparHtml(sec.nombre)}" class="${normalizar(categoriaActual) === normalizar(sec.nombre) ? 'active ' : ''}w-full px-4">${escaparHtml(capitalizar(sec.nombre))}</button>`
      )
      .join('')}
  `;
}

function actualizarBarraSeccion() {
  if (categoriaActual === 'todas') {
    barraSeccion.classList.add('hidden');
    formEditarSeccion?.classList.add('hidden');
    return;
  }
  const sec = secciones.find((s) => normalizar(s.nombre) === normalizar(categoriaActual));
  if (!sec) {
    barraSeccion.classList.add('hidden');
    formEditarSeccion?.classList.add('hidden');
    return;
  }
  tituloSeccionActiva.textContent = capitalizar(sec.nombre);
  descSeccionActiva.textContent = sec.descripcion || 'Sin descripción';
  barraSeccion.dataset.seccionId = String(sec.id);
  formEditarSeccion?.classList.add('hidden');
  barraSeccion.classList.remove('hidden');
}

function filtrar() {
  const texto = normalizar(inputBusqueda?.value || '');
  const resultados = productos.filter((item) => {
    const coincideCategoria =
      categoriaActual === 'todas' || normalizar(item.categoria) === normalizar(categoriaActual);
    const coincideTexto =
      !texto || normalizar(item.nombre).includes(texto) || normalizar(item.descripcion).includes(texto);
    return coincideCategoria && coincideTexto;
  });

  if (resultados.length === 0) {
    contenedorTarjetas.innerHTML =
      '<p class="col-span-full text-center text-lg opacity-75 py-12">No se encontraron productos en esta sección.</p>';
    return;
  }

  contenedorTarjetas.innerHTML = resultados.map(crearTarjetaAdminHtml).join('');
}

async function cargarDatos() {
  try {
    [secciones, productos] = await Promise.all([
      obtenerTodasSecciones(),
      obtenerProductos()
    ]);
    renderizarSelectCategorias();
    renderizarFiltros();
    actualizarBarraSeccion();
    filtrar();
  } catch (error) {
    console.error(error);
    mostrarMensaje(error.message || 'No se pudo cargar el panel.', true);
  }
}

contenedorFiltros.addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-categoria]');
  if (!boton) return;
  categoriaActual = boton.dataset.categoria;
  renderizarFiltros();
  actualizarBarraSeccion();
  seleccionarCategoriaActualEnNuevoProducto();
  filtrar();
  if (!mqDesktop.matches) cerrarFiltros(false);
});

function inicializarControlesAdmin() {
  panelSeccion = document.querySelector('#panel-nueva-seccion');
  panelProducto = document.querySelector('#panel-nuevo-producto');
  selectCategoria = document.querySelector('#prod-categoria');
  previewNuevaFoto = document.querySelector('#nuevo-prod-preview');
  miniaturasNuevas = document.querySelector('#nuevo-prod-miniaturas');
  contadorFotosNuevas = document.querySelector('#nuevo-prod-contador-fotos');
  inputFotosNuevas = document.querySelector('#nuevo-prod-fotos');

  const selectorIconoNueva = document.querySelector('#selector-icono-nueva-seccion');
  const inputIconoNueva = document.querySelector('#sec-icono');
  iniciarSelectorIconos(selectorIconoNueva, inputIconoNueva, 'coffee');
  iniciarSelectorIconos(selectorIconoEditar, inputEditarSecIcono, 'coffee');

  inputFotosNuevas?.addEventListener('change', () => {
    const archivos = Array.from(inputFotosNuevas.files || []);
    for (const archivo of archivos) {
      if (fotosNuevas.length >= 5) {
        mostrarMensaje('Máximo 5 fotos por producto.', true);
        break;
      }
      fotosNuevas.push({ file: archivo, url: URL.createObjectURL(archivo) });
    }
    inputFotosNuevas.value = '';
    renderizarFotosNuevas();
  });

  miniaturasNuevas?.addEventListener('click', (e) => {
    const btnPrev = e.target.closest('[data-preview-nueva]');
    if (btnPrev) {
      const idx = Number(btnPrev.dataset.previewNueva);
      if (fotosNuevas[idx] && previewNuevaFoto) previewNuevaFoto.src = fotosNuevas[idx].url;
      return;
    }
    const btnQuitar = e.target.closest('[data-quitar-nueva]');
    if (btnQuitar) {
      const idx = Number(btnQuitar.dataset.quitarNueva);
      const [eliminada] = fotosNuevas.splice(idx, 1);
      if (eliminada) URL.revokeObjectURL(eliminada.url);
      renderizarFotosNuevas();
    }
  });

  document.querySelector('#btn-toggle-seccion')?.addEventListener('click', () => {
    panelSeccion?.classList.toggle('hidden');
    panelProducto?.classList.add('hidden');
  });

  document.querySelector('#btn-toggle-producto')?.addEventListener('click', () => {
    const seVaAAbrir = panelProducto?.classList.contains('hidden');
    panelProducto?.classList.toggle('hidden');
    panelSeccion?.classList.add('hidden');
    if (seVaAAbrir) {
      seleccionarCategoriaActualEnNuevoProducto();
    }
  });

  function limpiarFormularioNuevaSeccion() {
    const form = document.querySelector('#form-nueva-seccion');
    if (form) {
      form.nombre.value = '';
      form.descripcion.value = '';
    }
    renderizarSelectorIconos(selectorIconoNueva, inputIconoNueva, 'coffee');
  }

  function limpiarFormularioNuevoProducto() {
    const form = document.querySelector('#form-nuevo-producto');
    if (form) {
      form.nombre.value = '';
      form.precio.value = '';
      form.unidad_medida.value = '';
      form.disponibles.value = '';
      form.descripcion.value = '';
      form.descripcion_larga.value = '';
      seleccionarCategoriaActualEnNuevoProducto();
    }
    for (const item of fotosNuevas) {
      URL.revokeObjectURL(item.url);
    }
    fotosNuevas = [];
    renderizarFotosNuevas();
  }

  document.querySelector('#btn-reset-nueva-seccion')?.addEventListener('click', limpiarFormularioNuevaSeccion);
  document.querySelector('#btn-cancelar-nueva-seccion')?.addEventListener('click', () => {
    limpiarFormularioNuevaSeccion();
    panelSeccion?.classList.add('hidden');
  });

  document.querySelector('#btn-reset-nuevo-producto')?.addEventListener('click', limpiarFormularioNuevoProducto);
  document.querySelector('#btn-cancelar-nuevo-producto')?.addEventListener('click', () => {
    limpiarFormularioNuevoProducto();
    panelProducto?.classList.add('hidden');
  });

  document.querySelector('#form-nueva-seccion')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnSubmit = e.target.querySelector('button[type="submit"]');
    const textoOrig = btnSubmit ? btnSubmit.textContent : '';
    const datos = Object.fromEntries(new FormData(e.target));
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Guardando...';
    }
    try {
      await crearSeccion({
        nombre: (datos.nombre || '').trim(),
        descripcion: (datos.descripcion || '').trim(),
        icono: normalizarIconoLucide(datos.icono)
      });
      e.target.reset();
      renderizarSelectorIconos(selectorIconoNueva, inputIconoNueva, 'coffee');
      panelSeccion?.classList.add('hidden');
      mostrarMensaje('Sección creada correctamente.');
      await cargarDatos();
    } catch (error) {
      mostrarMensaje(error.message, true);
    } finally {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = textoOrig;
      }
    }
  });

  document.querySelector('#form-nuevo-producto')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnSubmit = e.target.querySelector('button[type="submit"]');
    const textoOrig = btnSubmit ? btnSubmit.textContent : '';
    const datos = Object.fromEntries(new FormData(e.target));
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Creando...';
    }
    try {
      const creado = await crearProducto({
        nombre: (datos.nombre || '').trim(),
        categoria: datos.categoria,
        precio: Number(datos.precio),
        unidad_medida: (datos.unidad_medida || 'c/u').trim(),
        disponibles: Number(datos.disponibles || 0),
        descripcion: (datos.descripcion || '').trim(),
        descripcion_larga: (datos.descripcion_larga || '').trim(),
        imagen: 'placeholder.png'
      });

      if (fotosNuevas.length > 0) {
        const detalle = await obtenerProductoPorId(creado.id);
        const primeraImgId = detalle?.imagenes_detalle?.[0]?.id;
        if (primeraImgId) {
          await eliminarImagenProducto(primeraImgId);
        }
        for (const item of fotosNuevas) {
          await subirImagenProducto(creado.id, item.file);
          URL.revokeObjectURL(item.url);
        }
        fotosNuevas = [];
        renderizarFotosNuevas();
      }

      e.target.reset();
      panelProducto?.classList.add('hidden');
      mostrarMensaje('Producto creado correctamente.');
      await cargarDatos();
    } catch (error) {
      mostrarMensaje(error.message, true);
    } finally {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = textoOrig;
      }
    }
  });

  document.querySelector('#btn-editar-seccion')?.addEventListener('click', () => {
    const id = Number(barraSeccion.dataset.seccionId);
    const sec = secciones.find((s) => s.id === id);
    if (!sec || !formEditarSeccion) return;
    inputEditarSecNombre.value = sec.nombre || '';
    inputEditarSecDesc.value = sec.descripcion || '';
    renderizarSelectorIconos(selectorIconoEditar, inputEditarSecIcono, sec.icono || 'coffee');
    formEditarSeccion.classList.toggle('hidden');
    if (!formEditarSeccion.classList.contains('hidden')) {
      inputEditarSecNombre.focus();
    }
  });

  document.querySelector('#btn-reset-editar-seccion')?.addEventListener('click', () => {
    if (inputEditarSecNombre) inputEditarSecNombre.value = '';
    if (inputEditarSecDesc) inputEditarSecDesc.value = '';
    renderizarSelectorIconos(selectorIconoEditar, inputEditarSecIcono, 'coffee');
  });

  document.querySelector('#btn-cancelar-edicion-seccion')?.addEventListener('click', () => {
    formEditarSeccion?.classList.add('hidden');
  });

  formEditarSeccion?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = Number(barraSeccion.dataset.seccionId);
    const nuevoNombre = (inputEditarSecNombre?.value || '').trim();
    const nuevaDesc = (inputEditarSecDesc?.value || '').trim();
    const nuevoIcono = normalizarIconoLucide(inputEditarSecIcono?.value);
    if (!nuevoNombre) {
      mostrarMensaje('El nombre de la sección no puede estar vacío.', true);
      return;
    }
    const btnGuardar = document.querySelector('#btn-guardar-edicion-seccion');
    const textoOrig = btnGuardar ? btnGuardar.textContent : '';
    if (btnGuardar) {
      btnGuardar.disabled = true;
      btnGuardar.textContent = 'Guardando...';
    }
    try {
      await actualizarSeccion(id, { nombre: nuevoNombre, descripcion: nuevaDesc, icono: nuevoIcono });
      categoriaActual = nuevoNombre;
      formEditarSeccion.classList.add('hidden');
      mostrarMensaje('Sección actualizada correctamente.');
      await cargarDatos();
    } catch (error) {
      mostrarMensaje(error.message, true);
    } finally {
      if (btnGuardar) {
        btnGuardar.disabled = false;
        btnGuardar.textContent = textoOrig;
      }
    }
  });

  document.querySelector('#btn-eliminar-seccion')?.addEventListener('click', async () => {
    const id = Number(barraSeccion.dataset.seccionId);
    if (!confirm('¿Seguro que deseas eliminar esta sección?')) return;
    try {
      await eliminarSeccion(id);
      categoriaActual = 'todas';
      mostrarMensaje('Sección eliminada.');
      await cargarDatos();
    } catch (error) {
      mostrarMensaje(error.message, true);
    }
  });
}

if (inputBusqueda) {
  const params = new URLSearchParams(window.location.search);
  if (params.get('buscar')) {
    inputBusqueda.value = params.get('buscar');
  }
  inputBusqueda.addEventListener('input', filtrar);
}

async function iniciarPanel() {
  if (esAdmin) {
    const titulo = document.querySelector('#main h1');
    const subtitulo = titulo?.nextElementSibling;
    if (titulo) titulo.textContent = 'Productos y Secciones';
    if (subtitulo) subtitulo.textContent = 'Haz clic en cualquier producto para editarlo.';
    document.title = 'Panel Admin - 40-20 Café';

    try {
      const fragmentos = await obtenerPanelAdminHtml();
      if (accionesAdminBox) accionesAdminBox.innerHTML = fragmentos.botonesAccion || '';
      if (panelesCreacionBox) panelesCreacionBox.innerHTML = fragmentos.panelesCreacion || '';
      if (accionesSeccionBox) accionesSeccionBox.innerHTML = fragmentos.botonesSeccion || '';
      inicializarControlesAdmin();
    } catch (error) {
      console.error(error);
    }
  } else {
    document.title = 'Productos - 40-20 Café';
  }

  await cargarDatos();
}

iniciarPanel();
