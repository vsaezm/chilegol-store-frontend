import { crearClienteApi, ErrorHttp } from '../../services/api';
import { crearServiciosRest } from '../../services/rest';
import { crearSesionApi, ErrorSesion } from '../../services/sesionApi';

const url = 'https://sesion.example.invalid/api/v1';
const cliente = { id: 7, nombre: 'Cliente ficticio', rol: 'CLIENTE', idDirecciones: [31] };

function crear(rol = 'CLIENTE') {
  return crearSesionApi({ restaurar: async () => ({ ...cliente, rol }), cerrar: async () => {} });
}

describe('Solicitudes privadas y ciclo de sesión API', () => {
  it('falla de forma cerrada mientras está comprobando o carece de proveedor', async () => {
    const transportar = jasmine.createSpy('transporte');
    for (const sesion of [crear(), crearSesionApi()]) {
      await expectAsync(sesion.proteger(transportar)('ventas')).toBeRejectedWith(jasmine.objectContaining({ status: 401 }));
    }
    expect(transportar).not.toHaveBeenCalled();
  });

  it('normaliza identidad sin retener credenciales ni campos desconocidos', async () => {
    const sesion = crearSesionApi({ restaurar: async () => ({ ...cliente, clave: 'solo-pruebas', dato: 'irrelevante' }) });
    await sesion.restaurar();
    expect(sesion.leer().identidad).toEqual({ id: 7, nombre: cliente.nombre, rol: 'Cliente', idDirecciones: [31] });
  });

  it('restringe el historial, el comprador y la dirección a la identidad comprobada', async () => {
    const sesion = crear();
    const transportar = jasmine.createSpy('transporte').and.resolveTo([]);
    const privado = sesion.proteger(transportar);
    await sesion.restaurar();
    const venta = { usuario: { idUsuario: 7 }, direccion: { idDireccion: 31 } };
    const prohibidos = [
      ['ventas/usuario/8', {}], ['ventas', {}],
      ['ventas', { method: 'POST', json: { ...venta, usuario: { idUsuario: 8 } } }],
      ['ventas', { method: 'POST', json: { ...venta, direccion: { idDireccion: 32 } } }],
    ];
    for (const [ruta, opciones] of prohibidos) {
      await expectAsync(privado(ruta, opciones)).toBeRejectedWith(jasmine.objectContaining({ status: 403 }));
    }
    expect(transportar).not.toHaveBeenCalled();
    await privado('ventas/usuario/7');
    await privado('ventas', { method: 'POST', json: venta });
    expect(transportar).toHaveBeenCalledTimes(2);
  });

  it('permite solo lectura administrativa de órdenes al vendedor y deniega roles desconocidos', async () => {
    const vendedor = crear('VENDEDOR');
    const desconocido = crear('OTRO');
    const transportar = jasmine.createSpy('transporte');
    await vendedor.restaurar();
    await desconocido.restaurar();
    await vendedor.proteger(transportar)('ventas');
    for (const [sesion, ruta, opciones] of [
      [vendedor, 'usuarios/7', {}], [vendedor, 'productos/7', { method: 'DELETE' }],
      [vendedor, 'ventas', { method: 'POST' }], [desconocido, 'ventas/usuario/7', {}],
    ]) {
      await expectAsync(sesion.proteger(transportar)(ruta, opciones)).toBeRejectedWith(jasmine.objectContaining({ status: 403 }));
    }
    expect(transportar).toHaveBeenCalledTimes(1);
  });

  it('preserva una sesión válida en HTTP 403, errores de red o cancelaciones', async () => {
    const peticion = spyOn(window, 'fetch');
    const sesion = crear('ADMIN');
    const privado = sesion.proteger(crearClienteApi(url));
    await sesion.restaurar();
    peticion.and.resolveTo(new Response(null, { status: 403 }));
    await expectAsync(privado('ventas')).toBeRejectedWith(jasmine.objectContaining({ status: 403 }));
    peticion.and.rejectWith(new TypeError('Sin conexión'));
    await expectAsync(privado('ventas')).toBeRejectedWithError(TypeError, 'Sin conexión');
    const controlador = new AbortController();
    controlador.abort();
    await expectAsync(privado('ventas', { signal: controlador.signal })).toBeRejectedWith(jasmine.objectContaining({ name: 'AbortError' }));
    expect(sesion.leer().estado).toBe('autenticada');
    expect(peticion).toHaveBeenCalledTimes(2);
  });

  it('invalida al recibir 401 en una venta y nunca repite el POST', async () => {
    const fetchFalso = spyOn(window, 'fetch').and.resolveTo(new Response(null, { status: 401 }));
    const sesion = crear();
    const { ventas } = crearServiciosRest({ solicitarRestringido: sesion.proteger(crearClienteApi(url)) });
    const datos = { idUsuario: 7, idDireccion: 31, idMetodoEnvio: 5, idMetodoPago: 6, idEstado: 8, detalles: [{ idProducto: 55, cantidad: 1 }] };
    await sesion.restaurar();
    await expectAsync(ventas.registrar(datos)).toBeRejectedWith(jasmine.objectContaining({ status: 401 }));
    expect(sesion.leer()).toEqual(jasmine.objectContaining({ estado: 'invalida', identidad: null }));
    await expectAsync(ventas.registrar(datos)).toBeRejectedWith(jasmine.objectContaining({ status: 401 }));
    expect(fetchFalso).toHaveBeenCalledOnceWith(`${url}/ventas`, jasmine.objectContaining({ method: 'POST' }));
  });

  it('solo clasifica expiración o revocación cuando el proveedor comunica el motivo', async () => {
    const sesion = crear('ADMIN');
    for (const [motivo, estado] of [['expirada', 'expirada'], ['revocada', 'invalida']]) {
      await sesion.restaurar();
      const rechazo = new ErrorSesion(motivo);
      const privado = sesion.proteger(jasmine.createSpy('transporte').and.rejectWith(rechazo));
      await expectAsync(privado('ventas')).toBeRejectedWith(rechazo);
      expect(sesion.leer().estado).toBe(estado);
    }
  });

  it('cancela peticiones privadas al cerrar y descarta una respuesta tardía', async () => {
    const sesion = crear();
    await sesion.restaurar();
    let resolver;
    let signal;
    const privado = sesion.proteger((ruta, opciones) => {
      signal = opciones.signal;
      return new Promise((resolve) => { resolver = resolve; });
    });
    const respuesta = privado('ventas/usuario/7');
    await sesion.cerrar();
    expect(signal.aborted).toBeTrue();
    resolver(['tardía']);
    await expectAsync(respuesta).toBeRejectedWith(jasmine.objectContaining({ name: 'AbortError' }));
    expect(sesion.leer().estado).toBe('sinSesion');
  });

  it('mantiene cerrado el acceso local cuando falla la comunicación al cerrar', async () => {
    const cerrar = jasmine.createSpy('cerrar').and.rejectWith(new TypeError('Sin conexión'));
    const sesion = crearSesionApi({ cerrar, restaurar: async () => cliente });
    await sesion.restaurar();
    expect(await sesion.cerrar()).toBeFalse();
    expect(sesion.leer()).toEqual({ estado: 'error', identidad: null, accion: 'cerrar' });
    cerrar.and.resolveTo();
    expect(await sesion.cerrar()).toBeTrue();
    expect(sesion.leer().estado).toBe('sinSesion');
  });

  it('un 401 tardío de la sesión anterior no invalida la nueva identidad', async () => {
    const sesion = crearSesionApi({ restaurar: async () => cliente, cerrar: async () => {},
      iniciar: async () => ({ ...cliente, id: 8, nombre: 'Segunda cuenta ficticia' }) });
    await sesion.restaurar();
    let rechazar;
    const privado = sesion.proteger(() => new Promise((resolve, reject) => { rechazar = reject; }));
    const respuesta = privado('ventas/usuario/7');
    await sesion.cerrar();
    await sesion.iniciar({});
    rechazar(new ErrorHttp(401, null));
    await expectAsync(respuesta).toBeRejectedWith(jasmine.objectContaining({ name: 'AbortError' }));
    expect(sesion.leer().estado).toBe('autenticada');
    expect(sesion.leer().identidad.id).toBe(8);
  });
});
