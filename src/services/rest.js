import { crearClienteApi, ErrorHttp, solicitarApi } from './api';
import {
  adaptarAuth, adaptarCatalogo, adaptarComuna, adaptarConfirmacion, adaptarLista, adaptarMetodoEnvio,
  adaptarProducto, adaptarUsuario, adaptarVenta, adaptarVentaRegistrada, idEntrada,
  prepararLogin, prepararProducto, prepararRegistro, prepararVenta,
} from './adaptadores';

function origenDe(urlBase) {
  const base = urlBase?.trim();
  if (!base) return undefined;
  try {
    return new URL(base, globalThis.location?.href).origin;
  } catch {
    return undefined;
  }
}

export function crearServiciosRest({
  urlBase,
  solicitar = urlBase === undefined ? solicitarApi : crearClienteApi(urlBase),
  solicitarRestringido,
} = {}) {
  const origenImagenes = origenDe(urlBase ?? import.meta.env.VITE_API_URL);
  const producto = (datos) => adaptarProducto(datos, origenImagenes);
  const venta = (datos) => adaptarVenta(datos, origenImagenes);

  function enviar(transportar, ruta, method, opciones, json) {
    return transportar(ruta, { ...opciones, method, json, body: undefined });
  }

  async function listar(ruta, adaptar, opciones, transportar = solicitar) {
    return adaptarLista(await enviar(transportar, ruta, 'GET', opciones), adaptar);
  }

  function catalogo(ruta, campoId, opciones, transportar) {
    return listar(ruta, (datos) => adaptarCatalogo(datos, campoId), opciones, transportar);
  }

  const restringido = solicitarRestringido ?? (async () => {
    throw new Error('Operación pendiente de un backend con autenticación y autorización.');
  });

  return {
    origenImagenes,
    productos: {
      listar: (opciones) => listar('productos', producto, opciones),
      obtener: async (id, opciones) => {
        return producto(await enviar(solicitar, `productos/${idEntrada(id)}`, 'GET', opciones));
      },
      porCategoria: async (id, opciones) => listar(`productos/categoria/${idEntrada(id)}`, producto, opciones),
      porEquipo: async (id, opciones) => listar(`productos/equipo/${idEntrada(id)}`, producto, opciones),
      crear: async (datos, opciones) => {
        const respuesta = await enviar(restringido, 'productos', 'POST', opciones, prepararProducto(datos));
        return adaptarConfirmacion(respuesta, 'idProducto');
      },
      actualizar: async (id, datos, opciones) => {
        const ruta = `productos/${idEntrada(id)}`;
        const respuesta = await enviar(restringido, ruta, 'PUT', opciones, prepararProducto(datos));
        return adaptarConfirmacion(respuesta, 'idProducto');
      },
      eliminar: async (id, opciones) => enviar(restringido, `productos/${idEntrada(id)}`, 'DELETE', opciones),
    },
    usuarios: {
      listar: (opciones) => listar('usuarios', adaptarUsuario, opciones, restringido),
      obtener: async (id, opciones) => {
        return adaptarUsuario(await enviar(restringido, `usuarios/${idEntrada(id)}`, 'GET', opciones));
      },
      registrar: async (datos, opciones) => {
        const respuesta = await enviar(solicitar, 'usuarios/registro', 'POST', opciones, prepararRegistro(datos));
        return adaptarConfirmacion(respuesta, 'idUsuario');
      },
      login: async (datos, opciones) => {
        const respuesta = await enviar(solicitar, 'usuarios/login', 'POST', opciones, prepararLogin(datos));
        // El Optional vacío del controlador se serializa sin AuthResponse.
        if (respuesta === null) throw new ErrorHttp(401, null);
        return adaptarAuth(respuesta);
      },
    },
    catalogos: {
      categorias: (opciones) => catalogo('catalogos/categorias', 'idCategoria', opciones),
      equipos: (opciones) => catalogo('catalogos/equipos', 'idEquipo', opciones),
      roles: (opciones) => catalogo('ubicaciones/roles', 'idRol', opciones),
      regiones: (opciones) => catalogo('ubicaciones/regiones', 'idRegion', opciones),
      comunas: async (idRegion, opciones) => {
        return listar(`ubicaciones/regiones/${idEntrada(idRegion)}/comunas`, adaptarComuna, opciones);
      },
      estados: (opciones) => catalogo('ventas/catalogos/estados', 'idEstado', opciones, restringido),
      metodosEnvio: (opciones) => listar('ventas/catalogos/metodos-envio', adaptarMetodoEnvio, opciones, restringido),
      metodosPago: (opciones) => catalogo('ventas/catalogos/metodos-pago', 'idMetodoPago', opciones, restringido),
    },
    ventas: {
      listar: (opciones) => listar('ventas', venta, opciones, restringido),
      porUsuario: async (idUsuario, opciones) => listar(`ventas/usuario/${idEntrada(idUsuario)}`, venta, opciones, restringido),
      registrar: async (datos, opciones) => {
        const respuesta = await enviar(restringido, 'ventas', 'POST', opciones, prepararVenta(datos));
        return adaptarVentaRegistrada(respuesta);
      },
    },
  };
}
