import { useCallback, useState } from 'react';
import ProductCard from '../components/molecules/ProductCard';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import useConsulta from '../services/useConsulta';

function opcionesLocales(productos, campo) {
  return [...new Set(productos.map((p) => p[campo]).filter(Boolean))].map((nombre) => ({ id: nombre, nombre }));
}

export default function Products({ productos = [], onAgregar, servicios, porCategorias = false }) {
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('');
  const [equipo, setEquipo] = useState('');
  const leerFiltros = useCallback((signal) => Promise.all([
    servicios.catalogos.categorias({ signal }), servicios.catalogos.equipos({ signal }),
  ]), [servicios]);
  const leerProductos = useCallback(async (signal) => {
    const { productos } = servicios;
    if (categoria) {
      const resultados = await productos.porCategoria(categoria, { signal });
      return equipo ? resultados.filter((p) => String(p.idEquipo) === equipo) : resultados;
    }
    return equipo ? productos.porEquipo(equipo, { signal }) : productos.listar({ signal });
  }, [servicios, categoria, equipo]);
  const filtros = useConsulta(servicios ? leerFiltros : null);
  const consulta = useConsulta(servicios ? leerProductos : null);
  const [categorias, equipos] = servicios ? filtros.datos ?? [[], []] : [
    opcionesLocales(productos, 'categoria'), opcionesLocales(productos, 'equipo'),
  ];
  const termino = busqueda.trim().toLowerCase();
  const filtrados = (servicios ? consulta.datos ?? [] : productos).filter((p) => (
    (servicios || ((!categoria || p.categoria === categoria) && (!equipo || p.equipo === equipo))) &&
    [p.nombre, p.equipo, p.descripcion].some((texto) => texto?.toLowerCase().includes(termino))
  ));

  return (
    <main className="seccion">
      <div className="contenedor">
        <h1 className="seccion__titulo">{porCategorias ? 'Categorías' : 'Catálogo de Productos'}</h1>
        <div className="campo my-4" style={{ maxWidth: '400px' }}>
          <label htmlFor="buscar-camiseta">Buscar productos</label>
          <input id="buscar-camiseta" type="search" placeholder="Buscar camiseta por equipo o personaje..."
            value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>

        <EstadoConsulta consulta={filtros} recurso="filtros">
          {porCategorias ? (
            <div className="d-flex gap-2 mb-4 flex-wrap" role="group" aria-label="Categorías de productos">
              {[{ id: '', nombre: 'Todas' }, ...categorias].map(({ id, nombre }) => (
                <button key={id} type="button" aria-pressed={categoria === String(id)}
                  className={`boton ${categoria === String(id) ? 'boton--principal' : 'boton--secundario'} boton--pequeno`}
                  onClick={() => setCategoria(String(id))}>{nombre}</button>
              ))}
            </div>
          ) : (
            <div className="campo mb-3">
              <label htmlFor="filtro-categoria">Categoría</label>
              <select id="filtro-categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Todas las categorías</option>
                {categorias.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
              </select>
            </div>
          )}
          <div className="campo mb-4">
            <label htmlFor="filtro-equipo">Equipo</label>
            <select id="filtro-equipo" value={equipo} onChange={(e) => setEquipo(e.target.value)}>
              <option value="">Todos los equipos</option>
              {equipos.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
            </select>
          </div>
        </EstadoConsulta>

        <EstadoConsulta consulta={consulta} recurso="productos" vacio={!filtrados.length && 'No hay productos para esta selección.'}>
          <div className="calugas">
            {filtrados.map((prod) => <ProductCard key={prod.id} product={prod} onAgregar={onAgregar} modoApi={Boolean(servicios)} />)}
          </div>
        </EstadoConsulta>
      </div>
    </main>
  );
}
