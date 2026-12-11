import { crearClienteApi } from '../../services/api';
import { crearServiciosRest } from '../../services/rest';

const base = 'http://localhost:8081/api/v1';
const region = { idRegion: 11, nombre: 'Valparaíso' };
const comuna = { idComuna: 21, nombre: 'Quilpué', region };
const direccion = { idDireccion: 31, calle: 'Los Robles', numero: '45-B', detalle: 'Depto 3', comuna };
const categoria = { idCategoria: 41, nombre: 'Camisetas' };
const equipo = { idEquipo: 51, nombre: 'Wanderers' };
const rol = { idRol: 61, nombre: 'CLIENTE' };
const estado = { idEstado: 71, nombre: 'Pendiente' };
const metodoEnvio = { idMetodoEnvio: 81, nombre: 'Despacho', costo: 2990 };
const metodoPago = { idMetodoPago: 91, nombre: 'Tarjeta' };

const producto = {
  idProducto: 101, nombre: 'Camiseta visitante', precio: 45000, stock: 7, categoria, equipo,
  imagenes: [
    { idImagen: 201, url: 'https://imagenes.invalid/camiseta.webp?v=2' },
    { idImagen: 202, url: '/media/diseño.webp' },
  ],
};
const usuario = {
  idUsuario: 301, nombre: 'Usuario', apellido: 'Simulado', correo: 'cliente@example.invalid', rol,
  direcciones: [direccion],
};
const venta = {
  idVenta: 401, fecha: '2026-11-29T12:00:00', total: 82990, usuario, direccion, estado, metodoEnvio, metodoPago,
  detalles: [{ idDetalle: 501, cantidad: 2, precioUnitario: 40000, producto }],
};

const datosProducto = {
  nombre: 'Camiseta visitante', precio: '45000', stock: '7', idCategoria: '41', idEquipo: 51,
  imagenes: [{ id: 201, url: 'https://imagenes.invalid/camiseta.webp?v=2' }],
  codigo: 'DEMO', descripcion: 'Demo', stockCritico: 2,
};
const cuerpoProducto = {
  nombre: producto.nombre, precio: 45000, stock: 7, categoria: { idCategoria: 41 }, equipo: { idEquipo: 51 },
  imagenes: [{ url: 'https://imagenes.invalid/camiseta.webp?v=2' }],
};
const credenciales = { correo: usuario.correo, clave: 'simulada' };
const datosRegistro = {
  ...credenciales, nombre: usuario.nombre, apellidos: usuario.apellido, tipo: 'Administrador',
  rol: { idRol: 62, nombre: 'ADMIN' }, run: ' 01000005k ', fechaNacimiento: '2000-01-01',
  direcciones: [{ calle: 'Los Robles', numero: '45-B', detalle: 'Depto 3', idComuna: '21' }],
};
const cuerpoRegistro = {
  run: '1000005K',
  correo: usuario.correo, password: 'simulada', nombre: usuario.nombre, apellido: usuario.apellido,
  direcciones: [{ calle: 'Los Robles', numero: '45-B', detalle: 'Depto 3', comuna: { idComuna: 21 } }],
};
const datosVenta = {
  idUsuario: '301', idDireccion: 31, idEstado: 71, idMetodoEnvio: 81, idMetodoPago: 91,
  total: 1, fecha: '2026-11-28T10:00:00', detalles: [{ idProducto: 101, cantidad: '2', precioUnitario: 1 }],
};
const cuerpoVenta = {
  usuario: { idUsuario: 301 }, direccion: { idDireccion: 31 }, estado: { idEstado: 71 },
  metodoEnvio: { idMetodoEnvio: 81 }, metodoPago: { idMetodoPago: 91 },
  detalles: [{ producto: { idProducto: 101 }, cantidad: 2 }],
};

