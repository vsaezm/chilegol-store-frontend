import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { crearClienteApi } from '../../services/api';
import { crearServiciosRest } from '../../services/rest';
import { crearProveedorJwt } from '../../services/proveedorJwt';
import { crearSesionApi } from '../../services/sesionApi';
import AdminProductsApi from '../../pages/AdminProductsApi';
import UsuariosApi from '../../pages/UsuariosApi';
import RegisterApi from '../../pages/RegisterApi';
import Checkout from '../../pages/Checkout';
import PaymentSuccess from '../../pages/PaymentSuccess';
import MisCompras from '../../pages/MisCompras';
import App from '../../App';

const base = 'https://flujos.example.invalid/api/v1';
const region = { idRegion: 8, nombre: 'Región de prueba' };
const region2 = { idRegion: 9, nombre: 'Segunda región' };
const comuna = { idComuna: 14, nombre: 'Comuna de prueba', region };
const comuna2 = { idComuna: 15, nombre: 'Segunda comuna', region: region2 };
const direccion = { idDireccion: 7, calle: 'Calle ficticia', numero: '42', comuna };
const usuario = { idUsuario: 19, nombre: 'Cliente', apellido: 'Ficticio', correo: 'cliente@example.invalid',
  rol: { idRol: 2, nombre: 'CLIENTE' }, direcciones: [direccion] };
const categoria = { idCategoria: 17, nombre: 'Camisetas REST' };
const equipo = { idEquipo: 21, nombre: 'Club REST' };
const producto = { idProducto: 55, nombre: 'Producto existente', precio: 12000, stock: 4, categoria, equipo, imagenes: [] };
const estado = { idEstado: 11, nombre: 'Pendiente' };
const envio = { idMetodoEnvio: 33, nombre: 'Despacho', costo: 2900 };
const pago = { idMetodoPago: 44, nombre: 'Transferencia' };
const venta = { idVenta: 99, fecha: '2026-11-28T11:15:00', total: 26900,
  usuario, direccion, estado, metodoEnvio: envio, metodoPago: pago,
  detalles: [{ idDetalle: 20, cantidad: 2, precioUnitario: 12000, producto }] };

function json(datos, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(datos), { status });
}

function cambiar(campo, valor) {
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } });
}

