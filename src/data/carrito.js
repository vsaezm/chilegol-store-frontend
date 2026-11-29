import { leer, guardar } from './storage';

const CLAVE_CARRITO = 'cgs_carrito';
const CLAVE_CARRITO_API = 'cgs_carrito_api';

function numeroGuardado(valor) {
  return typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
}

export function leerCarrito(modoApi = false) {
  const guardado = leer(modoApi ? CLAVE_CARRITO_API : CLAVE_CARRITO, []);
  if (!Array.isArray(guardado)) return [];

  const carrito = [];
  const vistos = new Set();
  for (const linea of guardado) {
    const id = numeroGuardado(linea?.id);
    const cantidad = numeroGuardado(linea?.cantidad);
    if (!Number.isSafeInteger(id) || id <= 0 || vistos.has(id)) continue;
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0) continue;
    if (modoApi) {
      carrito.push({ id, cantidad });
      vistos.add(id);
      continue;
    }
    if (typeof linea?.nombre !== 'string' || !linea.nombre.trim()) continue;
    const precio = numeroGuardado(linea.precio);
    if (!Number.isFinite(precio) || precio < 0) continue;
    carrito.push({ ...linea, id, precio, cantidad });
    vistos.add(id);
  }
  return carrito;
}

export function guardarCarrito(carrito, modoApi = false) {
  guardar(modoApi ? CLAVE_CARRITO_API : CLAVE_CARRITO, carrito);
}

export function combinarCarrito(carrito, productos) {
  const porId = new Map(productos.map((producto) => [producto.id, producto]));
  return carrito.map((linea) => {
    const producto = porId.get(linea.id);
    return producto ? { ...producto, cantidad: linea.cantidad } : {
      id: linea.id, nombre: `Producto #${linea.id}`, cantidad: linea.cantidad, noDisponible: true,
    };
  });
}

export function lineasComprables(carrito) {
  return carrito.length > 0 && carrito.every((p) => !p.noDisponible && Number.isSafeInteger(p.cantidad) &&
    p.cantidad > 0 && p.cantidad <= p.stock);
}
