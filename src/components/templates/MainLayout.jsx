// Plantilla de la tienda: barra superior + la página que corresponda (Outlet).

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { NavbarHeader } from '../organisms/NavbarHeader';
import { permisosDe } from '../../data/permisos';

export default function MainLayout({ totalItems, usuario, onLogout, modoApi }) {
  const { pathname } = useLocation();
  const permisos = permisosDe(usuario?.rol);
  if (!permisos.tienda) {
    return <Navigate to={permisos.inicio} replace state={{ accesoRestringido: pathname !== '/login' }} />;
  }

  return (
    <>
      <NavbarHeader totalItems={totalItems} usuario={usuario} onLogout={onLogout} />
      <p className="text-center small py-1 mb-0" role="note">{modoApi ? 'Modo API' : 'Modo demostración'}</p>
      <Outlet />
    </>
  );
}
