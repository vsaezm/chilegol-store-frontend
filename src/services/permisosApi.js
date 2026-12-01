import { permisosDe } from '../data/permisos';

export function autorizaPeticionPrivada(identidad, ruta, { method = 'GET', json } = {}) {
  const permisos = permisosDe(identidad.rol);
  if (method === 'GET') {
    if (ruta === 'ventas') return Boolean(permisos.ordenes);
    if (/^usuarios(?:\/\d+)?$/.test(ruta)) return Boolean(permisos.usuarios);
    if (/^ventas\/catalogos\/(estados|metodos-envio|metodos-pago)$/.test(ruta)) {
      return Boolean(permisos.comprasPropias);
    }
    return Boolean(permisos.comprasPropias && ruta === `ventas/usuario/${identidad.id}`);
  }
  if (method === 'POST' && ruta === 'ventas') {
    return Boolean(permisos.comprasPropias && json?.usuario?.idUsuario === identidad.id &&
      identidad.idDirecciones.includes(json?.direccion?.idDireccion));
  }
  return Boolean(permisos.gestionarProductos && (
    (method === 'POST' && ruta === 'productos') ||
    (['PUT', 'DELETE'].includes(method) && /^productos\/\d+$/.test(ruta))
  ));
}
