const nombresPorCodigo = new Map([
  ['ADMIN', 'Administrador'],
  ['VENDEDOR', 'Vendedor'],
  ['CLIENTE', 'Cliente'],
]);

export const roles = [...nombresPorCodigo.values()];

export function nombreDeRol(rol) {
  const valor = rol?.nombre ?? rol;
  return nombresPorCodigo.get(valor) ?? (roles.includes(valor) ? valor : null);
}

const tienda = Object.freeze({ tienda: true, inicio: '/' });
const cliente = Object.freeze({ ...tienda, comprasPropias: true });
const vendedor = Object.freeze({ panel: true, productos: true, ordenes: true, inicio: '/admin/productos' });
const administrador = Object.freeze({
  ...vendedor, ...cliente, resumen: true, gestionarProductos: true, usuarios: true, inicio: '/admin',
});

const permisosPorRol = new Map([
  ['Administrador', administrador],
  ['Vendedor', vendedor],
  ['Cliente', cliente],
]);

export function permisosDe(rol) {
  return permisosPorRol.get(nombreDeRol(rol)) ?? tienda;
}
