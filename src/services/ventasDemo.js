import { crearServiciosRest } from './rest';
import { getProductoPorId } from '../data/products';
import { getUsuarioPorId } from '../data/users';

// Datos ficticios con la estructura de GET /ventas. Este transporte opera en memoria.
const direccion = {
  idDireccion: 1, calle: 'Pasaje de Demostración', numero: '100', detalle: 'Dirección ficticia',
  comuna: { idComuna: 1, nombre: 'Santiago', region: { idRegion: 1, nombre: 'Metropolitana' } },
};
const usuario = {
  idUsuario: 901, nombre: 'Cliente', apellido: 'de ejemplo', correo: 'cliente@example.invalid',
  rol: { idRol: 1, nombre: 'CLIENTE' }, direcciones: [direccion],
};
const producto = {
  idProducto: 1, nombre: 'Camiseta Colo-Colo 2026', precio: 49990, stock: 24,
  categoria: { idCategoria: 1, nombre: 'Camisetas' }, equipo: { idEquipo: 1, nombre: 'Colo-Colo' }, imagenes: [],
};
const metodoPago = { idMetodoPago: 1, nombre: 'Tarjeta' };
const pendiente = { idEstado: 1, nombre: 'Pendiente' };
const metodosEnvio = [
  { idMetodoEnvio: 1, nombre: 'Despacho a domicilio', costo: 2990 },
  { idMetodoEnvio: 2, nombre: 'Retiro en tienda', costo: 0 },
];

const ordenes = [
  {
    idVenta: 501, fecha: '2026-11-28T11:15:00', estado: { idEstado: 1, nombre: 'Pendiente' },
    usuario, direccion, total: 92970, metodoEnvio: { idMetodoEnvio: 1, nombre: 'Despacho a domicilio', costo: 2990 },
    metodoPago, detalles: [{ idDetalle: 1, cantidad: 2, precioUnitario: 44990, producto }],
  },
  {
    idVenta: 502, fecha: '2026-11-27T16:30:00', estado: { idEstado: 2, nombre: 'Entregada' },
    usuario, direccion, total: 49990, metodoEnvio: { idMetodoEnvio: 2, nombre: 'Retiro en tienda', costo: 0 },
    metodoPago, detalles: [{ idDetalle: 2, cantidad: 1, precioUnitario: 49990, producto }],
  },
];

export function compradorDemo(sesion) {
  const cuenta = sesion && getUsuarioPorId(sesion.id);
  if (!cuenta) return null;
  return {
    id: cuenta.id,
    nombre: sesion.nombre,
    direcciones: cuenta.direccion ? [{ id: direccion.idDireccion, calle: cuenta.direccion }] : [],
  };
}

function registrar(json) {
  const cuenta = getUsuarioPorId(json.usuario.idUsuario);
  const envio = metodosEnvio.find((e) => e.idMetodoEnvio === json.metodoEnvio.idMetodoEnvio);
  if (!cuenta?.direccion || json.direccion.idDireccion !== direccion.idDireccion || !envio ||
    json.metodoPago.idMetodoPago !== metodoPago.idMetodoPago || json.estado.idEstado !== pendiente.idEstado) {
    throw new Error('La orden de demostración tiene referencias inválidas.');
  }
  const detalles = json.detalles.map((linea, indice) => {
    const p = getProductoPorId(linea.producto.idProducto);
    if (!p || p.stock < linea.cantidad) throw new Error('Stock insuficiente.');
    return {
      idDetalle: indice + 1, cantidad: linea.cantidad, precioUnitario: p.precio,
      producto: { ...producto, idProducto: p.id, nombre: p.nombre, precio: p.precio, stock: p.stock,
        categoria: { ...producto.categoria, nombre: p.categoria }, equipo: { ...producto.equipo, nombre: p.equipo || 'Sin equipo' } },
    };
  });
  const lugar = { ...direccion, calle: cuenta.direccion, numero: '', detalle: null,
    comuna: { ...direccion.comuna, nombre: cuenta.comuna || direccion.comuna.nombre } };
  const venta = {
    idVenta: Math.max(...ordenes.map((orden) => orden.idVenta)) + 1, fecha: new Date().toISOString(),
    total: detalles.reduce((total, p) => total + p.cantidad * p.precioUnitario, envio.costo),
    usuario: { ...usuario, idUsuario: cuenta.id, nombre: cuenta.nombre, apellido: cuenta.apellidos, direcciones: [lugar] },
    direccion: lugar, estado: pendiente, metodoEnvio: envio, metodoPago, detalles,
  };
  ordenes.unshift(venta);
  return venta;
}

const catalogos = new Map([
  ['ventas/catalogos/estados', [pendiente]],
  ['ventas/catalogos/metodos-envio', metodosEnvio],
  ['ventas/catalogos/metodos-pago', [metodoPago]],
]);

async function solicitarDemo(ruta, { method, signal, json }) {
  signal?.throwIfAborted();
  if (ruta === 'ventas' && method === 'POST') return registrar(json);
  if (ruta === 'ventas' && method === 'GET') return ordenes;
  const historial = /^ventas\/usuario\/(\d+)$/.exec(ruta);
  if (historial && method === 'GET') return ordenes.filter((v) => v.usuario.idUsuario === Number(historial[1]));
  if (method === 'GET' && catalogos.has(ruta)) return catalogos.get(ruta);
  throw new Error('Operación de demostración no disponible.');
}

export const serviciosCompraDemo = crearServiciosRest({ solicitar: solicitarDemo, solicitarRestringido: solicitarDemo });

export const ventasDemo = { listar: serviciosCompraDemo.ventas.listar };
