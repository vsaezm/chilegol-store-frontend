import { nombreDeRol } from '../data/permisos';
import { ErrorHttp } from './api';
import { autorizaPeticionPrivada } from './permisosApi';

export class ErrorSesion extends Error {
  constructor(motivo) {
    super('La sesión fue rechazada.');
    this.motivo = motivo;
  }
}

function idValido(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function identidadVerificada(datos) {
  if (!idValido(datos?.id) || typeof datos.nombre !== 'string' || !datos.nombre.trim()) {
    throw new ErrorSesion('invalida');
  }
  const idDirecciones = Array.isArray(datos.idDirecciones) ? datos.idDirecciones.filter(idValido) : [];
  const identidad = { id: datos.id, nombre: datos.nombre.trim(), rol: nombreDeRol(datos.rol), idDirecciones: Object.freeze(idDirecciones) };
  if (Array.isArray(datos.direcciones)) {
    identidad.direcciones = Object.freeze(datos.direcciones.filter(({ id }) => idDirecciones.includes(id))
      .map(({ id, calle, numero }) => Object.freeze({ id, calle, numero })));
  }
  return Object.freeze(identidad);
}

function rechazoDeSesion(error) {
  if (!(error instanceof ErrorSesion)) return null;
  if (error.motivo === 'expirada') return 'expirada';
  if (error.motivo === 'revocada' || error.motivo === 'invalida') return 'invalida';
  return null;
}

function estadoDeFallo(error, accion) {
  const rechazo = rechazoDeSesion(error);
  if (rechazo) return accion === 'cerrar' ? 'sinSesion' : rechazo;
  if (error instanceof ErrorHttp && error.status === 401) return accion === 'iniciar' ? 'credencialesInvalidas' : 'sinSesion';
  return error instanceof ErrorHttp && error.status === 403 ? 'denegada' : 'error';
}

export function crearSesionApi(servicio) {
  let actual = { estado: servicio ? 'comprobando' : 'bloqueada', identidad: null };
  let transicion = null;
  let temporizador;
  let solicitudes = new AbortController();
  const suscriptores = new Set();

  function publicar(estado, identidad = null, accion = null) {
    actual = { estado, identidad, accion };
    for (const actualizar of suscriptores) actualizar();
  }

  function cancelarSolicitudes() {
    solicitudes.abort();
    solicitudes = new AbortController();
  }

  function invalidar(estado) {
    clearTimeout(temporizador);
    servicio.descartar?.();
    cancelarSolicitudes();
    publicar(estado);
  }

  function programarExpiracion(expiraEn) {
    if (!Number.isSafeInteger(expiraEn)) return;
    const restante = expiraEn - Date.now();
    if (restante <= 0) invalidar('expirada');
    else temporizador = setTimeout(() => programarExpiracion(expiraEn), Math.min(restante, 2147483647));
  }

  async function ejecutar(accion, espera, credenciales) {
    if (!servicio || transicion) return false;
    const operacion = new AbortController();
    transicion = operacion;
    const { signal } = operacion;
    clearTimeout(temporizador);
    cancelarSolicitudes();
    publicar(espera, null, accion);

    try {
      const datos = accion === 'iniciar' ? await servicio.iniciar(credenciales, { signal }) : await servicio[accion]({ signal });
      if (signal.aborted) return false;
      if (accion === 'cerrar' || (accion === 'restaurar' && datos === null)) publicar('sinSesion');
      else {
        publicar('autenticada', identidadVerificada(datos));
        programarExpiracion(datos.expiraEn);
      }
      return true;
    } catch (error) {
      if (signal.aborted) return false;
      if (rechazoDeSesion(error)) servicio.descartar?.();
      publicar(estadoDeFallo(error, accion), null, accion);
      return actual.estado === 'sinSesion' && accion === 'cerrar';
    } finally {
      if (transicion === operacion) transicion = null;
    }
  }

  function proteger(transportar) {
    return async (ruta, opciones = {}) => {
      if (actual.estado !== 'autenticada') throw new ErrorHttp(401, null);
      if (!autorizaPeticionPrivada(actual.identidad, ruta, opciones)) throw new ErrorHttp(403, null);
      const signal = opciones.signal ? AbortSignal.any([solicitudes.signal, opciones.signal]) : solicitudes.signal;
      signal.throwIfAborted();

      try {
        const resultado = await transportar(ruta, { ...opciones, signal });
        signal.throwIfAborted();
        return resultado;
      } catch (error) {
        signal.throwIfAborted();
        const rechazo = rechazoDeSesion(error);
        if (rechazo || (error instanceof ErrorHttp && error.status === 401)) {
          invalidar(rechazo ?? 'invalida');
        }
        throw error;
      }
    };
  }

  return {
    leer: () => actual,
    suscribir(actualizar) {
      suscriptores.add(actualizar);
      return () => suscriptores.delete(actualizar);
    },
    restaurar: () => ejecutar('restaurar', 'comprobando'),
    iniciar: (credenciales) => ejecutar('iniciar', 'autenticando', credenciales),
    cerrar: () => ejecutar('cerrar', 'cerrando'),
    proteger,
    cancelar() {
      clearTimeout(temporizador);
      transicion?.abort();
      transicion = null;
      cancelarSolicitudes();
      publicar(servicio ? 'comprobando' : 'bloqueada');
    },
  };
}
