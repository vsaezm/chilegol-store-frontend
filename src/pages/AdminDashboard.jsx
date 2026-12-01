// Resumen del panel: métricas de la tienda y productos en stock crítico.

import { useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import { getProductos, estaEnStockCritico } from '../data/products';
import { getUsuarios } from '../data/users';
import useConsulta from '../services/useConsulta';
import { formatearPrecio } from '../utils/formato';

function Dato({ valor, nombre }) {
  return (
    <div className="dato">
      <span className="dato__valor">{valor}</span>
      <span className="dato__nombre">{nombre}</span>
    </div>
  );
}

export default function AdminDashboard({ servicios }) {
  const { usuario } = useOutletContext();
  const cargar = useCallback((signal) => Promise.all([
    servicios.productos.listar({ signal }), servicios.usuarios.listar({ signal }),
  ]), [servicios]);
  const consulta = useConsulta(servicios ? cargar : null);
  const [productos, usuarios] = servicios ? consulta.datos ?? [[], []] : [getProductos(), getUsuarios()];

  const criticos = servicios ? null : productos.filter(estaEnStockCritico).sort((a, b) => a.stock - b.stock);
  const unidades = productos.reduce((suma, p) => suma + p.stock, 0);
  const valorInventario = productos.reduce((suma, p) => suma + p.precio * p.stock, 0);

  return (
    <>
      <div className="trabajo__cabecera">
        <h1>Hola, {usuario.nombre.split(' ')[0]}</h1>
      </div>

      <EstadoConsulta consulta={consulta} recurso="el resumen de la tienda">
        <section aria-label="Resumen de la tienda" className="tablero">
          <Dato valor={productos.length} nombre="Productos en el catálogo" />
          <Dato valor={unidades} nombre="Unidades en stock" />
          <Dato valor={formatearPrecio(valorInventario)} nombre="Valor del inventario" />
          <Dato valor={usuarios.length} nombre="Usuarios registrados" />
        </section>
      </EstadoConsulta>

      {criticos && <section aria-labelledby="titulo-criticos">
        <h2 id="titulo-criticos">Productos en stock crítico</h2>
        <div className="su-20">
          {criticos.length === 0 ? (
            <p className="aviso">Ningún producto está bajo su umbral crítico.</p>
          ) : (
            <ul className="aviso aviso--precaucion criticos">
              {criticos.map((p) => (
                <li key={p.id}>
                  <span>
                    <strong>{p.nombre}</strong>: quedan {p.stock} (umbral: {p.stockCritico})
                  </span>
                  <Link to={`/admin/productos?editar=${p.id}`}>Reponer stock</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>}
    </>
  );
}
