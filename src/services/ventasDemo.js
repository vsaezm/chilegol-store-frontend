import { crearServiciosRest } from './rest';

// Datos ficticios con la estructura de GET /ventas. Este transporte opera en memoria.
const direccion = {
  idDireccion: 1, calle: 'Pasaje de Demostración', numero: '100', detalle: 'Dirección ficticia',
  comuna: { idComuna: 1, nombre: 'Santiago', region: { idRegion: 1, nombre: 'Metropolitana' } },
};
const usuario = {
  idUsuario: 1, nombre: 'Cliente', apellido: 'de ejemplo', correo: 'cliente@example.invalid',
  rol: { idRol: 1, nombre: 'CLIENTE' }, direcciones: [direccion],
};
const producto = {
  idProducto: 1, nombre: 'Camiseta Colo-Colo 2026', precio: 49990, stock: 24,
  categoria: { idCategoria: 1, nombre: 'Camisetas' }, equipo: { idEquipo: 1, nombre: 'Colo-Colo' }, imagenes: [],
};
const metodoPago = { idMetodoPago: 1, nombre: 'Tarjeta' };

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

const servicios = crearServiciosRest({
  async solicitarRestringido(ruta, { method, signal }) {
    signal?.throwIfAborted();
    if (ruta === 'ventas' && method === 'GET') return ordenes;
    throw new Error('El modo demostración solo permite consultar el listado de órdenes.');
  },
});

export const ventasDemo = { listar: servicios.ventas.listar };