describe('Servicios REST de ChileGol', () => {
  const solicitar = crearClienteApi(base);
  const servicios = crearServiciosRest({ solicitarRestringido: solicitar, urlBase: base });
  const { productos, usuarios, catalogos, ventas } = servicios;
  let peticion;

  beforeEach(() => {
    peticion = spyOn(window, 'fetch');
  });

  function responder(datos, status = 200) {
    peticion.and.resolveTo(new Response(datos == null ? null : JSON.stringify(datos), { status }));
  }

  const consultas = [
    ['productos', () => productos.listar(), [producto]],
    ['productos/101', () => productos.obtener('101'), producto],
    ['productos/categoria/41', () => productos.porCategoria(41), [producto]],
    ['productos/equipo/51', () => productos.porEquipo('51'), [producto]],
    ['usuarios', () => usuarios.listar(), [usuario]],
    ['usuarios/301', () => usuarios.obtener(301), usuario],
    ['catalogos/categorias', () => catalogos.categorias(), [categoria]],
    ['catalogos/equipos', () => catalogos.equipos(), [equipo]],
    ['ubicaciones/roles', () => catalogos.roles(), [rol]],
    ['ubicaciones/regiones', () => catalogos.regiones(), [region]],
    ['ubicaciones/regiones/11/comunas', () => catalogos.comunas('11'), [comuna]],
    ['ventas', () => ventas.listar(), [venta]],
    ['ventas/usuario/301', () => ventas.porUsuario(301), [venta]],
    ['ventas/catalogos/estados', () => catalogos.estados(), [estado]],
    ['ventas/catalogos/metodos-envio', () => catalogos.metodosEnvio(), [metodoEnvio]],
    ['ventas/catalogos/metodos-pago', () => catalogos.metodosPago(), [metodoPago]],
  ];

  for (const [ruta, consultar, respuesta] of consultas) {
    it(`consulta GET /${ruta} con un único prefijo`, async () => {
      responder(respuesta);
      const resultado = await consultar();
      const [url, opciones] = peticion.calls.mostRecent().args;
      expect(url).toBe(`${base}/${ruta}`);
      expect(opciones.method).toBe('GET');
      expect(opciones.body).toBeUndefined();
      expect(resultado).toBeTruthy();
    });
  }

  const escrituras = [
    ['POST', 'productos', () => productos.crear(datosProducto), cuerpoProducto,
      { ...cuerpoProducto, idProducto: 101 }, 201, { id: 101 }],
    ['PUT', 'productos/101', () => productos.actualizar(101, datosProducto), cuerpoProducto,
      { ...cuerpoProducto, idProducto: 101 }, 200, { id: 101 }],
    ['POST', 'usuarios/registro', () => usuarios.registrar(datosRegistro), cuerpoRegistro,
      { ...usuario, direcciones: cuerpoRegistro.direcciones }, 201, { id: 301 }],
    ['POST', 'usuarios/login', () => usuarios.login(credenciales), { correo: usuario.correo, password: 'simulada' },
      { token: 'jwt-simulado', idUsuario: 301, nombre: usuario.nombre, correo: usuario.correo, rol: 'CLIENTE' },
      200, { id: 301, token: 'jwt-simulado', nombre: usuario.nombre, correo: usuario.correo, rol: 'CLIENTE' }],
    ['POST', 'ventas', () => ventas.registrar(datosVenta), cuerpoVenta,
      { ...cuerpoVenta, idVenta: 401, fecha: venta.fecha, total: 82990 }, 201,
      { id: 401, fecha: venta.fecha, total: 82990 }],
  ];

  for (const [method, ruta, ejecutar, cuerpo, respuesta, status, confirmacion] of escrituras) {
    it(`envía el cuerpo contractual de ${method} /${ruta}`, async () => {
      responder(respuesta, status);
      const resultado = await ejecutar();
      const [url, opciones] = peticion.calls.mostRecent().args;
      expect(url).toBe(`${base}/${ruta}`);
      expect(opciones.method).toBe(method);
      expect(opciones.headers.get('Content-Type')).toBe('application/json');
      expect(JSON.parse(opciones.body)).toEqual(cuerpo);
      expect(resultado).toEqual(confirmacion);
    });
  }

  it('elimina con DELETE y conserva la respuesta vacía 204', async () => {
    responder(null, 204);
    expect(await productos.eliminar(101)).toBeNull();
    const [url, opciones] = peticion.calls.mostRecent().args;
    expect(url).toBe(`${base}/productos/101`);
    expect(opciones.method).toBe('DELETE');
    expect(opciones.body).toBeUndefined();
  });

  it('distingue entre conservar la colección de imágenes y reemplazarla por una vacía', async () => {
    const datos = { ...datosProducto, imagenes: undefined };
    responder(producto);
    await productos.actualizar(101, datos);
    expect(JSON.parse(peticion.calls.mostRecent().args[1].body).imagenes).toBeUndefined();
    responder({ ...producto, imagenes: [] });
    await productos.actualizar(101, { ...datos, imagenes: [] });
    expect(JSON.parse(peticion.calls.mostRecent().args[1].body).imagenes).toEqual([]);
  });

  it('adapta relaciones de producto y conserva los valores del servidor', async () => {
    responder({ ...producto, stock: 0 });
    expect(await productos.obtener(101)).toEqual({
      id: 101, nombre: producto.nombre, precio: 45000, stock: 0,
      categoria: 'Camisetas', idCategoria: 41, equipo: 'Wanderers', idEquipo: 51,
      imagen: 'https://imagenes.invalid/camiseta.webp?v=2',
      imagenes: [
        { id: 201, url: producto.imagenes[0].url, src: producto.imagenes[0].url },
        { id: 202, url: '/media/diseño.webp', src: 'http://localhost:8081/media/dise%C3%B1o.webp' },
      ],
    });
  });

  it('mantiene el dato de imagen y elige la primera URL HTTP(S) utilizable', async () => {
    responder({ ...producto, imagenes: [
      { idImagen: 201, url: 'javascript:alert(1)' },
      { idImagen: 202, url: 'http://cuenta@imagenes.invalid/foto.webp' },
      { idImagen: 203, url: 'media/camiseta.webp' },
    ] });
    const resultado = await productos.obtener(101);
    expect(resultado.imagen).toBe('http://localhost:8081/media/camiseta.webp');
    expect(resultado.imagenes.map(({ src }) => src)).toEqual([null, null, resultado.imagen]);
    expect(resultado.imagenes[0].url).toBe('javascript:alert(1)');
    responder({ ...producto, imagenes: null });
    expect(await productos.obtener(101)).toEqual(jasmine.objectContaining({ imagen: null, imagenes: [] }));
  });

  it('resuelve imágenes locales del catálogo bajo el origen público configurado', async () => {
    const apiPublica = crearServiciosRest({ urlBase: 'https://api.example.invalid/api/v1', solicitar });
    const ruta = '/img/camiseta.webp?v=2#foto';
    const urls = ['http://localhost:8081' + ruta, 'http://127.0.0.1:8081' + ruta,
      'http://[::1]:8081' + ruta, ruta, 'https://cdn.example.invalid' + ruta,
      'http://cuenta@localhost:8081' + ruta];
    responder({ ...producto, imagenes: urls.map((url, i) => ({ idImagen: i + 1, url })) });
    const resultado = await apiPublica.productos.obtener(101);
    const publica = 'https://api.example.invalid' + ruta;
    expect(resultado.imagen).toBe(publica);
    expect(resultado.imagenes.map(({ src }) => src)).toEqual([publica, publica, publica, publica, urls[4], null]);
    expect(resultado.imagenes.map(({ url }) => url)).toEqual(urls);
  });

  it('adapta el usuario y sus direcciones sin exponer contraseñas', async () => {
    responder({ ...usuario, password: 'simulada' });
    expect(await usuarios.obtener(301)).toEqual({
      id: 301, nombre: usuario.nombre, apellidos: 'Simulado', correo: usuario.correo,
      tipo: 'Cliente', rol: { id: 61, nombre: 'CLIENTE' }, direccion: 'Los Robles 45-B, Depto 3',
      comuna: 'Quilpué', region: 11, direcciones: [{
        id: 31, calle: 'Los Robles', numero: '45-B', detalle: 'Depto 3',
        comuna: { id: 21, nombre: 'Quilpué', region: { id: 11, nombre: 'Valparaíso' } },
      }],
    });
  });

  it('reconoce los roles por su nombre y conserva el ID real incluso en roles desconocidos', async () => {
    responder(['ADMIN', 'VENDEDOR', 'CLIENTE', 'OTRO'].map((nombre, indice) => ({
      ...usuario, rol: { idRol: 90 + indice, nombre }, direcciones: null,
    })));
    const lista = await usuarios.listar();
    expect(lista.map(({ tipo }) => tipo)).toEqual(['Administrador', 'Vendedor', 'Cliente', null]);
    expect(lista[3].rol).toEqual({ id: 93, nombre: 'OTRO' });
    expect(lista[3]).toEqual(jasmine.objectContaining({ direccion: '', comuna: '', region: null, direcciones: [] }));
  });

  it('conserva totales, fecha, relaciones y precios históricos de ventas', async () => {
    responder([venta]);
    const [resultado] = await ventas.porUsuario(301);
    expect(resultado).toEqual(jasmine.objectContaining({
      id: 401, fecha: venta.fecha, total: 82990, usuario: jasmine.objectContaining({ id: 301 }),
      direccion: jasmine.objectContaining({ id: 31 }), estado: { id: 71, nombre: 'Pendiente' },
      metodoEnvio: { id: 81, nombre: 'Despacho', costo: 2990 }, metodoPago: { id: 91, nombre: 'Tarjeta' },
      detalles: [{ id: 501, cantidad: 2, precioUnitario: 40000, producto: jasmine.objectContaining({ id: 101, precio: 45000 }) }],
    }));
  });

  it('adapta los catálogos con sus IDs, la región de la comuna y el costo de envío', async () => {
    responder([comuna]);
    expect(await catalogos.comunas(11)).toEqual([{ id: 21, nombre: 'Quilpué', region: { id: 11, nombre: 'Valparaíso' } }]);
    responder([metodoEnvio]);
    expect(await catalogos.metodosEnvio()).toEqual([{ id: 81, nombre: 'Despacho', costo: 2990 }]);
  });

  it('bloquea las operaciones privadas sin transporte restringido', async () => {
    const bloqueados = crearServiciosRest({ solicitar, urlBase: base });
    const operaciones = [
      () => bloqueados.productos.crear(datosProducto),
      () => bloqueados.productos.actualizar(101, datosProducto),
      () => bloqueados.productos.eliminar(101),
      () => bloqueados.usuarios.listar(),
      () => bloqueados.usuarios.obtener(301),
      () => bloqueados.catalogos.estados(),
      () => bloqueados.catalogos.metodosEnvio(),
      () => bloqueados.catalogos.metodosPago(),
      () => bloqueados.ventas.listar(),
      () => bloqueados.ventas.porUsuario(301),
      () => bloqueados.ventas.registrar(datosVenta),
    ];
    for (const operacion of operaciones) {
      await expectAsync(operacion()).toBeRejectedWithError(/Operación pendiente/);
    }
    expect(peticion).not.toHaveBeenCalled();
    responder([]);
    expect(await bloqueados.productos.listar()).toEqual([]);
  });

  it('valida IDs, relaciones y cantidades antes de enviar la solicitud', async () => {
    for (const id of [0, -1, '', '5/6', '1e4', '9007199254740993']) {
      await expectAsync(productos.obtener(id)).toBeRejectedWithError(TypeError, /Identificador/);
    }
    await expectAsync(productos.crear({ ...datosProducto, idEquipo: null })).toBeRejectedWithError(TypeError, /Equipo/);
    await expectAsync(usuarios.registrar({ ...datosRegistro, direcciones: [{
      calle: 'Los Robles', numero: '45-B', idComuna: '',
    }] })).toBeRejectedWithError(TypeError, /Comuna/);
    await expectAsync(ventas.registrar({ ...datosVenta, detalles: [{ idProducto: 101, cantidad: -1 }] }))
      .toBeRejectedWithError(TypeError, /Cantidad/);
    expect(peticion).not.toHaveBeenCalled();
  });

  it('rechaza RUN ausente, con separadores o con dígito incorrecto antes de hacer el POST', async () => {
    for (const run of ['', '1.000.005-K', '10000050', '0000000']) {
      await expectAsync(usuarios.registrar({ ...datosRegistro, run })).toBeRejectedWithError(TypeError, /RUN/);
    }
    expect(peticion).not.toHaveBeenCalled();
  });

  it('distingue listas vacías de respuestas sin contenido y rechaza formas incorrectas', async () => {
    responder([]);
    expect(await productos.listar()).toEqual([]);
    responder(null);
    await expectAsync(productos.listar()).toBeRejectedWithError(TypeError, /lista/);
    responder({ ...producto, idProducto: '101' });
    await expectAsync(productos.obtener(101)).toBeRejectedWithError(TypeError, /idProducto/);
    responder([{ ...venta, detalles: {} }]);
    await expectAsync(ventas.listar()).toBeRejectedWithError(TypeError, /detalles/);
    responder({ ...usuario, rol: null });
    await expectAsync(usuarios.obtener(301)).toBeRejectedWithError(TypeError, /idRol/);
  });

  it('propaga errores HTTP, JSON inválido y cancelación con su señal', async () => {
    peticion.and.resolveTo(new Response('Credenciales inválidas', { status: 401 }));
    await expectAsync(usuarios.login(credenciales)).toBeRejectedWith(jasmine.objectContaining({
      status: 401, detalle: 'Credenciales inválidas',
    }));
    responder(null);
    await expectAsync(usuarios.login(credenciales)).toBeRejectedWith(jasmine.objectContaining({ status: 401 }));
    peticion.and.resolveTo(new Response('<html>'));
    await expectAsync(productos.listar()).toBeRejectedWithError(/JSON inválido/);
    const cancelacion = new DOMException('Cancelada', 'AbortError');
    const { signal } = new AbortController();
    peticion.and.rejectWith(cancelacion);
    await expectAsync(catalogos.categorias({ signal })).toBeRejectedWith(cancelacion);
    expect(peticion.calls.mostRecent().args[1].signal).toBe(signal);
  });
});
