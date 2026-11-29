// Formatea un precio en pesos chilenos
export function formatearPrecio(valor) {
  return `$${Number(valor || 0).toLocaleString("es-CL")}`;
}

const formatoFecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'short', timeStyle: 'short' });

export function formatearFecha(valor) {
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? valor : formatoFecha.format(fecha);
}
