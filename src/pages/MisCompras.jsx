import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import AdminOrders from './AdminOrders';

export default function MisCompras({ usuario, ventas, demo }) {
  const id = usuario?.id;
  const servicio = useMemo(() => ({ listar: (opciones) => ventas.porUsuario(id, opciones) }), [id, ventas]);
  return (
    <main className="seccion"><div className="contenedor">
      {demo && <p className="aviso mb-3">Modo demostración. Las órdenes simuladas se conservan mientras la aplicación está abierta.</p>}
      {ventas && id ? <AdminOrders servicio={servicio} ruta="/mis-compras" tituloListado="Mis compras" /> : (
        <>
          <h1>Mis compras</h1>
          {ventas ? <Link to="/login" state={{ desde: '/mis-compras' }}>Inicia sesión para consultar tus compras</Link>
            : <p className="aviso">El historial API requiere autenticación y verificación de titularidad en el servidor.</p>}
        </>
      )}
    </div></main>
  );
}
