import { nombreDeRol } from '../data/permisos';
import { adaptarUsuario } from './adaptadores';
import { crearClienteApi, ErrorHttp } from './api';
import { crearServiciosRest } from './rest';
import { ErrorSesion } from './sesionApi';

function leerClaims(token) {
  let claims;
  try {
    const partes = token.split('.');
    if (partes.length !== 3 || partes.some((parte) => !/^[\w-]+$/.test(parte))) throw new Error();
    const bytes = atob(partes[1].replaceAll('-', '+').replaceAll('_', '/'));
    claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(bytes, (byte) => byte.charCodeAt(0))));
  } catch {
    throw new ErrorSesion('invalida');
  }
  if (!Number.isSafeInteger(claims?.exp * 1000) || typeof claims.exp !== 'number' ||
      !Number.isSafeInteger(claims?.idUsuario) || claims.idUsuario < 1 ||
      typeof claims.sub !== 'string' || !claims.sub || !nombreDeRol(claims.rol)) {
    throw new ErrorSesion('invalida');
  }
  if (claims.exp * 1000 <= Date.now()) throw new ErrorSesion('expirada');
  return claims;
}

export function crearProveedorJwt({ urlBase = import.meta.env.VITE_API_URL, storage } = {}) {
  const solicitar = crearClienteApi(urlBase);
  const { usuarios } = crearServiciosRest({ urlBase, solicitar });
  const clave = `cgs_jwt:${urlBase?.trim().replace(/\/+$/, '') ?? ''}`;
  let tokenActivo = null;

  function guardarToken(token) {
    tokenActivo = token;
    try {
      const sesion = storage ?? globalThis.sessionStorage;
      if (token) sesion.setItem(clave, token);
      else sesion.removeItem(clave);
    } catch {
      // Si el navegador bloquea el almacenamiento, la sesión dura hasta recargar.
    }
  }

  function leerToken() {
    try {
      return (storage ?? globalThis.sessionStorage).getItem(clave);
    } catch {
      return null;
    }
  }

  const descartar = () => guardarToken(null);

  function enviarBearer(token, ruta, opciones) {
    const headers = new Headers(opciones.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return solicitar(ruta, { ...opciones, headers, credentials: 'omit', redirect: 'error' });
  }

  async function comprobarPerfil(token, claims, signal) {
    let datos;
    try {
      datos = await enviarBearer(token, `usuarios/${claims.idUsuario}`, { method: 'GET', signal });
    } catch (error) {
      signal.throwIfAborted();
      if (error instanceof ErrorHttp && [401, 403, 404].includes(error.status)) {
        throw new ErrorSesion('invalida');
      }
      throw error;
    }
    signal.throwIfAborted();
    const perfil = adaptarUsuario(datos);
    if (perfil.id !== claims.idUsuario || perfil.correo !== claims.sub || perfil.rol.nombre !== claims.rol) {
      throw new ErrorSesion('invalida');
    }
    const expiraEn = claims.exp * 1000;
    if (expiraEn <= Date.now()) throw new ErrorSesion('expirada');
    return {
      id: perfil.id, nombre: perfil.nombre, rol: perfil.rol.nombre, expiraEn,
      idDirecciones: perfil.direcciones.map(({ id }) => id),
      direcciones: perfil.direcciones.map(({ id, calle, numero }) => ({ id, calle, numero })),
    };
  }

  return {
    async iniciar(credenciales, { signal }) {
      guardarToken(null);
      const auth = await usuarios.login(credenciales, { signal });
      signal.throwIfAborted();
      const claims = leerClaims(auth.token);
      if (auth.id !== claims.idUsuario || auth.correo !== claims.sub || auth.rol !== claims.rol) {
        throw new ErrorSesion('invalida');
      }
      const perfil = await comprobarPerfil(auth.token, claims, signal);
      signal.throwIfAborted();
      guardarToken(auth.token);
      return perfil;
    },
    async restaurar({ signal }) {
      const token = leerToken();
      if (!token) return null;
      const perfil = await comprobarPerfil(token, leerClaims(token), signal);
      signal.throwIfAborted();
      tokenActivo = token;
      return perfil;
    },
    cerrar: descartar,
    descartar,
    async solicitar(ruta, opciones) {
      if (!tokenActivo) throw new ErrorSesion('invalida');
      leerClaims(tokenActivo);
      return enviarBearer(tokenActivo, ruta, opciones);
    },
  };
}
