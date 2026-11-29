import { Link } from 'react-router-dom';
import EstadoSesionApi from '../molecules/EstadoSesionApi';
import { permisosDe } from '../../data/permisos';

const requiereLogin = ['sinSesion', 'invalida', 'expirada', 'credencialesInvalidas'];

export default function AccesoApi({ sesion, permiso, bloqueado, children }) {
  if (sesion.estado === 'autenticada') {
    if (permisosDe(sesion.identidad.rol)[permiso] === true) return children;
    return <p className="aviso aviso--alerta" role="alert">Tu rol no tiene permiso para acceder a esta sección.</p>;
  }
  if (sesion.estado === 'bloqueada' && bloqueado) return bloqueado;
  return (
    <>
      <EstadoSesionApi sesion={sesion} />
      {requiereLogin.includes(sesion.estado) && <Link className="boton boton--secundario mt-3" to="/login">Ir al inicio de sesión</Link>}
    </>
  );
}