describe('Flujos REST con transporte simulado', () => {
  const servicios = crearServiciosRest({ urlBase: base, solicitarRestringido: crearClienteApi(base) });
  let peticion;
  let lista;
  let responderVenta;
  let responderRegistro;
  let rolActual;
  let token;

  beforeEach(() => {
    lista = [producto];
    rolActual = 'CLIENTE';
    token = null;
    responderVenta = () => json(venta, 201);
    responderRegistro = () => json(usuario, 201);
    peticion = spyOn(window, 'fetch').and.callFake(async (url, opciones) => {
      const ruta = url.slice(base.length + 1);
      const { method, body } = opciones;
      if (method === 'POST' && ruta === 'usuarios/login') {
        const claims = { sub: usuario.correo, idUsuario: 19, rol: rolActual, exp: Math.floor(Date.now() / 1000) + 180 };
        token = `cabecera.${btoa(JSON.stringify(claims)).replace(/=+$/, '')}.firma-ficticia`;
        return json({ token, idUsuario: 19, nombre: usuario.nombre, correo: usuario.correo, rol: rolActual });
      }
      if (method === 'POST' && ruta === 'ventas') return responderVenta();
      if (method === 'POST' && ruta === 'usuarios/registro') return responderRegistro();
      if (method === 'POST' && ruta === 'productos') {
        lista = [...lista, { ...producto, idProducto: 56, nombre: JSON.parse(body).nombre }];
        return json({ idProducto: 56 }, 201);
      }
      if (method === 'PUT' && ruta === 'productos/56') {
        lista = lista.map((p) => p.idProducto === 56 ? { ...p, nombre: JSON.parse(body).nombre } : p);
        return json({ idProducto: 56 });
      }
      if (method === 'DELETE' && ruta === 'productos/56') {
        lista = lista.filter((p) => p.idProducto !== 56);
        return json(null, 204);
      }
      const respuestas = {
        productos: lista, 'productos/55': producto, 'catalogos/categorias': [categoria], 'catalogos/equipos': [equipo],
        usuarios: [usuario], 'usuarios/19': { ...usuario, rol: { ...usuario.rol, nombre: rolActual } },
        'ubicaciones/regiones': [region, region2], 'ubicaciones/regiones/8/comunas': [comuna], 'ubicaciones/regiones/9/comunas': [comuna2],
        'ventas/catalogos/estados': [estado], 'ventas/catalogos/metodos-envio': [envio], 'ventas/catalogos/metodos-pago': [pago],
        'ventas/usuario/19': [venta], ventas: [venta],
      };
      return Object.hasOwn(respuestas, ruta) && method === 'GET' ? json(respuestas[ruta]) : json({}, 404);
    });
  });

  afterEach(() => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  });

  function cuerpoDe(metodo, ruta) {
    const [, opciones] = peticion.calls.allArgs().find(([url, args]) => url === `${base}/${ruta}` && args.method === metodo);
    return JSON.parse(opciones.body);
  }

  it('crea, actualiza y confirma el borrado, recargando el listado tras cada éxito', async () => {
    render(<MemoryRouter><AdminProductsApi servicios={servicios} puedeEditar /></MemoryRouter>);
    await screen.findByRole('link', { name: 'Producto existente' });
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }));
    await screen.findByRole('option', { name: equipo.nombre });
    cambiar('Nombre', 'Creado REST'); cambiar('Precio', '12000'); cambiar('Stock', '4');
    cambiar('Categoría', '17'); cambiar('Equipo', '21');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));
    expect(await screen.findByRole('link', { name: 'Creado REST' })).toBeTruthy();
    expect(cuerpoDe('POST', 'productos')).toEqual({ nombre: 'Creado REST', precio: 12000, stock: 4, categoria: { idCategoria: 17 }, equipo: { idEquipo: 21 } });

    fireEvent.click(screen.getByRole('button', { name: 'Editar Creado REST' }));
    const formulario = await screen.findByRole('form', { name: 'Editar producto API' });
    fireEvent.change(within(formulario).getByLabelText('Nombre'), { target: { value: 'Editado REST' } });
    fireEvent.click(within(formulario).getByRole('button', { name: 'Guardar producto' }));
    expect(await screen.findByRole('link', { name: 'Editado REST' })).toBeTruthy();
    expect(cuerpoDe('PUT', 'productos/56').nombre).toBe('Editado REST');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Editado REST' }));
    expect(peticion.calls.allArgs().some(([, opciones]) => opciones.method === 'DELETE')).toBeFalse();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));
    await waitFor(() => {
      if (screen.queryByRole('link', { name: 'Editado REST' })) throw new Error('La fila aún está visible.');
    });
    expect(peticion).toHaveBeenCalledWith(`${base}/productos/56`, jasmine.objectContaining({ method: 'DELETE' }));
    await screen.findByRole('link', { name: 'Producto existente' });
  });

  it('mantiene en lectura el listado para una sesión sin permiso de escritura', async () => {
    render(<MemoryRouter><AdminProductsApi servicios={servicios} /></MemoryRouter>);
    expect(await screen.findByRole('link', { name: 'Producto existente' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Nuevo|Editar|Eliminar/ })).toBeNull();
    expect(peticion.calls.allArgs().every(([, opciones]) => opciones.method === 'GET')).toBeTrue();
  });

  it('consulta usuarios por lista y por ID, sin ofrecer modificación ni eliminación', async () => {
    render(<MemoryRouter><UsuariosApi servicio={servicios.usuarios} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('link', { name: 'Cliente Ficticio' }));
    expect(await screen.findByText(usuario.correo)).toBeTruthy();
    expect(peticion).toHaveBeenCalledWith(`${base}/usuarios/19`, jasmine.objectContaining({ method: 'GET' }));
    expect(screen.queryByRole('button', { name: /Editar|Eliminar/ })).toBeNull();
  });

  async function llenarRegistro() {
    render(<RegisterApi catalogos={servicios.catalogos} registrar={servicios.usuarios.registrar} />);
    await screen.findByRole('option', { name: region.nombre });
    cambiar('Región', '8');
    await screen.findByRole('option', { name: comuna.nombre });
    cambiar('Comuna', '14');
    cambiar('Región', '9');
    await screen.findByRole('option', { name: comuna2.nombre });
    expect(screen.getByLabelText('Comuna').value).toBe('');
    cambiar('Comuna', '15'); cambiar('Nombre', 'Cliente'); cambiar('Apellidos', 'Ficticio');
    cambiar('Correo', 'cliente.prueba@gmail.com'); cambiar('Calle', 'Calle ficticia'); cambiar('Número', '42');
    cambiar('Contraseña', 'simulada');
  }

  it('reinicia la comuna al cambiar región y registra el RUN y la dirección sin asignar un rol', async () => {
    await llenarRegistro();
    cambiar('RUN', '1000005k');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(await screen.findByText('Registro confirmado.')).toBeTruthy();
    const cuerpo = cuerpoDe('POST', 'usuarios/registro');
    expect(cuerpo.run).toBe('1000005K');
    expect(cuerpo.rol).toBeUndefined();
    expect(cuerpo.password).toBe('simulada');
    expect(cuerpo.direcciones[0]).toEqual({ calle: 'Calle ficticia', numero: '42', detalle: '', comuna: { idComuna: 15 } });
    expect(localStorage.length).toBe(0);
  });

  it('indica el error de módulo 11 sin enviar el formulario', async () => {
    await llenarRegistro();
    cambiar('RUN', '10000050');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await screen.findByText('El dígito verificador no corresponde a este RUN.');
    expect(screen.getByLabelText('RUN').getAttribute('aria-invalid')).toBe('true');
    expect(peticion.calls.allArgs().every(([, opciones]) => opciones.method === 'GET')).toBeTrue();
  });

  it('reutiliza las reglas académicas de registro antes de enviar datos', async () => {
    await llenarRegistro();
    cambiar('RUN', '1000005K');
    cambiar('Nombre', 'N'.repeat(51));
    cambiar('Apellidos', 'A'.repeat(101));
    cambiar('Correo', 'cuenta@example.invalid');
    cambiar('Contraseña', '123');
    cambiar('Calle', 'C'.repeat(301));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await screen.findByText('El nombre no puede superar los 50 caracteres.');
    expect(screen.getByText('Los apellidos no pueden superar los 100 caracteres.')).toBeTruthy();
    expect(screen.getByText(/Usa un correo terminado/)).toBeTruthy();
    expect(screen.getByText('La contraseña debe tener entre 4 y 10 caracteres.')).toBeTruthy();
    expect(screen.getByText('La dirección no puede superar los 300 caracteres.')).toBeTruthy();
    expect(peticion.calls.allArgs().every(([, opciones]) => opciones.method === 'GET')).toBeTrue();
  });

  it('señala un RUN duplicado y conserva la dirección para corregir el registro', async () => {
    responderRegistro = () => json({ codigo: 'RUN_DUPLICADO' }, 409);
    await llenarRegistro();
    cambiar('RUN', '1000005K');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await screen.findByText('Ya existe una cuenta con ese RUN.');
    expect(screen.getByLabelText('Calle').value).toBe('Calle ficticia');
    expect(screen.queryByText('Registro confirmado.')).toBeNull();
  });

  function abrirCheckout(onVaciarCarrito, direcciones = [{ id: 7, calle: direccion.calle, numero: direccion.numero }]) {
    return render(<MemoryRouter initialEntries={['/checkout']}><Routes>
      <Route path="/checkout" element={<Checkout usuario={{ id: 19, nombre: 'Cliente Ficticio', direcciones }}
        carrito={[{ id: 55, cantidad: 2, precio: 12000, stock: 4, nombre: producto.nombre }]} servicios={servicios} onVaciarCarrito={onVaciarCarrito} />} />
      <Route path="/pago-exitoso" element={<PaymentSuccess demo={false} usuario={{ id: 19 }} />} />
    </Routes></MemoryRouter>);
  }

  async function completarCheckout() {
    await screen.findByRole('option', { name: /Despacho/ });
    cambiar('Dirección de envío', '7'); cambiar('Método de envío', '33'); cambiar('Método de pago', '44');
    const form = screen.getByRole('form', { name: 'Confirmar compra' });
    fireEvent.submit(form);
    return form;
  }

  it('identifica solo la dirección y el estado faltantes cuando existen pago y envío', async () => {
    spyOn(servicios.catalogos, 'estados').and.resolveTo([{ id: 3, nombre: 'PAGADO' }]);
    abrirCheckout(jasmine.createSpy('vaciar'), []);
    await screen.findByText(/Falta el estado inicial PENDIENTE/);
    expect(within(screen.getByRole('status')).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Tu cuenta no tiene una dirección de envío registrada.',
      'Falta el estado inicial PENDIENTE en el catálogo de ventas.',
    ]);
    expect(screen.queryByRole('button', { name: 'Registrar venta' })).toBeNull();
    expect(peticion.calls.allArgs().every(([, opciones]) => opciones.method === 'GET')).toBeTrue();
  });

  for (const [metodo, mensaje] of [
    ['metodosEnvio', 'No hay métodos de envío disponibles.'],
    ['metodosPago', 'No hay métodos de pago disponibles.'],
  ]) {
    it(`identifica la falta de ${metodo} aunque el resto esté disponible`, async () => {
      spyOn(servicios.catalogos, metodo).and.resolveTo([]);
      abrirCheckout(jasmine.createSpy('vaciar'));
      await screen.findByText(mensaje);
      expect(within(screen.getByRole('status')).getAllByRole('listitem').length).toBe(1);
      expect(screen.queryByRole('form', { name: 'Confirmar compra' })).toBeNull();
    });
  }

  it('impide el doble envío y confirma el ID y total del servidor antes de vaciar', async () => {
    const vaciar = jasmine.createSpy('vaciar');
    let confirmar;
    responderVenta = () => new Promise((resolve) => { confirmar = resolve; });
    abrirCheckout(vaciar);
    const form = await completarCheckout();
    await waitFor(() => {
      if (!confirmar) throw new Error('Aún no se ha enviado la orden.');
    });
    await act(async () => { fireEvent.submit(form); });
    expect(screen.getByRole('button', { name: 'Registrando…' }).disabled).toBeTrue();
    expect(screen.getByLabelText('Dirección de envío').disabled).toBeTrue();
    expect(vaciar).not.toHaveBeenCalled();
    confirmar(json({ idVenta: 99, fecha: venta.fecha, total: 27500 }, 201));
    expect(await screen.findByRole('heading', { name: 'Venta registrada' })).toBeTruthy();
    expect(screen.getByText('Orden #99')).toBeTruthy();
    expect(screen.getByText('Total registrado: $27.500')).toBeTruthy();
    expect(vaciar).toHaveBeenCalledTimes(1);
    expect(peticion.calls.allArgs().filter(([, args]) => args.method === 'POST').length).toBe(1);
    expect(cuerpoDe('POST', 'ventas')).toEqual({ usuario: { idUsuario: 19 }, direccion: { idDireccion: 7 },
      estado: { idEstado: 11 }, metodoEnvio: { idMetodoEnvio: 33 }, metodoPago: { idMetodoPago: 44 },
      detalles: [{ producto: { idProducto: 55 }, cantidad: 2 }] });
  });

  it('conserva el carrito al fallar la venta', async () => {
    const vaciar = jasmine.createSpy('vaciar');
    responderVenta = () => json({ mensaje: 'No disponible' }, 400);
    abrirCheckout(vaciar);
    await completarCheckout();
    expect(await screen.findByText(/Tu carrito se conservó/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Registrar venta' }).disabled).toBeFalse();
    expect(screen.getByText('2 × Producto existente · $24.000')).toBeTruthy();
    expect(vaciar).not.toHaveBeenCalled();
  });

  it('pide revisar el carrito si cambió el precio y evita el POST', async () => {
    const vaciar = jasmine.createSpy('vaciar');
    lista = [{ ...producto, precio: 18000 }];
    abrirCheckout(vaciar);
    await completarCheckout();
    expect(await screen.findByText(/El precio o el stock cambió/)).toBeTruthy();
    expect(peticion.calls.allArgs().some(([, args]) => args.method === 'POST')).toBeFalse();
    expect(vaciar).not.toHaveBeenCalled();
  });

  it('muestra únicamente el historial del usuario autenticado y reutiliza el detalle', async () => {
    render(<MemoryRouter initialEntries={['/mis-compras/99']}><Routes>
      <Route path="/mis-compras/:id?" element={<MisCompras usuario={{ id: 19 }} ventas={servicios.ventas} />} />
    </Routes></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Orden #99' })).toBeTruthy();
    expect(peticion).toHaveBeenCalledOnceWith(`${base}/ventas/usuario/19`, jasmine.objectContaining({ method: 'GET' }));
  });

  async function iniciarSesion() {
    const form = await screen.findByRole('form', { name: 'Inicio de sesión API' });
    cambiar('Correo', usuario.correo);
    cambiar('Contraseña', 'simulada');
    fireEvent.submit(form);
  }

  it('conecta checkout e historial propio, restaura por perfil y elimina el JWT al salir', async () => {
    window.history.replaceState(null, '', '#/checkout');
    localStorage.setItem('cgs_carrito_api', JSON.stringify([{ id: 55, cantidad: 2 }]));
    const vista = render(<App modo="api" urlBase={base} />);
    fireEvent.click(await screen.findByRole('link', { name: 'Inicia sesión para continuar' }));
    await iniciarSesion();
    fireEvent.click(await screen.findByRole('link', { name: 'Continuar' }));
    await completarCheckout();
    expect(await screen.findByRole('heading', { name: 'Venta registrada' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Mis compras' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Ver orden #99' }));
    expect(await screen.findByRole('heading', { name: 'Orden #99' })).toBeTruthy();
    vista.unmount();
    render(<App modo="api" urlBase={base} />);
    expect(await screen.findByRole('heading', { name: 'Orden #99' })).toBeTruthy();

    const llamadas = peticion.calls.allArgs();
    const privadas = llamadas.filter(([url]) => /\/(ventas(?:\/|$)|usuarios\/19$)/.test(url));
    expect(privadas.length).toBeGreaterThan(5);
    expect(privadas.every(([, init]) => init.headers.get('Authorization') === `Bearer ${token}`)).toBeTrue();
    expect(llamadas.filter(([url]) => url.endsWith('/usuarios/19')).length).toBe(2);
    expect(llamadas.filter(([url]) => url.endsWith('/usuarios/login')).length).toBe(1);
    expect(llamadas.find(([url]) => url.endsWith('/usuarios/login'))[1].headers.has('Authorization')).toBeFalse();
    expect(localStorage.getItem('cgs_carrito_api')).toBe('[]');

    fireEvent.click(screen.getByRole('button', { name: /Cerrar sesión/ }));
    expect(await screen.findByRole('link', { name: 'Inicia sesión para consultar tus compras' })).toBeTruthy();
    expect(sessionStorage.getItem(`cgs_jwt:${base}`)).toBeNull();
  });

  for (const rol of ['ADMIN', 'VENDEDOR']) {
    it(`conecta el panel API y aplica los permisos de ${rol}`, async () => {
      rolActual = rol;
      window.history.replaceState(null, '', '#/login');
      render(<App modo="api" urlBase={base} />);
      await iniciarSesion();
      if (rol === 'ADMIN') {
        fireEvent.click(await screen.findByRole('link', { name: 'Continuar' }));
      }
      const menu = within(await screen.findByRole('navigation', { name: 'Módulos de administración' }));
      fireEvent.click(menu.getByRole('link', { name: 'Productos' }));
      expect(await screen.findByRole('link', { name: producto.nombre })).toBeTruthy();
      expect(Boolean(screen.queryByRole('button', { name: 'Nuevo producto' }))).toBe(rol === 'ADMIN');
      expect(Boolean(menu.queryByRole('link', { name: 'Usuarios' }))).toBe(rol === 'ADMIN');
      fireEvent.click(menu.getByRole('link', { name: 'Órdenes' }));
      expect(await screen.findByRole('link', { name: 'Ver orden #99' })).toBeTruthy();
      const [, init] = peticion.calls.allArgs().find(([url]) => url.endsWith('/ventas'));
      expect(init.headers.get('Authorization')).toBe(`Bearer ${token}`);
    });
  }

  it('elimina el JWT al vencer y rechaza una recarga con una copia expirada', async () => {
    jasmine.clock().install();
    jasmine.clock().mockDate();
    const sesion = crearSesionApi(crearProveedorJwt({ urlBase: base }));
    try {
      await sesion.iniciar({ correo: usuario.correo, clave: 'simulada' });
      expect(sesion.leer().estado).toBe('autenticada');
      jasmine.clock().tick(181000);
      expect(sesion.leer().estado).toBe('expirada');
      const clave = `cgs_jwt:${base}`;
      expect(sessionStorage.getItem(clave)).toBeNull();
      sessionStorage.setItem(clave, token);
      expect(await sesion.restaurar()).toBeFalse();
      expect(sesion.leer().estado).toBe('expirada');
      expect(peticion).toHaveBeenCalledTimes(2);
      expect(sessionStorage.getItem(clave)).toBeNull();
    } finally {
      sesion.cancelar();
      jasmine.clock().uninstall();
    }
  });
});
