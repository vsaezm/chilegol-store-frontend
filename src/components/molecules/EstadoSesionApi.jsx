import Button from '../atoms/Button';

const mensajes = {
  bloqueada: 'La sesión API requiere autenticación segura en el backend.',
  comprobando: 'Comprobando sesión con el servidor…',
  autenticando: 'Verificando credenciales…',
  cerrando: 'Cerrando sesión…',
  sinSesion: 'Inicia sesión para acceder a este recurso.',
  credencialesInvalidas: 'Correo o contraseña incorrectos.',
  invalida: 'La sesión ya no es válida. Inicia sesión de nuevo.',
  expirada: 'La sesión expiró. Inicia sesión de nuevo.',
  denegada: 'El servidor denegó el acceso.',
  error: 'No se pudo comunicar con el servidor de autenticación.',
};

export default function EstadoSesionApi({ sesion }) {
  const { estado, accion, restaurar, cerrar } = sesion;
  const alerta = ['credencialesInvalidas', 'invalida', 'expirada', 'denegada', 'error'].includes(estado);
  return (
    <>
      <p className={`aviso${alerta ? ' aviso--alerta' : ''}`} role={alerta ? 'alert' : 'status'}>{mensajes[estado]}</p>
      {['error', 'denegada'].includes(estado) && accion === 'cerrar' && (
        <Button variant="secundario" className="mt-3" onClick={cerrar}>Reintentar cierre de sesión</Button>
      )}
      {estado === 'error' && accion === 'restaurar' && (
        <Button variant="secundario" className="mt-3" onClick={restaurar}>Reintentar comprobación</Button>
      )}
    </>
  );
}
