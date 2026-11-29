import { resolverImagen } from '../data/products';
import { urlImagen } from '../services/adaptadores';

export function imagenProducto(producto, modoApi) {
  return modoApi ? urlImagen(producto.imagen) ?? resolverImagen() : resolverImagen(producto.imagen);
}
