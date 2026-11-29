import { formatearFecha, formatearPrecio } from '../../utils/formato';

export default function OrderDetail({ orden }) {
  const { direccion, detalles, estado, fecha, metodoEnvio, metodoPago, total, usuario } = orden;
  const calle = [direccion.calle, direccion.numero].filter(Boolean).join(' ');
  const datos = [
    ['Fecha', <time dateTime={fecha}>{formatearFecha(fecha)}</time>],
    ['Estado', estado.nombre],
    ['Cliente', `${usuario.nombre} ${usuario.apellidos}`],
    ['Dirección', [calle, direccion.comuna.nombre, direccion.detalle].filter(Boolean).join(', ')],
    ['Envío', metodoEnvio.nombre],
    ['Pago', metodoPago.nombre],
  ];

  return (
    <>
      <dl className="row g-3 mb-4">
        {datos.map(([nombre, valor]) => (
          <div key={nombre} className="col-12 col-sm-6 col-lg-4">
            <dt>{nombre}</dt><dd className="mb-0">{valor}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="productos-orden">
        <h2 id="productos-orden">Productos de la orden</h2>
        {detalles.length === 0 ? <p className="aviso mt-3">Esta orden no tiene líneas de producto.</p> : (
          <div className="tabla-envoltorio mt-3" role="region" aria-label="Productos de la orden" tabIndex={0}>
            <table className="tabla tabla--detalle-orden">
              <thead>
                <tr>
                  <th scope="col">Producto</th><th scope="col">Cantidad</th>
                  <th scope="col">Precio unitario</th><th scope="col">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detalles.map(({ id, producto, cantidad, precioUnitario }) => (
                  <tr key={id}>
                    <th scope="row">{producto.nombre}</th><td>{cantidad}</td>
                    <td>{formatearPrecio(precioUnitario)}</td><td>{formatearPrecio(cantidad * precioUnitario)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <dl className="row g-3 mt-3" aria-label="Totales de la orden">
          <div className="col-auto"><dt>Costo de envío</dt><dd>{formatearPrecio(metodoEnvio.costo)}</dd></div>
          <div className="col-auto"><dt>Total</dt><dd>{formatearPrecio(total)}</dd></div>
        </dl>
      </section>
    </>
  );
}
