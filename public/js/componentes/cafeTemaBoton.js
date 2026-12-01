class CafeTema extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <button
        class="fixed bottom-6 right-0 z-50 backdrop-blur-md text-3xl sm:text-4xl font-bold py-4 px-3.5 sm:py-5 sm:px-4 rounded-l-2xl shadow-xl transition-all duration-300 hover:scale-105"
        id="theme-toggle" aria-label="Cambiar modo claro/oscuro">☀️
      </button>
    `;

    const themeButton = this.querySelector('#theme-toggle');
    const savedTheme = localStorage.getItem('userPreferences');

    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.body.classList.add('dark');
      themeButton.innerHTML = '🌙';
    } else {
      document.body.classList.remove('dark');
      themeButton.innerHTML = '☀️';
    }

    themeButton.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('dark');
      themeButton.innerHTML = isDark ? '🌙' : '☀️';
      localStorage.setItem('userPreferences', isDark ? 'dark' : 'light');
    });
  }
}

if (!customElements.get('cafe-tema')) {
  customElements.define('cafe-tema', CafeTema);
}
