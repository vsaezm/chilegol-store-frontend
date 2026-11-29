import { useParams, Link } from 'react-router-dom';
import { useCallback } from 'react';
import Button from '../components/atoms/Button';
import { Image } from '../components/atoms/Image';
import { imagenProducto } from '../utils/imagenProducto';
import useConsulta from '../services/useConsulta';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import { ErrorHttp } from '../services/api';

export default function ProductDetail({ productos = [], onAgregar, administrativo = false, servicios }) {
  const { id } = useParams();
  const valido = /^\d+$/.test(id ?? '') && Number.isSafeInteger(Number(id)) && Number(id) > 0;
  const cargar = useCallback(async (signal) => {
    try {
      return await servicios.productos.obtener(id, { signal });
    } catch (error) {
      if (error instanceof ErrorHttp && error.status === 404) return null;
      throw error;
    }
  }, [servicios, id]);
  const consulta = useConsulta(servicios && valido ? cargar : null);
  const producto = servicios ? consulta.datos : productos.find((p) => p.id === Number(id));
  const listado = administrativo ? '/admin/productos' : '/productos';
  const Contenedor = administrativo ? 'div' : 'main';

  if (consulta.cargando || consulta.error) return (
    <Contenedor className="seccion"><div className="contenedor"><EstadoConsulta consulta={consulta} recurso="el producto" /></div></Contenedor>
  );

  if (!producto) {
    return (
      <Contenedor className="seccion">
        <div className="contenedor centrado">
          <h2>Producto no encontrado</h2>
          <p>La camiseta que buscas no existe o fue retirada del catálogo.</p>
          <div className="su-20">
            <Link to={listado} className="boton boton--principal">{administrativo ? 'Volver a productos' : 'Volver al Catálogo'}</Link>
          </div>
        </div>
      </Contenedor>
    );
  }

  return (
    <Contenedor className={administrativo ? undefined : 'seccion'}>
      <div className="contenedor">
        <ul className="migas">
          {!administrativo && <li><Link to="/">Inicio</Link></li>}
          <li><Link to={listado}>Productos</Link></li>
          <li>{producto.nombre}</li>
        </ul>

        <div className="detalle">
          <figure className="detalle__galeria">
            <Image src={imagenProducto(producto, Boolean(servicios))} alt={producto.nombre} />
          </figure>

          <div>
            <span className="etiqueta etiqueta--ok">{producto.categoria}</span>
            <h1 className="su-20">{producto.nombre}</h1>
            <p className="detalle__precio">${producto.precio?.toLocaleString('es-CL')}</p>
            {producto.descripcion && <p className="detalle__descripcion">{producto.descripcion}</p>}

            {!administrativo && <div className="detalle__compra">
              <Button
                variant="principal"
                onClick={() => onAgregar(producto)}
                disabled={producto.stock <= 0}
              >
                {producto.stock <= 0 ? "Agotado" : "Agregar al Carrito"}
              </Button>
            </div>}

            <div className="detalle__ficha">
              <dl>
                {producto.codigo && <div>
                  <dt>Código:</dt>
                  <dd>{producto.codigo}</dd>
                </div>}
                {producto.equipo && <div><dt>Equipo:</dt><dd>{producto.equipo}</dd></div>}
                <div>
                  <dt>Stock disponible:</dt>
                  <dd>{producto.stock} unidades</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </Contenedor>
  );
}

