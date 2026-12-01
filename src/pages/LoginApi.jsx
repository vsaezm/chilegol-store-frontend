import { Link, useLocation } from 'react-router-dom';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import FormGroup from '../components/molecules/FormGroup';
import EstadoSesionApi from '../components/molecules/EstadoSesionApi';
import { permisosDe } from '../data/permisos';

export default function LoginApi({ sesion }) {
  const { estado, identidad, accion } = sesion;
  const { state } = useLocation();
  const permisos = permisosDe(identidad?.rol);
  const destino = permisos.comprasPropias && ['/checkout', '/mis-compras'].includes(state?.desde) ? state.desde : permisos.inicio;
  const mostrarFormulario = ['sinSesion', 'credencialesInvalidas', 'expirada', 'invalida'].includes(estado) ||
    (['error', 'denegada'].includes(estado) && accion === 'iniciar');

  function iniciar(evento) {
    evento.preventDefault();
    if (!mostrarFormulario) return;
    const form = evento.currentTarget;
    const datos = new FormData(form);
    form.reset();
    sesion.iniciar({ correo: datos.get('correo'), clave: datos.get('clave') });
  }

  return (
    <main className="seccion"><div className="contenedor">
      <h1>Inicio de sesión API</h1>
      {estado === 'autenticada' ? (
        <>
          <p className="aviso" role="status">Sesión verificada para {identidad.nombre}.</p>
          <Link className="boton boton--principal mt-3" to={destino}>Continuar</Link>
          <Button className="mt-3 ms-2" variant="secundario" onClick={sesion.cerrar}>Cerrar sesión API</Button>
        </>
      ) : <EstadoSesionApi sesion={sesion} />}
      {mostrarFormulario && (
        <form className="formulario mt-3" onSubmit={iniciar} aria-label="Inicio de sesión API">
          <div className="formulario__cuerpo">
            <FormGroup id="api-login-correo" label="Correo"><Input type="email" required name="correo" autoComplete="username" /></FormGroup>
            <FormGroup id="api-login-clave" label="Contraseña"><Input type="password" required name="clave" autoComplete="current-password" /></FormGroup>
          </div>
          <div className="formulario__pie"><Button type="submit">Iniciar sesión</Button></div>
        </form>
      )}
      {mostrarFormulario && <Link className="d-inline-block mt-3" to="/registro">Registrarme</Link>}
    </div></main>
  );
}
