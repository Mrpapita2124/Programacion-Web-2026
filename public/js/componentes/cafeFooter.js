import { obtenerSesion, esStaff } from '../core/sesion.js?v=2';

class CafeFooter extends HTMLElement {
  connectedCallback() {
    const base = this.getAttribute('base') || '../..';
    const sesion = obtenerSesion();
    const staff = esStaff(sesion);

    this.style.display = 'block';
    this.style.width = '100%';

    const columnaNavegacion = staff
      ? `
        <div>
          <h3 class="text-lg sm:text-xl font-bold mb-3 tracking-wide">Panel Operativo</h3>
          <ul class="flex flex-col gap-2 text-sm sm:text-base font-semibold">
            <li>
              <a href="${base}/pages/admin/admin.html"
                class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                ${sesion.rol === 'admin' ? 'Productos y Secciones' : 'Productos'}
              </a>
            </li>
            ${sesion.rol === 'admin' ? `
              <li>
                <a href="${base}/pages/admin/adminPromociones.html"
                  class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                  Promociones
                </a>
              </li>
              <li>
                <a href="${base}/pages/admin/adminUbicaciones.html"
                  class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                  Ubicaciones
                </a>
              </li>
            ` : ''}
            <li>
              <a href="${base}/pages/admin/adminPedidos.html"
                class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                Pedidos
              </a>
            </li>
          </ul>
        </div>
      `
      : `
        <div>
          <h3 class="text-lg sm:text-xl font-bold mb-3 tracking-wide">Sobre Nosotros</h3>
          <ul class="flex flex-col gap-2 text-sm sm:text-base font-semibold">
            <li>
              <a href="${base}/pages/tienda/busqueda.html"
                class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                Nuestro menú
              </a>
            </li>
            <li>
              <a href="${base}/pages/tienda/promociones.html"
                class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                Promociones
              </a>
            </li>
            <li>
              <a href="${base}/pages/tienda/ubicaciones.html"
                class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                Ubicaciones
              </a>
            </li>
          </ul>
        </div>
      `;

    this.innerHTML = `
      <footer class="footer w-full py-10 px-4 sm:px-8 mt-12">
        <div
          class="max-w-6xl xl:max-w-[92%] mx-auto flex flex-col sm:flex-row justify-around items-center sm:items-start gap-8 text-center sm:text-left">
          ${columnaNavegacion}

          <div>
            <h3 class="text-lg sm:text-xl font-bold mb-3 tracking-wide">Atención al Cliente</h3>
            <ul class="flex flex-col gap-2 text-sm sm:text-base font-semibold">
              <li>
                <a href="tel:+526121310955"
                  class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition"
                  title="Número de contacto">
                  Contáctanos
                </a>
              </li>
              <li>
                <a href="mailto:azariascollins20@gmail.com"
                  class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                  Facturas electrónicas
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div
          class="footer-leyenda mt-8 pt-6 text-center text-xs sm:text-sm opacity-85 leading-relaxed max-w-4xl mx-auto">
          <p class="italic">© 2026 40-20 Café. Todos los derechos reservados.</p>
          <p class="font-bold my-1">Jose Carlos Arce Lopez, Irving Adrian Romero Hernandez, Azarias Villanueva Collins</p>
          <p class="text-xs opacity-75">Versión 1.0.1</p>
        </div>
      </footer>
    `;
  }
}

if (!customElements.get('cafe-footer')) {
  customElements.define('cafe-footer', CafeFooter);
}
