import { guardar, leer } from '../core/storage.js';
import { crearPedido, obtenerProductos, obtenerPromociones } from '../core/api.js?v=13';
import { estaLogueado, obtenerSesion } from '../core/sesion.js';
import { escaparHtml } from '../core/seguridad.js';

const CLAVE_CARRITO = 'cafeteria_carrito';
const PLACEHOLDER_COMBO_IMG = new URL('../../../api/img/productos/placeholder.png', import.meta.url).href;

function normalizarItemCarrito(item) {
  return {
    tipo: item?.tipo === 'promocion' ? 'promocion' : 'producto',
    id: Number(item?.id || 0),
    cantidad: Number(item?.cantidad || 0)
  };
}

let carrito = leer(CLAVE_CARRITO, []);
if (!Array.isArray(carrito)) {
  carrito = [];
} else {
  carrito = carrito.map(normalizarItemCarrito).filter((i) => i.id > 0 && i.cantidad > 0);
}

let obtenerCatalogo = () => [];
let obtenerListaPromos = null;
let cacheProductosAux = [];
let cachePromosAux = [];
let cargandoProductosAux = false;
let cargandoPromosAux = false;
let productosCargadosOk = false;
let promosCargadasOk = false;
let ui = null;

function guardarCarrito() {
  guardar(CLAVE_CARRITO, carrito);
}

function depurarCarrito(productos, promociones) {
  const prodsListos = (Array.isArray(productos) && productos.length > 0) || productosCargadosOk;
  const promosListos = (Array.isArray(promociones) && promociones.length > 0) || promosCargadasOk;
  if (!prodsListos && !promosListos) return;

  const filtrados = carrito.filter((item) => {
    if (item.tipo === 'promocion') {
      return !promosListos || promociones.some((p) => p.id === item.id);
    }
    return !prodsListos || productos.some((p) => p.id === item.id);
  });

  if (filtrados.length !== carrito.length) {
    carrito = filtrados;
    guardarCarrito();
  }
}

function contarItems() {
  return carrito.reduce((acc, item) => acc + item.cantidad, 0);
}

function listaProductosActual() {
  const ext = obtenerCatalogo ? obtenerCatalogo() : [];
  return Array.isArray(ext) && ext.length > 0 ? ext : cacheProductosAux;
}

function listaPromosActual() {
  const ext = obtenerListaPromos ? obtenerListaPromos() : [];
  return Array.isArray(ext) && ext.length > 0 ? ext : cachePromosAux;
}

function asegurarDatosAuxiliares() {
  const tieneProd = carrito.some((i) => i.tipo === 'producto');
  const tienePromo = carrito.some((i) => i.tipo === 'promocion');

  if (tieneProd && listaProductosActual().length === 0 && !cargandoProductosAux && !productosCargadosOk) {
    cargandoProductosAux = true;
    obtenerProductos()
      .then((datos) => {
        cacheProductosAux = Array.isArray(datos) ? datos : [];
        productosCargadosOk = true;
        renderizarCarrito();
      })
      .catch(() => {})
      .finally(() => {
        cargandoProductosAux = false;
      });
  }

  if (tienePromo && listaPromosActual().length === 0 && !cargandoPromosAux && !promosCargadasOk) {
    cargandoPromosAux = true;
    obtenerPromociones()
      .then((datos) => {
        cachePromosAux = Array.isArray(datos) ? datos : [];
        promosCargadasOk = true;
        renderizarCarrito();
      })
      .catch(() => {})
      .finally(() => {
        cargandoPromosAux = false;
      });
  }
}

function calcularTotal(productos, promociones) {
  return carrito.reduce((acc, item) => {
    if (item.tipo === 'promocion') {
      const promo = promociones.find((p) => p.id === item.id);
      return promo ? acc + Number(promo.precio) * item.cantidad : acc;
    }
    const prod = productos.find((p) => p.id === item.id);
    return prod ? acc + Number(prod.precio) * item.cantidad : acc;
  }, 0);
}

