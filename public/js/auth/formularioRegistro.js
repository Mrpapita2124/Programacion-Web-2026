import {
          validarNombre,
          validarCorreo,
          validarContraseña,
          validarTelefono,
          validarEstado,
          validarTerminos
} from '../core/validaciones.js?v=2';
import '../componentes/cafeTemaBoton.js';
import { registrarUsuario } from '../core/api.js?v=13';

const formulario = document.querySelector('.formulario');

if (formulario) {
          const btnSubmit = formulario.querySelector('button[type="submit"]');
          formulario.addEventListener('submit', async (evento) => {
                    evento.preventDefault();

                    const datos = Object.fromEntries(
                              new FormData(formulario)
                    );

                    const nombreValido = validarNombre((datos.nombre ?? '').trim(), 'nombre');
                    const apellidosValidos = validarNombre((datos.apellidos ?? '').trim(), 'apellidos');
                    const emailValido = validarCorreo((datos.email ?? '').trim(), 'email');
                    const passwordValido = validarContraseña(datos.password ?? '', 'password');
                    const estadoValido = validarEstado(datos.estado ?? '', 'estado');
                    const telefonoValido = validarTelefono((datos.telefono ?? '').trim(), 'telefono');
                    const terminosValidos = validarTerminos(Boolean(datos.terminos), 'terminos');

                    if (nombreValido && apellidosValidos && emailValido && passwordValido && estadoValido && telefonoValido && terminosValidos) {
                              const textoOriginal = btnSubmit ? btnSubmit.textContent : '';
                              if (btnSubmit) {
                                        btnSubmit.disabled = true;
                                        btnSubmit.textContent = 'Creando cuenta...';
                              }
                              try {
                                        await registrarUsuario({
                                                  nombre: (datos.nombre ?? '').trim(),
                                                  apellidos: (datos.apellidos ?? '').trim(),
                                                  email: (datos.email ?? '').trim(),
                                                  password: datos.password ?? '',
                                                  estado: datos.estado ?? '',
                                                  telefono: (datos.telefono ?? '').trim(),
                                                  terminos: Boolean(datos.terminos),
                                                  notificaciones: Boolean(datos.notificaciones)
                                        });
                                        window.location.href = 'formularioInicioSesion.html?registrado=1';
                              } catch (error) {
                                        const spanEmail = formulario.querySelector('[data-error-para="email"]');
                                        if (spanEmail) {
                                                  spanEmail.textContent = error.message || 'No se pudo completar el registro.';
                                        }
                                        if (btnSubmit) {
                                                  btnSubmit.disabled = false;
                                                  btnSubmit.textContent = textoOriginal;
                                        }
                              }
                    }
          });
}
