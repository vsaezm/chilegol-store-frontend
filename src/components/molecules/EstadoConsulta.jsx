import Button from '../atoms/Button';

export default function EstadoConsulta({ consulta, recurso, vacio, children }) {
  if (consulta.cargando) return <p className="aviso" role="status">Cargando {recurso}…</p>;
  if (consulta.error) return (
    <>
      <p className="aviso aviso--alerta" role="alert">No se pudieron cargar {recurso}.</p>
      <Button variant="secundario" className="mt-2" onClick={consulta.reintentar}>Reintentar {recurso}</Button>
    </>
  );
  return vacio ? <p className="aviso" role="status">{vacio}</p> : children;
}
