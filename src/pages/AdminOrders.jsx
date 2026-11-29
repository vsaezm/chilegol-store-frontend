import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/atoms/Button';
import OrderDetail from '../components/organisms/OrderDetail';
import { formatearFecha, formatearPrecio } from '../utils/formato';

export default function AdminOrders({ servicio }) {
  const { id } = useParams();
  const [consulta, setConsulta] = useState({ estado: 'cargando' });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;

    async function cargar() {
      try {
        const ordenes = await servicio.listar({ signal });
        if (!signal.aborted) setConsulta({ estado: 'lista', ordenes });
      } catch {
        if (!signal.aborted) setConsulta({ estado: 'error' });
      }
    }

    cargar();
    return () => controlador.abort();
  }, [servicio, intento]);

  function reintentar() {
    setConsulta({ estado: 'cargando' });
    setIntento((anterior) => anterior + 1);
  }

  const orden = consulta.ordenes?.find((venta) => String(venta.id) === id);
  const titulo = orden ? `Orden #${orden.id}` : id ? 'Detalle de orden' : 'Órdenes';

  return (
    <>
      <div className="trabajo__cabecera">
        <h1>{titulo}</h1>
        {id && <Link className="boton boton--secundario" to="/admin/ordenes">Volver a órdenes</Link>}
      </div>
      {consulta.estado === 'cargando' && <p className="aviso" role="status">Cargando órdenes…</p>}
      {consulta.estado === 'error' && (
        <>
          <p className="aviso aviso--alerta" role="alert">No se pudieron cargar las órdenes.</p>
          <Button className="mt-3" variant="secundario" onClick={reintentar}>Reintentar</Button>
        </>
      )}
      {consulta.estado === 'lista' && (
        id ? (
          orden ? <OrderDetail orden={orden} /> : <p className="aviso" role="status">Orden no encontrada.</p>
        ) : (
          consulta.ordenes.length > 0 ? <Lista ordenes={consulta.ordenes} /> : <p className="aviso" role="status">No hay órdenes registradas.</p>
        )
      )}
    </>
  );
}

function Lista({ ordenes }) {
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
              <th scope="row"><Link to={`/admin/ordenes/${orden.id}`} aria-label={`Ver orden #${orden.id}`}>#{orden.id}</Link></th>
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
