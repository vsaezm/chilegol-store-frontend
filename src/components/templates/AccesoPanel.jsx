import { Navigate, useOutletContext } from 'react-router-dom';

export default function AccesoPanel({ permiso, children }) {
  const { permisos } = useOutletContext();
  return permisos[permiso] ? children : (
    <Navigate to={permisos.inicio} replace state={{ accesoRestringido: true }} />
  );
}