function crearInterfaz() {
  const boton = document.createElement('button');
  boton.id = 'btn-carrito';
  boton.type = 'button';
  boton.setAttribute('aria-label', 'Abrir carrito de compras');
  boton.className = 'estanteria text-[var(--texto)] fixed bottom-28 right-0 z-50 text-xl sm:text-2xl font-bold py-3 px-3.5 rounded-l-2xl shadow-xl transition-all duration-300 hover:scale-105 flex items-center gap-2 cursor-pointer';
  boton.innerHTML = '<span class="precio-badge inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm sm:text-base font-extrabold">🛒 <span id="carrito-contador">0</span></span>';

  const backdrop = document.createElement('div');
  backdrop.id = 'carrito-backdrop';
  backdrop.className = 'hidden fixed inset-0 bg-black/50 z-40';

  const panel = document.createElement('aside');
  panel.id = 'carrito-panel';
  panel.inert = true;
  panel.className = 'aside-panel fixed top-0 right-0 h-screen w-full max-w-md translate-x-full transition-transform duration-300 z-50 shadow-2xl flex flex-col';
  panel.innerHTML = `
    <div class="flex items-center justify-between px-5 py-4">
      <h2 class="text-xl font-bold">Tu Carrito</h2>
      <button type="button" id="btn-cerrar-carrito" class="w-9 h-9 flex items-center justify-center rounded-lg font-bold text-sm hover:opacity-75 transition cursor-pointer" aria-label="Cerrar carrito">✕</button>
    </div>

    <div class="flex-1 overflow-y-auto p-4">
      <div id="carrito-sin-sesion" class="hidden text-center py-12 flex flex-col items-center gap-4">
        <p class="opacity-85 font-semibold">Debes iniciar sesión para usar el carrito.</p>
        <a href="../auth/formularioInicioSesion.html" class="btn-ver-mas px-5 py-2.5 rounded-xl font-bold text-sm">Iniciar sesión</a>
      </div>
      <p id="carrito-vacio" class="text-center opacity-75 py-12">Tu carrito está vacío.</p>
      <ul id="carrito-lista" class="flex flex-col gap-3"></ul>
    </div>

    <div id="carrito-footer" class="p-4 flex flex-col gap-3">
      <div class="flex items-center justify-between text-xl sm:text-2xl font-extrabold">
        <span>Total:</span>
        <span id="carrito-total">$0.00</span>
      </div>

      <form id="form-pedido" class="flex flex-col gap-2.5" novalidate>
        <div>
          <label for="carrito-nombre" class="block text-xs font-bold mb-1">Nombre para el pedido</label>
          <input id="carrito-nombre" type="text" name="nombre" placeholder="Mínimo 3 letras"
            class="input-tema w-full rounded-xl px-3 py-2 text-sm">
          <span class="error-campo text-xs block mt-1" data-error-para="nombre" role="alert"></span>
        </div>
        <div>
          <label for="carrito-notas" class="block text-xs font-bold mb-1">Notas (opcional)</label>
          <input id="carrito-notas" type="text" name="notas" placeholder="Ej. sin azúcar, poco hielo"
            class="input-tema w-full rounded-xl px-3 py-2 text-sm">
        </div>
        <p id="carrito-mensaje" class="text-xs font-semibold hidden" role="status"></p>
        <button type="submit" id="btn-confirmar-pedido"
          class="btn-ver-mas w-full py-2.5 rounded-xl font-bold text-sm sm:text-base transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
          Confirmar pedido
        </button>
      </form>
    </div>
  `;

  document.body.append(boton, backdrop, panel);

  return {
    boton,
    backdrop,
    panel,
    contador: boton.querySelector('#carrito-contador'),
    cerrarBtn: panel.querySelector('#btn-cerrar-carrito'),
    sinSesion: panel.querySelector('#carrito-sin-sesion'),
    vacio: panel.querySelector('#carrito-vacio'),
    lista: panel.querySelector('#carrito-lista'),
    footer: panel.querySelector('#carrito-footer'),
    total: panel.querySelector('#carrito-total'),
    form: panel.querySelector('#form-pedido'),
    submitBtn: panel.querySelector('#btn-confirmar-pedido'),
    mensaje: panel.querySelector('#carrito-mensaje')
  };
}

