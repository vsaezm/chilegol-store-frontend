// Plantilla del panel: menú lateral + la sección elegida (Outlet).
// El acceso al panel de demostración se decide antes de montar sus páginas.

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import AdminSidebar from '../organisms/AdminSidebar';
import AccesoApi from './AccesoApi';
import { permisosDe } from '../../data/permisos';
import '../../assets/admin.css';

export default function AdminLayout({ usuario, onLogout, onProductosCambiados, onSesionCambiada, sesionApi }) {
  const location = useLocation();

  if (sesionApi && !usuario) {
    return <main className="trabajo"><AccesoApi sesion={sesionApi} permiso="panel" /></main>;
  }

  if (!usuario) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ aviso: 'Inicia sesión con una cuenta de administrador o vendedor para entrar al panel.' }}
      />
    );
  }

  const permisos = permisosDe(usuario.rol);
  if (sesionApi && !permisos.panel) {
    return <main className="trabajo"><AccesoApi sesion={sesionApi} permiso="panel" /></main>;
  }
  if (!permisos.panel) return <Navigate to={permisos.inicio} replace />;

  return (
    <div className="panel">
      <AdminSidebar usuario={usuario} permisos={permisos} onLogout={onLogout} />
      <main className="trabajo" id="contenido">
        <p className="panel__modo">{sesionApi ? 'Modo API' : 'Modo demostración'}</p>
        {location.state?.accesoRestringido && (
          <p className="aviso aviso--alerta mb-4" role="status">Tu rol no tiene acceso a esa sección.</p>
        )}
        {/* Contexto que leen las páginas del panel */}
        <Outlet context={{ usuario, permisos, onProductosCambiados, onSesionCambiada }} />
      </main>
    </div>
  );
}
