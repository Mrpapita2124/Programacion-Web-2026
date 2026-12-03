import { validarCorreo, validarContraseña } from '../core/validaciones.js?v=2';
import '../componentes/cafeTemaBoton.js';
import { iniciarSesion } from '../core/api.js?v=13';
import { guardarSesion, obtenerSesion } from '../core/sesion.js';

function destinoPorRol(rol) {
          if (rol === 'admin') return '../admin/admin.html';
          if (rol === 'empleado') return '../admin/adminPedidos.html';
          return '../tienda/productos.html';
}

const sesionActiva = obtenerSesion();
if (sesionActiva && sesionActiva.id) {
          window.location.href = destinoPorRol(sesionActiva.rol);
}

const avisoBox = document.querySelector('#login-aviso');
if (avisoBox && new URLSearchParams(window.location.search).get('registrado') === '1') {
          avisoBox.textContent = '¡Cuenta creada correctamente! Ahora inicia sesión.';
          avisoBox.classList.remove('hidden');
          avisoBox.style.color = 'var(--selecionado)';
}

const formulario = document.querySelector('.formulario');

if (formulario) {
          const btnSubmit = formulario.querySelector('button[type="submit"]');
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
                              const textoOriginal = btnSubmit ? btnSubmit.textContent : '';
                              if (btnSubmit) {
                                        btnSubmit.disabled = true;
                                        btnSubmit.textContent = 'Ingresando...';
                              }
                              try {
                                        const usuario = await iniciarSesion({ email, password });
                                        guardarSesion(usuario);
                                        window.location.href = destinoPorRol(usuario.rol);
                              } catch (error) {
                                        const spanPassword = formulario.querySelector('[data-error-para="password"]');
                                        if (spanPassword) {
                                                  spanPassword.textContent = error.message || 'No se pudo iniciar sesión.';
                                        }
                                        if (btnSubmit) {
                                                  btnSubmit.disabled = false;
                                                  btnSubmit.textContent = textoOriginal;
                                        }
                              }
                    }
          });
}
