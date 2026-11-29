import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { crearClienteApi } from '../../services/api';
import { crearServiciosRest } from '../../services/rest';
import AdminProductsApi from '../../pages/AdminProductsApi';
import UsuariosApi from '../../pages/UsuariosApi';
import RegisterApi from '../../pages/RegisterApi';
import Checkout from '../../pages/Checkout';
import PaymentSuccess from '../../pages/PaymentSuccess';
import MisCompras from '../../pages/MisCompras';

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

  beforeEach(() => {
    lista = [producto];
    responderVenta = () => json(venta, 201);
    peticion = spyOn(window, 'fetch').and.callFake(async (url, opciones) => {
      const ruta = url.slice(base.length + 1);
      const { method, body } = opciones;
      if (method === 'POST' && ruta === 'ventas') return responderVenta();
      if (method === 'POST' && ruta === 'usuarios/registro') return json(usuario, 201);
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
        usuarios: [usuario], 'usuarios/19': usuario,
        'ubicaciones/regiones': [region, region2], 'ubicaciones/regiones/8/comunas': [comuna], 'ubicaciones/regiones/9/comunas': [comuna2],
        'ventas/catalogos/estados': [estado], 'ventas/catalogos/metodos-envio': [envio], 'ventas/catalogos/metodos-pago': [pago],
        'ventas/usuario/19': [venta],
      };
      return Object.hasOwn(respuestas, ruta) && method === 'GET' ? json(respuestas[ruta]) : json({}, 404);
    });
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

  it('reinicia la comuna al cambiar región y registra una dirección sin asignar un rol', async () => {
    render(<RegisterApi catalogos={servicios.catalogos} registrar={servicios.usuarios.registrar} />);
    await screen.findByRole('option', { name: region.nombre });
    cambiar('Región', '8');
    await screen.findByRole('option', { name: comuna.nombre });
    cambiar('Comuna', '14');
    cambiar('Región', '9');
    await screen.findByRole('option', { name: comuna2.nombre });
    expect(screen.getByLabelText('Comuna').value).toBe('');
    cambiar('Comuna', '15'); cambiar('Nombre', 'Cliente'); cambiar('Apellidos', 'Ficticio');
    cambiar('Correo', usuario.correo); cambiar('Calle', 'Calle ficticia'); cambiar('Número', '42');
    cambiar('Contraseña', 'simulada');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(await screen.findByText('Registro confirmado.')).toBeTruthy();
    const cuerpo = cuerpoDe('POST', 'usuarios/registro');
    expect(cuerpo.rol).toBeUndefined();
    expect(cuerpo.password).toBe('simulada');
    expect(cuerpo.direcciones[0]).toEqual({ calle: 'Calle ficticia', numero: '42', detalle: '', comuna: { idComuna: 15 } });
    expect(localStorage.length).toBe(0);
  });

  function abrirCheckout(onVaciarCarrito) {
    return render(<MemoryRouter initialEntries={['/checkout']}><Routes>
      <Route path="/checkout" element={<Checkout usuario={{ id: 19, nombre: 'Cliente Ficticio', direcciones: [{ id: 7, calle: direccion.calle, numero: direccion.numero }] }}
        carrito={[{ id: 55, cantidad: 2, precio: 12000, stock: 4, nombre: producto.nombre }]} servicios={servicios} onVaciarCarrito={onVaciarCarrito} />} />
      <Route path="/pago-exitoso" element={<PaymentSuccess demo={false} />} />
    </Routes></MemoryRouter>);
  }

  async function completarCheckout() {
    await screen.findByRole('option', { name: /Despacho/ });
    cambiar('Dirección de envío', '7'); cambiar('Método de envío', '33'); cambiar('Método de pago', '44');
    const form = screen.getByRole('form', { name: 'Confirmar compra' });
    fireEvent.submit(form);
    return form;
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
});
