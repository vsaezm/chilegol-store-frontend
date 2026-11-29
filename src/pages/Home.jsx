import { Link } from 'react-router-dom';
import { useCallback } from 'react';
import { Image } from '../components/atoms/Image';
import ProductCard from '../components/molecules/ProductCard';
import { resolverImagen } from '../data/products';
import useConsulta from '../services/useConsulta';
import EstadoConsulta from '../components/molecules/EstadoConsulta';

export default function Home({ productos = [], onAgregar, servicios }) {
  const cargar = useCallback((signal) => servicios.productos.listar({ signal }), [servicios]);
  const consulta = useConsulta(servicios ? cargar : null);
  const destacados = (servicios ? consulta.datos ?? [] : productos).slice(0, 4);

  return (
    <main id="contenido">
      <section className="hero">
        <div className="contenedor hero__grid">
          <div className="hero__texto">
            <h1 className="hero__titulo">
              Camisetas oficiales del fútbol chileno
            </h1>
            <p className="hero__texto">
              Encuentra las mejores camisetas de los clubes nacionales para la cancha y la tribuna con el ki Saiyajin.
            </p>
            <Link className="boton boton--principal" to="/productos">
              Ver productos
            </Link>
          </div>

          <figure className="hero__figura">
            <Image
              src={resolverImagen("hero-tienda.webp")}
              alt="Goku con la camiseta de Colo-Colo y Vegeta con la de Universidad de Chile" 
              width="800" 
              height="560" 
              style={{ borderRadius: '12px', objectFit: 'cover', width: '100%', height: 'auto' }}
            />
          </figure>
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <h2 className="seccion__titulo">Productos Destacados</h2>
          <EstadoConsulta consulta={consulta} recurso="productos destacados" vacio={!destacados.length && 'No hay productos destacados.'}>
            <div className="calugas">
              {destacados.map((prod) => (
                <ProductCard key={prod.id} product={prod} onAgregar={onAgregar} modoApi={Boolean(servicios)} />
              ))}
            </div>
          </EstadoConsulta>
        </div>
      </section>
    </main>
  );
}


