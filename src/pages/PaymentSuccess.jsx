import { Link, useLocation } from 'react-router-dom';
import { formatearPrecio } from '../utils/formato';

export default function PaymentSuccess({ demo, usuario }) {
  const recibo = useLocation().state;
  const venta = recibo && recibo.demo === demo && (demo || (usuario && recibo.idUsuario === usuario.id)) ? recibo.venta : null;
  return (
    <main className="seccion"><div className="contenedor centrado">
      <div className="aviso su-20">
        <h1>{venta ? (demo ? 'Venta de demostración registrada' : 'Venta registrada') : 'Confirmación de venta'}</h1>
        {venta ? (
          <>
            <p>Orden #{venta.id}</p>
            <p>Total registrado: {formatearPrecio(venta.total)}</p>
          </>
        ) : <p>No hay una venta confirmada para mostrar.</p>}
        <Link to="/" className="boton boton--principal">Volver a la tienda</Link>
      </div>
    </div></main>
  );
}
