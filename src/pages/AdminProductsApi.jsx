import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/atoms/Button';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import ProductFormApi from '../components/organisms/ProductFormApi';
import useConsulta from '../services/useConsulta';
import { formatearPrecio } from '../utils/formato';

export default function AdminProductsApi({ servicios, puedeEditar = false, baseImagenes }) {
  const [editor, setEditor] = useState(null);
  const [eliminar, setEliminar] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const ocupado = useRef(false);
  const listar = useCallback((signal) => servicios.productos.listar({ signal }), [servicios]);
  const listarCatalogos = useCallback((signal) => Promise.all([
    servicios.catalogos.categorias({ signal }), servicios.catalogos.equipos({ signal }),
  ]), [servicios]);
  const consulta = useConsulta(servicios ? listar : null);
  const filtros = useConsulta(servicios && puedeEditar && editor ? listarCatalogos : null);
  const productos = consulta.datos ?? [];

  async function modificar(operacion) {
    if (!puedeEditar || !servicios || ocupado.current) return;
    ocupado.current = true;
    setProcesando(true);
    setMensaje(null);
    try {
      await operacion();
      setEditor(null);
      setEliminar(null);
      setMensaje({ texto: 'Cambios guardados.' });
      consulta.reintentar();
    } catch {
      setMensaje({ error: 'No se pudo completar la operación de productos.' });
    } finally {
      ocupado.current = false;
      setProcesando(false);
    }
  }

  return (
    <>
      <div className="trabajo__cabecera"><h1>Productos API</h1>
        {servicios && puedeEditar && !editor && <Button onClick={() => setEditor({})}>Nuevo producto</Button>}
      </div>
      {!servicios && <p className="aviso">El panel API requiere una sesión y permisos verificados por el servidor.</p>}
      {mensaje?.error && <p role="alert" className="aviso aviso--alerta">{mensaje.error}</p>}
      {mensaje?.texto && <p role="status" className="aviso">{mensaje.texto}</p>}
      {puedeEditar && editor && <EstadoConsulta consulta={filtros} recurso="categorías y equipos">
        {filtros.datos && <ProductFormApi key={editor.id ?? 'nuevo'} producto={editor.id ? editor : null}
          categorias={filtros.datos[0]} equipos={filtros.datos[1]} baseImagenes={baseImagenes} onCancelar={() => setEditor(null)}
          onGuardar={(datos) => modificar(() => editor.id ? servicios.productos.actualizar(editor.id, datos) : servicios.productos.crear(datos))} />}
      </EstadoConsulta>}
      {servicios && <EstadoConsulta consulta={consulta} recurso="productos" vacio={!productos.length && 'No hay productos.'}>
        <div className="tabla-envoltorio"><table className="tabla">
          <thead><tr><th scope="col">Producto</th><th scope="col">Categoría</th><th scope="col">Equipo</th>
            <th scope="col">Precio</th><th scope="col">Stock</th>{puedeEditar && <th scope="col">Acciones</th>}</tr></thead>
          <tbody>{productos.map((p) => <tr key={p.id}>
            <th scope="row"><Link to={`/admin/productos/${p.id}`}>{p.nombre}</Link></th><td>{p.categoria}</td><td>{p.equipo}</td>
            <td>{formatearPrecio(p.precio)}</td><td>{p.stock}</td>
            {puedeEditar && <td>{eliminar === p.id ? (
              <div className="tabla__acciones"><span>¿Eliminar {p.nombre}?</span>
                <Button variant="peligro" disabled={procesando} onClick={() => modificar(() => servicios.productos.eliminar(p.id))}>Confirmar eliminación</Button>
                <Button variant="secundario" disabled={procesando} onClick={() => setEliminar(null)}>Cancelar eliminación</Button>
              </div>
            ) : <div className="tabla__acciones">
              <Button variant="secundario" disabled={procesando} onClick={() => setEditor(p)}>Editar {p.nombre}</Button>
              <Button variant="peligro" disabled={procesando} onClick={() => setEliminar(p.id)}>Eliminar {p.nombre}</Button>
            </div>}</td>}
          </tr>)}</tbody>
        </table></div>
      </EstadoConsulta>}
    </>
  );
}