export function abrirCarrito() {
  if (!ui) return;
  renderizarCarrito();
  ui.panel.inert = false;
  ui.panel.classList.remove('translate-x-full');
  ui.backdrop.classList.remove('hidden');
}

function cerrarPanel(devolverFoco = false) {
  if (!ui) return;
  ui.panel.classList.add('translate-x-full');
  ui.panel.inert = true;
  ui.backdrop.classList.add('hidden');
  if (devolverFoco) ui.boton.focus();
}

function mostrarMensajeCarrito(texto, esError = false) {
  if (!ui) return;
  ui.mensaje.textContent = texto;
  ui.mensaje.classList.remove('hidden');
  ui.mensaje.style.color = esError ? 'var(--error_texto)' : 'var(--selecionado)';
}

export function renderizarCarrito() {
  if (!ui) return;

  const sesion = obtenerSesion();
  const logueado = estaLogueado();

  if (!logueado) {
    ui.contador.textContent = '0';
    ui.lista.innerHTML = '';
    ui.vacio.classList.add('hidden');
    ui.sinSesion.classList.remove('hidden');
    ui.footer.classList.add('hidden');
    return;
  }

  ui.sinSesion.classList.add('hidden');
  ui.footer.classList.remove('hidden');

  const inputNombre = ui.form?.querySelector('input[name="nombre"]');
  if (inputNombre && !inputNombre.value.trim()) {
    inputNombre.value = `${sesion.nombre || ''} ${sesion.apellidos || ''}`.trim();
  }

  asegurarDatosAuxiliares();
  const productos = listaProductosActual();
  const promociones = listaPromosActual();
  depurarCarrito(productos, promociones);
  ui.contador.textContent = String(contarItems());

  const filas = carrito
    .map((item) => {
      if (item.tipo === 'promocion') {
        const promo = promociones.find((p) => p.id === item.id);
        if (!promo) return '';
        const subtotal = (Number(promo.precio) * item.cantidad).toFixed(2);
        const alLimite = promo.disponibles !== undefined && item.cantidad >= promo.disponibles;
        const imgCombo = promo.imagen || promo.productos?.[0]?.imagen || PLACEHOLDER_COMBO_IMG;
        const resumenIncluye = (promo.productos || [])
          .map((pr) => `${pr.cantidad}× ${pr.nombre}`)
          .join(' + ');

        return `
          <li class="mini-tarjeta flex items-start gap-3 p-3 rounded-xl" data-carrito-tipo="promocion" data-carrito-id="${escaparHtml(item.id)}">
            <img src="${escaparHtml(imgCombo)}" alt="${escaparHtml(promo.nombre)}" class="w-14 h-14 object-cover rounded-lg shrink-0">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="categoria-badge text-xs font-extrabold uppercase px-2 py-0.5 rounded-full">Combo</span>
                <span class="font-bold text-base truncate">${escaparHtml(promo.nombre)}</span>
              </div>
              <div class="text-xs opacity-80 line-clamp-2 mt-0.5">${escaparHtml(resumenIncluye)}</div>
              <div class="text-sm opacity-80 mt-0.5">$${escaparHtml(promo.precio)} c/u · Subtotal: $${subtotal}</div>
              <div class="flex items-center gap-2.5 mt-2">
                <button type="button" data-accion="menos" aria-label="Disminuir cantidad" class="w-9 h-9 rounded-lg text-base font-bold hover:opacity-75 flex items-center justify-center cursor-pointer">-</button>
                <span class="text-base font-bold min-w-[20px] text-center">${escaparHtml(item.cantidad)}</span>
                <button type="button" data-accion="mas" aria-label="Aumentar cantidad" ${alLimite ? 'disabled' : ''} class="w-9 h-9 rounded-lg text-base font-bold hover:opacity-75 disabled:opacity-40 flex items-center justify-center cursor-pointer">+</button>
              </div>
            </div>
            <button type="button" data-accion="quitar" class="w-9 h-9 ml-1 flex items-center justify-center rounded-lg text-base font-bold opacity-75 hover:opacity-100 cursor-pointer" aria-label="Quitar promoción">✕</button>
          </li>
        `;
      }

      const prod = productos.find((p) => p.id === item.id);
      if (!prod) return '';
      const subtotal = (Number(prod.precio) * item.cantidad).toFixed(2);
      const alLimite = prod.disponibles !== undefined && item.cantidad >= prod.disponibles;

      return `
        <li class="mini-tarjeta flex items-center gap-3 p-3 rounded-xl" data-carrito-tipo="producto" data-carrito-id="${escaparHtml(item.id)}">
          <img src="${escaparHtml(prod.imagen)}" alt="${escaparHtml(prod.nombre)}" class="w-14 h-14 object-cover rounded-lg shrink-0">
          <div class="min-w-0 flex-1">
            <div class="font-bold text-base truncate">${escaparHtml(prod.nombre)}</div>
            <div class="text-sm opacity-80">$${escaparHtml(prod.precio)} c/u · Subtotal: $${subtotal}</div>
            <div class="flex items-center gap-2.5 mt-2">
              <button type="button" data-accion="menos" aria-label="Disminuir cantidad" class="w-9 h-9 rounded-lg text-base font-bold hover:opacity-75 flex items-center justify-center cursor-pointer">-</button>
              <span class="text-base font-bold min-w-[20px] text-center">${escaparHtml(item.cantidad)}</span>
              <button type="button" data-accion="mas" aria-label="Aumentar cantidad" ${alLimite ? 'disabled' : ''} class="w-9 h-9 rounded-lg text-base font-bold hover:opacity-75 disabled:opacity-40 flex items-center justify-center cursor-pointer">+</button>
            </div>
          </div>
          <button type="button" data-accion="quitar" class="w-9 h-9 ml-1 flex items-center justify-center rounded-lg text-base font-bold opacity-75 hover:opacity-100 cursor-pointer" aria-label="Quitar producto">✕</button>
        </li>
      `;
    })
    .filter(Boolean);

  ui.lista.innerHTML = filas.join('');
  ui.vacio.classList.toggle('hidden', carrito.length > 0);
  ui.total.textContent = `$${calcularTotal(productos, promociones).toFixed(2)}`;
}

