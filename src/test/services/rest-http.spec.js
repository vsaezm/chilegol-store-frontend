import { ErrorHttp } from '../../services/api';
import { crearServiciosRest } from '../../services/rest';

describe('Servicios REST con HTTP local', () => {
  // Karma sirve datos de prueba por HTTP. Estos casos ejecutan el fetch del navegador.
  const { productos } = crearServiciosRest({ urlBase: '/api-ev3-de-prueba/api/v1' });

  it('consulta el catálogo por HTTP y adapta los valores y las relaciones de la respuesta', async () => {
    const imagen = new URL('/tienda-de-prueba/images/goku-colocolo.webp', window.location.origin).href;

    expect(await productos.listar()).toEqual([{
      id: 401,
      nombre: 'Camiseta de prueba',
      precio: 35990,
      stock: 4,
      categoria: 'Camisetas',
      idCategoria: 21,
      equipo: 'Equipo de prueba',
      idEquipo: 31,
      imagen,
      imagenes: [{ id: 51, url: '/tienda-de-prueba/images/goku-colocolo.webp', src: imagen }],
    }]);
  });

  it('entrega al consumidor el estado y el cuerpo JSON de un error HTTP', async () => {
    const error = await productos.obtener(999).catch((fallo) => fallo);

    expect(error).toBeInstanceOf(ErrorHttp);
    expect(error).toEqual(jasmine.objectContaining({
      status: 404,
      detalle: { mensaje: 'Producto de prueba inexistente' },
    }));
  });
});
