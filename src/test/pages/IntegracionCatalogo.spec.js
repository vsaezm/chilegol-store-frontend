import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../../App';
import { crearServiciosRest } from '../../services/rest';

const origen = 'https://catalogo.example.invalid/api/v1';
const categoria = { idCategoria: 17, nombre: 'Camisetas REST' };
const equipo = { idEquipo: 21, nombre: 'Club REST' };
const imagen = 'https://imagenes.example.invalid/camiseta.webp?v=2';
const camiseta = { idProducto: 55, nombre: 'Camiseta API', precio: 33500, stock: 1, categoria, equipo,
  imagenes: [{ idImagen: 1, url: imagen }] };

function respuesta(datos, status = 200) {
  return new Response(JSON.stringify(datos), { status });
}

describe('Catálogo y carrito conectados', () => {
  let urlInicial;
  let historia;
  const servicios = crearServiciosRest({ urlBase: origen });

  beforeEach(() => {
    urlInicial = window.location.href;
    historia = window.history.state;
  });
  afterEach(() => {
    cleanup();
    window.history.replaceState(historia, '', urlInicial);
  });

  function abrir(ruta, otroServicio = servicios) {
    window.history.replaceState(null, '', `#${ruta}`);
    return render(<App modo="api" servicios={otroServicio} />);
  }

  it('abre un destacado y su detalle desde el servidor HTTP de pruebas Karma', async () => {
    abrir('/', crearServiciosRest({ urlBase: '/api-ev3-de-prueba/api/v1' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Camiseta de prueba' }));
    expect(await screen.findByRole('heading', { name: 'Camiseta de prueba' })).toBeTruthy();
    expect(screen.getByText('$35.990')).toBeTruthy();
    expect(window.location.hash).toBe('#/products/401');
    expect(screen.getByRole('img', { name: 'Camiseta de prueba' }).src).toContain('/tienda-de-prueba/images/');
  });

  it('carga filtros reales y cancela una consulta de equipo cuando cambia la categoría', async () => {
    let anterior;
    let finalizar;
    const peticiones = spyOn(window, 'fetch').and.callFake(async (url, { signal }) => {
      if (url.endsWith('/catalogos/categorias')) return respuesta([categoria]);
      if (url.endsWith('/catalogos/equipos')) return respuesta([equipo]);
      if (url.endsWith('/equipo/21')) {
        anterior = signal;
        return new Promise((resolve) => { finalizar = resolve; });
      }
      if (url.endsWith('/categoria/17')) return respuesta([camiseta, { ...camiseta, idProducto: 61, nombre: 'Otra camiseta', equipo: { ...equipo, idEquipo: 22 } }]);
      return respuesta([camiseta]);
    });
    abrir('/productos');
    await screen.findByRole('link', { name: camiseta.nombre });
    await screen.findByRole('option', { name: equipo.nombre });
    fireEvent.change(screen.getByLabelText('Equipo'), { target: { value: '21' } });
    expect(screen.getByText('Cargando productos…')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: '17' } });
    expect(anterior.aborted).toBeTrue();
    finalizar(respuesta([]));
    expect(await screen.findByRole('link', { name: camiseta.nombre })).toBeTruthy();
    expect(screen.queryByText('Otra camiseta')).toBeNull();
    expect(screen.getByRole('img', { name: camiseta.nombre }).getAttribute('src')).toBe(imagen);
    expect(peticiones.calls.allArgs().map(([url]) => url)).toContain(`${origen}/productos/categoria/17`);
    fireEvent.change(screen.getByLabelText('Buscar productos'), { target: { value: 'sin coincidencia' } });
    expect(screen.getByText('No hay productos para esta selección.')).toBeTruthy();
  });

  it('muestra error y permite reintentar sin mostrar productos locales', async () => {
    spyOn(window, 'fetch').and.rejectWith(new TypeError('Sin conexión'));
    abrir('/');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Camiseta Colo-Colo 2026' })).toBeNull();
    window.fetch.and.callFake(async () => respuesta([]));
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar productos destacados' }));
    expect(await screen.findByText('No hay productos destacados.')).toBeTruthy();
  });

  it('separa carritos, limita cantidad y vuelve a consultar precio y stock del servidor', async () => {
    localStorage.setItem('cgs_carrito', JSON.stringify([{ id: 1, nombre: 'Demo', precio: 1, cantidad: 7 }]));
    spyOn(window, 'fetch').and.callFake(async () => respuesta(camiseta));
    abrir('/products/55');
    const boton = await screen.findByRole('button', { name: 'Agregar al Carrito' });
    fireEvent.click(boton);
    fireEvent.click(boton);
    expect(JSON.parse(localStorage.getItem('cgs_carrito_api'))).toEqual([{ id: 55, cantidad: 1 }]);
    expect(JSON.parse(localStorage.getItem('cgs_carrito'))[0].cantidad).toBe(7);
    window.fetch.and.callFake(async () => respuesta([{ ...camiseta, precio: 44000, stock: 0 }]));
    fireEvent.click(screen.getByRole('link', { name: /Carrito/ }));
    expect(await screen.findByText('Stock disponible: 0')).toBeTruthy();
    expect(within(screen.getByRole('main')).getAllByText('$44.000').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: '+' }).disabled).toBeTrue();
    expect(screen.getByRole('button', { name: 'Continuar al checkout' }).disabled).toBeTrue();
  });

  it('mantiene el producto ausente del catálogo como línea que se puede quitar', async () => {
    localStorage.setItem('cgs_carrito_api', JSON.stringify([{ id: 55, cantidad: 1 }]));
    spyOn(window, 'fetch').and.callFake(async () => respuesta([]));
    abrir('/carrito');
    expect(await screen.findByText('Producto no disponible.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Quitar' }));
    expect(await screen.findByRole('heading', { name: 'Tu carrito está vacío' })).toBeTruthy();
  });

  it('conserva el carrito API cuando no puede verificar disponibilidad', async () => {
    const lineas = [{ id: 55, cantidad: 1 }];
    localStorage.setItem('cgs_carrito_api', JSON.stringify(lineas));
    spyOn(window, 'fetch').and.rejectWith(new TypeError('Sin conexión'));
    abrir('/carrito');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText('Producto no disponible.')).toBeNull();
    expect(JSON.parse(localStorage.getItem('cgs_carrito_api'))).toEqual(lineas);
  });

  it('un administrador local no autoriza solicitudes privadas en modo API', async () => {
    localStorage.setItem('cgs_sesion', JSON.stringify({ id: 1, nombre: 'Admin demo', rol: 'Administrador' }));
    const peticion = spyOn(window, 'fetch');
    abrir('/admin/usuarios');
    expect(await screen.findByRole('link', { name: 'Ir al inicio de sesión' })).toBeTruthy();
    expect(peticion).not.toHaveBeenCalled();
  });

  it('al cambiar de modo, descarta la selección de carrito y la sesión del otro modo', async () => {
    const demo = [{ id: 1, nombre: 'Camiseta demo', precio: 1234, cantidad: 1 }];
    localStorage.setItem('cgs_carrito', JSON.stringify(demo));
    localStorage.setItem('cgs_carrito_api', JSON.stringify([{ id: 55, cantidad: 1 }]));
    localStorage.setItem('cgs_sesion', JSON.stringify({ id: 1, nombre: 'Cuenta demo', rol: 'Administrador' }));
    const peticion = spyOn(window, 'fetch').and.callFake(async () => respuesta([camiseta]));
    window.history.replaceState(null, '', '#/carrito');
    const vista = render(<App modo="demo" servicios={servicios} />);
    expect(screen.getByRole('link', { name: 'Panel' })).toBeTruthy();
    vista.rerender(<App modo="api" servicios={servicios} />);
    expect(await screen.findByText(camiseta.nombre)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Panel' })).toBeNull();
    expect(peticion).toHaveBeenCalledOnceWith(`${origen}/productos`, jasmine.objectContaining({ method: 'GET' }));
    expect(JSON.parse(localStorage.getItem('cgs_carrito'))).toEqual(demo);
    expect(JSON.parse(localStorage.getItem('cgs_carrito_api'))).toEqual([{ id: 55, cantidad: 1 }]);
  });

  it('la compra demo genera una orden en el historial local sin tocar el carrito API', async () => {
    localStorage.setItem('cgs_usuarios', JSON.stringify([{ id: 310, nombre: 'Persona', apellidos: 'Ficticia', tipo: 'Cliente', direccion: 'Calle de prueba', comuna: 'Prueba' }]));
    localStorage.setItem('cgs_sesion', JSON.stringify({ id: 310, nombre: 'Persona Ficticia', rol: 'Cliente' }));
    localStorage.setItem('cgs_carrito', JSON.stringify([{ id: 1, nombre: 'Camiseta', precio: 49990, cantidad: 1 }]));
    const carritoApi = [{ id: 55, cantidad: 1 }];
    localStorage.setItem('cgs_carrito_api', JSON.stringify(carritoApi));
    const red = spyOn(window, 'fetch');
    window.history.replaceState(null, '', '#/checkout');
    render(<App modo="demo" />);
    await screen.findByRole('option', { name: /Retiro en tienda/ });
    for (const [label, value] of [['Dirección de envío', '1'], ['Método de envío', '2'], ['Método de pago', '1']]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    fireEvent.submit(screen.getByRole('form', { name: 'Confirmar compra' }));
    expect(await screen.findByRole('heading', { name: 'Venta de demostración registrada' })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('cgs_carrito'))).toEqual([]);
    expect(JSON.parse(localStorage.getItem('cgs_carrito_api'))).toEqual(carritoApi);
    fireEvent.click(screen.getByRole('link', { name: 'Mis compras' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Ver orden #503' }));
    expect(await screen.findByRole('heading', { name: 'Orden #503' })).toBeTruthy();
    expect(red).not.toHaveBeenCalled();
  });
});