export function agregarAlCarrito(id, cantidad = 1) {
  if (!estaLogueado()) {
    abrirCarrito();
    return;
  }
  const productos = listaProductosActual();
  const prod = productos.find((p) => p.id === Number(id));
  if (!prod) return;

  if (prod.disponibles !== undefined && prod.disponibles <= 0) {
    mostrarMensajeCarrito(`"${prod.nombre}" no tiene disponibilidad.`, true);
    abrirCarrito();
    return;
  }

  const existente = carrito.find((item) => item.tipo === 'producto' && item.id === prod.id);
  if (existente) {
    const nueva = existente.cantidad + cantidad;
    existente.cantidad = prod.disponibles !== undefined ? Math.min(nueva, prod.disponibles) : nueva;
  } else {
    carrito.push({ tipo: 'producto', id: prod.id, cantidad });
  }

  guardarCarrito();
  renderizarCarrito();
  abrirCarrito();
}

export function agregarPromocionAlCarrito(id, cantidad = 1) {
  if (!estaLogueado()) {
    abrirCarrito();
    return;
  }
  const promociones = listaPromosActual();
  const promo = promociones.find((p) => p.id === Number(id));
  if (!promo) return;

  if (promo.estado_vigencia && promo.estado_vigencia !== 'vigente') {
    mostrarMensajeCarrito(`"${promo.nombre}" aún no está vigente.`, true);
    abrirCarrito();
    return;
  }

  if (promo.disponibles !== undefined && promo.disponibles <= 0) {
    mostrarMensajeCarrito(`"${promo.nombre}" no tiene existencias suficientes.`, true);
    abrirCarrito();
    return;
  }

  const existente = carrito.find((item) => item.tipo === 'promocion' && item.id === promo.id);
  if (existente) {
    const nueva = existente.cantidad + cantidad;
    existente.cantidad = promo.disponibles !== undefined ? Math.min(nueva, promo.disponibles) : nueva;
  } else {
    carrito.push({ tipo: 'promocion', id: promo.id, cantidad });
  }

  guardarCarrito();
  renderizarCarrito();
  abrirCarrito();
}

