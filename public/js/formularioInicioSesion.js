import { validarCorreo, validarContraseña } from './validaciones.js';
import { iniciarBotonTema } from './botonTema.js';
import { iniciarSesion } from './api.js?v=5';
import { guardarSesion } from './sesion.js';

iniciarBotonTema();

const formulario = document.querySelector('.formulario');

if (formulario) {
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const datos = Object.fromEntries(
      new FormData(formulario)
    );

    const email = (datos.email ?? '').trim();
    const password = datos.password ?? '';

    const emailValido = validarCorreo(email, 'email');
    const passwordValido = validarContraseña(password, 'password');

    if (emailValido && passwordValido) {
      try {
        const usuario = await iniciarSesion({ email, password });
        guardarSesion(usuario);
        window.location.href = 'productos.html';
      } catch (error) {
        const spanPassword = formulario.querySelector('[data-error-para="password"]');
        if (spanPassword) {
          spanPassword.textContent = error.message || 'No se pudo iniciar sesión.';
        }
      }
    }
  });
}
