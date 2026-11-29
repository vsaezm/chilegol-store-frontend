import { Link } from 'react-router-dom';
import Button from '../atoms/Button';
import { Image } from '../atoms/Image';
import { imagenProducto } from '../../utils/imagenProducto';
import { estaEnStockCritico } from '../../data/products';

export default function ProductCard({ product, onAgregar, modoApi = false }) {
  const critico = !modoApi && estaEnStockCritico(product);
  const stockClase = product.stock <= 0 
    ? "caluga__stock--agotado" 
    : critico
    ? "caluga__stock--critico" 
    : "";

  const stockTexto = product.stock <= 0 
    ? "Agotado" 
    : critico
    ? `¡Pocas unidades! (${product.stock})` 
    : `Stock: ${product.stock}`;

  return (
    <article className="caluga">
      <figure className="caluga__figura">
        <Image src={imagenProducto(product, modoApi)} alt={product.nombre} />
      </figure>
      <div className="caluga__cuerpo">
        <span className="caluga__categoria">{product.categoria}</span>
        <h3 className="caluga__nombre">
          <Link to={`/products/${product.id}`}>{product.nombre}</Link>
        </h3>
        <p className="caluga__precio">${product.precio?.toLocaleString('es-CL')}</p>
        <span className={`caluga__stock ${stockClase}`}>{stockTexto}</span>
      </div>
      <div className="caluga__acciones">
        <Button
          variant="principal"
          className="boton--ancho"
          onClick={() => onAgregar && onAgregar(product)}
          disabled={product.stock <= 0}
        >
          {product.stock <= 0 ? "Sin Stock" : "Agregar al carrito"}
        </Button>
      </div>
    </article>
  );
}

