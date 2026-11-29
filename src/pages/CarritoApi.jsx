import { useCallback } from 'react';
import useConsulta from '../services/useConsulta';
import { productosDelCarrito } from '../services/carritoApi';
import { combinarCarrito } from '../data/carrito';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import Button from '../components/atoms/Button';
import Cart from './Cart';

export default function CarritoApi({ servicios, carrito, children, ...acciones }) {
  const ids = carrito.map(({ id }) => id).join(',');
  const consultar = useCallback((signal) => productosDelCarrito(ids.split(',').map(Number), servicios.productos, signal), [ids, servicios]);
  const consulta = useConsulta(ids ? consultar : null);

  if (consulta.cargando || consulta.error) return (
    <main className="seccion"><div className="contenedor">
      <h1>{children ? 'Finalizar compra' : 'Mi Carrito de Compras'}</h1>
      <EstadoConsulta consulta={consulta} recurso="precio y disponibilidad del carrito" />
      {consulta.error && acciones.onVaciar && <Button variant="secundario" className="mt-2 ms-2" onClick={acciones.onVaciar}>Vaciar Carrito</Button>}
    </div></main>
  );
  const lineas = combinarCarrito(carrito, consulta.datos ?? []);
  return children ? children(lineas) : <Cart {...acciones} modoApi carrito={lineas} />;
}
