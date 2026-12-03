export const ICONOS_LUCIDE = [
  { clave: 'coffee', etiqueta: 'Café / Calientes' },
  { clave: 'snowflake', etiqueta: 'Bebidas frías' },
  { clave: 'cake-slice', etiqueta: 'Postres / Pastel' },
  { clave: 'cup-soda', etiqueta: 'Vaso / Extras' },
  { clave: 'sandwich', etiqueta: 'Snacks / Sándwich' },
  { clave: 'croissant', etiqueta: 'Panadería' },
  { clave: 'cookie', etiqueta: 'Galletas' },
  { clave: 'ice-cream-cone', etiqueta: 'Helados / Frappé' },
  { clave: 'candy', etiqueta: 'Dulces' },
  { clave: 'apple', etiqueta: 'Fruta / Natural' },
  { clave: 'wine', etiqueta: 'Bebidas especiales' },
  { clave: 'martini', etiqueta: 'Cocteles' },
  { clave: 'beer', etiqueta: 'Cervezas' },
  { clave: 'flame', etiqueta: 'Picante / Especial' },
  { clave: 'sparkles', etiqueta: 'Temporada / Nuevo' },
  { clave: 'utensils', etiqueta: 'Comida' },
  { clave: 'shopping-bag', etiqueta: 'Para llevar' },
  { clave: 'gift', etiqueta: 'Regalos / Combos' },
  { clave: 'star', etiqueta: 'Destacados' },
  { clave: 'tag', etiqueta: 'Otros' }
];

let promesaLucide = null;

export function normalizarIconoLucide(icono) {
  const limpio = String(icono || '').trim().toLowerCase();
  if (!limpio || !/^[a-z0-9-]{1,50}$/.test(limpio)) {
    return 'coffee';
  }
  return limpio;
}

export function asegurarLucide() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    return Promise.resolve(window.lucide);
  }
  if (promesaLucide) return promesaLucide;

  promesaLucide = new Promise((resolve) => {
    const existente = document.querySelector('script[data-lucide-cdn]');
    if (existente) {
      existente.addEventListener('load', () => resolve(window.lucide || null), { once: true });
      existente.addEventListener('error', () => resolve(null), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/lucide@latest';
    script.async = true;
    script.dataset.lucideCdn = '1';
    script.onload = () => resolve(window.lucide || null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return promesaLucide;
}

export async function renderizarIconosLucide(raiz = document, opciones = {}) {
  const lucide = await asegurarLucide();
  if (!lucide || typeof lucide.createIcons !== 'function') return;
  lucide.createIcons({
    root: raiz,
    attrs: {
      width: opciones.width || 28,
      height: opciones.height || 28,
      'stroke-width': opciones.strokeWidth || 2
    }
  });
}

export function renderizarSelectorIconos(contenedor, inputHidden, valorActual = 'coffee') {
  if (!contenedor || !inputHidden) return;
  const seleccionado = normalizarIconoLucide(valorActual);
  inputHidden.value = seleccionado;

  contenedor.innerHTML = ICONOS_LUCIDE.map((ic) => {
    const activo = ic.clave === seleccionado;
    return `
      <button type="button" data-icono-opcion="${ic.clave}" title="${ic.etiqueta}" aria-label="${ic.etiqueta}" aria-pressed="${activo}"
        class="w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer border-2 ${activo ? 'border-[var(--selecionado)] bg-black/15 scale-105' : 'border-transparent hover:bg-black/10 opacity-80 hover:opacity-100'}">
        <i data-lucide="${ic.clave}" class="w-5 h-5" aria-hidden="true"></i>
      </button>
    `;
  }).join('');

  renderizarIconosLucide(contenedor, { width: 20, height: 20 });
}

export function iniciarSelectorIconos(contenedor, inputHidden, valorInicial = 'coffee') {
  if (!contenedor || !inputHidden) return;
  renderizarSelectorIconos(contenedor, inputHidden, valorInicial);

  contenedor.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-icono-opcion]');
    if (!btn) return;
    renderizarSelectorIconos(contenedor, inputHidden, btn.dataset.iconoOpcion);
  });
}