function cambiarCantidad(tipo, id, delta) {
  const productos = listaProductosActual();
  const promociones = listaPromosActual();
  const ref = tipo === 'promocion'
    ? promociones.find((p) => p.id === id)
    : productos.find((p) => p.id === id);

  carrito = carrito
    .map((item) => {
      if (item.tipo !== tipo || item.id !== id) return item;
      let nueva = item.cantidad + delta;
      if (ref && ref.disponibles !== undefined && nueva > ref.disponibles) {
        nueva = ref.disponibles;
      }
      return { ...item, cantidad: nueva };
    })
    .filter((item) => item.cantidad > 0);

  guardarCarrito();
  renderizarCarrito();
}

export function iniciarCarrito(obtenerLista, obtenerPromos = null) {
  obtenerCatalogo = obtenerLista || (() => []);
  if (obtenerPromos) {
    obtenerListaPromos = obtenerPromos;
  }

  if (!ui) {
    ui = crearInterfaz();

    ui.boton.addEventListener('click', abrirCarrito);
    ui.cerrarBtn.addEventListener('click', () => cerrarPanel(true));
    ui.backdrop.addEventListener('click', () => cerrarPanel(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !ui.panel.classList.contains('translate-x-full')) {
        cerrarPanel(true);
      }
    });

    ui.lista.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-accion]');
      if (!btn) return;
      const fila = btn.closest('[data-carrito-id]');
      if (!fila) return;
      const id = Number(fila.dataset.carritoId);
      const tipo = fila.dataset.carritoTipo === 'promocion' ? 'promocion' : 'producto';
      const accion = btn.dataset.accion;

      if (accion === 'mas') cambiarCantidad(tipo, id, 1);
      if (accion === 'menos') cambiarCantidad(tipo, id, -1);
      if (accion === 'quitar') {
        carrito = carrito.filter((item) => !(item.tipo === tipo && item.id === id));
        guardarCarrito();
        renderizarCarrito();
      }
    });

    ui.form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorNombre = ui.form.querySelector('[data-error-para="nombre"]');
      errorNombre.textContent = '';
      ui.mensaje.classList.add('hidden');

      const datos = new FormData(ui.form);
      const nombre = String(datos.get('nombre') || '').trim();
      const notas = String(datos.get('notas') || '').trim();

      if (nombre.length < 3) {
        errorNombre.textContent = '⚠ Ingresa tu nombre (mínimo 3 caracteres).';
        return;
      }

      if (carrito.length === 0) {
        mostrarMensajeCarrito('Agrega al menos un producto o combo antes de confirmar.', true);
        return;
      }

      const textoOriginal = ui.submitBtn ? ui.submitBtn.textContent : '';
      if (ui.submitBtn) {
        ui.submitBtn.disabled = true;
        ui.submitBtn.textContent = 'Confirmando...';
      }
      try {
        const sesion = obtenerSesion();
        const pedido = await crearPedido({
          usuario_id: sesion?.id ?? null,
          nombre,
          notas,
          items: carrito
        });
        carrito = [];
        guardarCarrito();
        ui.form.reset();
        renderizarCarrito();
        window.location.href = new URL('../../pages/tienda/compraExitosa.html', import.meta.url).href;
      } catch (error) {
        mostrarMensajeCarrito(error.message || 'No se pudo procesar el pedido.', true);
      } finally {
        if (ui.submitBtn) {
          ui.submitBtn.disabled = false;
          ui.submitBtn.textContent = textoOriginal;
        }
      }
    });
  }

  renderizarCarrito();
}
