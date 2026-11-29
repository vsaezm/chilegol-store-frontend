export async function productosDelCarrito(ids, productos, signal) {
  const seleccionados = new Set(ids);
  const lista = await productos.listar({ signal });
  return lista.filter(({ id }) => seleccionados.has(id));
}
