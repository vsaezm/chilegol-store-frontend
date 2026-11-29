import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import useConsulta from '../services/useConsulta';

export default function UsuariosApi({ servicio }) {
  const [parametros] = useSearchParams();
  const id = parametros.get('id');
  const cargar = useCallback((signal) => id ? servicio.obtener(id, { signal }) : servicio.listar({ signal }), [id, servicio]);
  const consulta = useConsulta(servicio ? cargar : null);
  const cuentas = id ? (consulta.datos ? [consulta.datos] : []) : consulta.datos ?? [];

  return (
    <>
      <h1>Usuarios API</h1>
      <p className="aviso my-3">El contrato admite consulta y registro. Edición y eliminación no están disponibles.</p>
      {!servicio ? <p>Las consultas requieren autorización en el servidor.</p> : (
        <EstadoConsulta consulta={consulta} recurso="usuarios" vacio={!cuentas.length && 'No hay usuarios disponibles.'}>
          <ul className="list-unstyled">
            {cuentas.map((cuenta) => <li key={cuenta.id} className="mb-3">
              <Link to={`?id=${cuenta.id}`}>{cuenta.nombre} {cuenta.apellidos}</Link>
              <span> · {cuenta.tipo ?? 'Rol desconocido'}</span>
              {id && <><p>{cuenta.correo}</p><p>{cuenta.direccion || 'Sin dirección registrada'}</p></>}
            </li>)}
          </ul>
        </EstadoConsulta>
      )}
      {id && <Link to="/admin/usuarios">Volver a usuarios</Link>}
    </>
  );
}
