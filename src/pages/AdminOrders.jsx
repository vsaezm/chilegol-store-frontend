import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/atoms/Button';
import OrderDetail from '../components/organisms/OrderDetail';
import { formatearFecha, formatearPrecio } from '../utils/formato';
import useConsulta from '../services/useConsulta';

export default function AdminOrders({ servicio, ruta = '/admin/ordenes', tituloListado = 'Órdenes' }) {
  const { id } = useParams();
  const cargar = useCallback((signal) => servicio.listar({ signal }), [servicio]);
  const consulta = useConsulta(cargar);
  const orden = consulta.datos?.find((venta) => String(venta.id) === id);
  const titulo = orden ? `Orden #${orden.id}` : id ? 'Detalle de orden' : tituloListado;

  return (
    <>
      <div className="trabajo__cabecera">
        <h1>{titulo}</h1>
        {id && <Link className="boton boton--secundario" to={ruta}>{ruta === '/admin/ordenes' ? 'Volver a órdenes' : 'Volver a mis compras'}</Link>}
      </div>
      {consulta.cargando && <p className="aviso" role="status">Cargando órdenes…</p>}
      {consulta.error && (
        <>
          <p className="aviso aviso--alerta" role="alert">No se pudieron cargar las órdenes.</p>
          <Button className="mt-3" variant="secundario" onClick={consulta.reintentar}>Reintentar</Button>
        </>
      )}
      {consulta.datos && (
        id ? (
          orden ? <OrderDetail orden={orden} /> : <p className="aviso" role="status">Orden no encontrada.</p>
        ) : (
          consulta.datos.length > 0 ? <Lista ordenes={consulta.datos} ruta={ruta} /> : <p className="aviso" role="status">No hay órdenes registradas.</p>
        )
      )}
    </>
  );
}

function Lista({ ordenes, ruta }) {
  return (
    <div className="tabla-envoltorio" role="region" aria-label="Listado de órdenes" tabIndex={0}>
      <table className="tabla">
        <caption>Órdenes registradas ({ordenes.length})</caption>
        <thead>
          <tr>
            <th scope="col">Orden</th><th scope="col">Fecha</th><th scope="col">Cliente</th>
            <th scope="col">Estado</th><th scope="col">Total</th><th scope="col">Envío</th>
            <th scope="col">Pago</th>
          </tr>
        </thead>
        <tbody>
          {ordenes.map((orden) => (
            <tr key={orden.id}>
              <th scope="row"><Link to={`${ruta}/${orden.id}`} aria-label={`Ver orden #${orden.id}`}>#{orden.id}</Link></th>
              <td><time dateTime={orden.fecha}>{formatearFecha(orden.fecha)}</time></td>
              <td>{orden.usuario.nombre} {orden.usuario.apellidos}</td>
              <td><span className="etiqueta">{orden.estado.nombre}</span></td>
              <td>{formatearPrecio(orden.total)}</td>
              <td>{orden.metodoEnvio.nombre}</td>
              <td>{orden.metodoPago.nombre}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
