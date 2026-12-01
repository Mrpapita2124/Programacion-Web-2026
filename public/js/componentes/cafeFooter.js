class CafeFooter extends HTMLElement {
  connectedCallback() {
    const base = this.getAttribute('base') || '..';
    this.style.display = 'block';
    this.style.width = '100%';

    this.innerHTML = `
      <footer class="footer w-full py-10 px-4 sm:px-8 mt-12 border-t">
        <div
          class="max-w-6xl mx-auto flex flex-col sm:flex-row justify-around items-center sm:items-start gap-8 text-center sm:text-left">
          <div>
            <h3 class="text-lg sm:text-xl font-bold mb-3 tracking-wide">Sobre Nosotros</h3>
            <ul class="flex flex-col gap-2 text-sm sm:text-base font-semibold">
              <li>
                <a href="${base}/pages/trabaja_con_nosotros.html"
                  class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                  Trabaja con nosotros
                </a>
              </li>
              <li>
                <a href="${base}/pages/ubicaciones.html"
                  class="opacity-80 hover:opacity-100 hover:text-[var(--selecionado)] transition">
                  Ubicaciones
                </a>
              </li>
            </ul>
          </div>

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
          class="footer-leyenda mt-8 pt-6 border-t text-center text-xs sm:text-sm opacity-85 leading-relaxed max-w-4xl mx-auto">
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
