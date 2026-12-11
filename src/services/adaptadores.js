import { nombreDeRol } from '../data/permisos';
import { normalizarRun } from '../utils/validaciones';

function respuestaInvalida(campo) {
  return new TypeError(`Respuesta de la API inválida: ${campo}.`);
}

function objeto(valor, campo) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) throw respuestaInvalida(campo);
  return valor;
}

function texto(valor, campo) {
  if (typeof valor !== 'string') throw respuestaInvalida(campo);
  return valor;
}

function entero(valor, campo) {
  if (!Number.isSafeInteger(valor)) throw respuestaInvalida(campo);
  return valor;
}

function idRespuesta(valor, campo) {
  if (entero(valor, campo) < 1) throw respuestaInvalida(campo);
  return valor;
}

export function adaptarLista(datos, adaptar, campo = 'lista') {
  if (!Array.isArray(datos)) throw respuestaInvalida(campo);
  return datos.map((dato) => adaptar(dato));
}

export function adaptarCatalogo(datos, campoId) {
  const { [campoId]: id, nombre } = objeto(datos, campoId);
  return { id: idRespuesta(id, campoId), nombre: texto(nombre, 'nombre') };
}

export function adaptarConfirmacion(datos, campoId) {
  return { id: idRespuesta(objeto(datos, campoId)[campoId], campoId) };
}

export function adaptarVentaRegistrada(datos) {
  return {
    ...adaptarConfirmacion(datos, 'idVenta'),
    fecha: texto(datos.fecha, 'fecha'),
    total: entero(datos.total, 'total'),
  };
}

export function adaptarComuna(datos) {
  const comuna = adaptarCatalogo(datos, 'idComuna');
  return { ...comuna, region: adaptarCatalogo(datos.region, 'idRegion') };
}

export function adaptarMetodoEnvio(datos) {
  const metodo = adaptarCatalogo(datos, 'idMetodoEnvio');
  return { ...metodo, costo: entero(datos.costo, 'costo') };
}

export function urlImagen(url, origen) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const destino = new URL(url, origen);
    if (!['http:', 'https:'].includes(destino.protocol) || destino.username || destino.password) return null;
    const servidorLocal = ['localhost', '127.0.0.1', '[::1]'].includes(destino.hostname);
    if (origen && servidorLocal && destino.pathname.startsWith('/img/')) {
      const imagen = new URL(origen);
      if (!['http:', 'https:'].includes(imagen.protocol) || imagen.username || imagen.password) return null;
      imagen.pathname = destino.pathname;
      imagen.search = destino.search;
      imagen.hash = destino.hash;
      return imagen.href;
    }
    return destino.href;
  } catch {
    return null;
  }
}

export function adaptarProducto(datos, origenImagenes) {
  const producto = objeto(datos, 'producto');
  const categoria = adaptarCatalogo(producto.categoria, 'idCategoria');
  const equipo = adaptarCatalogo(producto.equipo, 'idEquipo');
  const imagenes = adaptarLista(producto.imagenes ?? [], (dato) => {
    const { idImagen, url } = objeto(dato, 'imagen');
    return { id: idRespuesta(idImagen, 'idImagen'), url: texto(url, 'url'), src: urlImagen(url, origenImagenes) };
  }, 'imagenes');
  return {
    id: idRespuesta(producto.idProducto, 'idProducto'),
    nombre: texto(producto.nombre, 'nombre'),
    precio: entero(producto.precio, 'precio'),
    stock: entero(producto.stock, 'stock'),
    categoria: categoria.nombre,
    idCategoria: categoria.id,
    equipo: equipo.nombre,
    idEquipo: equipo.id,
    imagen: imagenes.find(({ src }) => src)?.src ?? null,
    imagenes,
  };
}

function adaptarDireccion(datos) {
  const { idDireccion, calle, numero, detalle, comuna } = objeto(datos, 'direccion');
  return {
    id: idRespuesta(idDireccion, 'idDireccion'),
    calle: texto(calle, 'calle'),
    numero: texto(numero, 'numero'),
    detalle: detalle == null ? null : texto(detalle, 'detalle'),
    comuna: adaptarComuna(comuna),
  };
}

export function adaptarUsuario(datos) {
  const usuario = objeto(datos, 'usuario');
  const rol = adaptarCatalogo(usuario.rol, 'idRol');
  const direcciones = adaptarLista(usuario.direcciones ?? [], adaptarDireccion, 'direcciones');
  const principal = direcciones[0];
  return {
    id: idRespuesta(usuario.idUsuario, 'idUsuario'),
    nombre: texto(usuario.nombre, 'nombre'),
    apellidos: texto(usuario.apellido, 'apellido'),
    correo: texto(usuario.correo, 'correo'),
    tipo: nombreDeRol(rol),
    rol,
    direccion: principal ? `${principal.calle} ${principal.numero}${principal.detalle ? `, ${principal.detalle}` : ''}` : '',
    comuna: principal?.comuna.nombre ?? '',
    region: principal?.comuna.region.id ?? null,
    direcciones,
  };
}

export function adaptarVenta(datos, origenImagenes) {
  const venta = objeto(datos, 'venta');
  return {
    id: idRespuesta(venta.idVenta, 'idVenta'),
    fecha: texto(venta.fecha, 'fecha'),
    total: entero(venta.total, 'total'),
    usuario: adaptarUsuario(venta.usuario),
    direccion: adaptarDireccion(venta.direccion),
    estado: adaptarCatalogo(venta.estado, 'idEstado'),
    metodoEnvio: adaptarMetodoEnvio(venta.metodoEnvio),
    metodoPago: adaptarCatalogo(venta.metodoPago, 'idMetodoPago'),
    detalles: adaptarLista(venta.detalles, (dato) => {
      const { idDetalle, cantidad, precioUnitario, producto } = objeto(dato, 'detalle de venta');
      return {
        id: idRespuesta(idDetalle, 'idDetalle'),
        cantidad: entero(cantidad, 'cantidad'),
        precioUnitario: entero(precioUnitario, 'precioUnitario'),
        producto: adaptarProducto(producto, origenImagenes),
      };
    }, 'detalles'),
  };
}

function enteroEntrada(valor, campo, min, max) {
  const numero = typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : valor;
  if (!Number.isSafeInteger(numero) || numero < min || numero > max) throw new TypeError(`${campo} inválido.`);
  return numero;
}

export function idEntrada(valor, campo = 'Identificador') {
  return enteroEntrada(valor, campo, 1, Number.MAX_SAFE_INTEGER);
}

function textoEntrada(valor, campo) {
  if (typeof valor !== 'string' || !valor.trim()) throw new TypeError(`${campo} inválido.`);
  return valor;
}

export function prepararProducto({ nombre, precio, stock, idCategoria, idEquipo, imagenes }) {
  const producto = {
    nombre: textoEntrada(nombre, 'Nombre'),
    precio: enteroEntrada(precio, 'Precio', 0, 2147483647),
    stock: enteroEntrada(stock, 'Stock', 0, 2147483647),
    categoria: { idCategoria: idEntrada(idCategoria, 'Categoría') },
    equipo: { idEquipo: idEntrada(idEquipo, 'Equipo') },
  };
  if (imagenes !== undefined) {
    if (!Array.isArray(imagenes)) throw new TypeError('Imágenes inválidas.');
    producto.imagenes = imagenes.map(({ url }) => ({ url: textoEntrada(url, 'URL de imagen') }));
  }
  return producto;
}

export function prepararLogin({ correo, clave }) {
  return { correo: textoEntrada(correo, 'Correo'), password: textoEntrada(clave, 'Clave') };
}

export function adaptarAuth(datos) {
  const { token, idUsuario, nombre, correo, rol } = objeto(datos, 'AuthResponse');
  return {
    token: texto(token, 'token'),
    id: idRespuesta(idUsuario, 'idUsuario'),
    nombre: texto(nombre, 'nombre'),
    correo: texto(correo, 'correo'),
    rol: texto(rol, 'rol'),
  };
}

export function prepararRegistro(datos) {
  const { nombre, apellidos, direcciones } = datos;
  const usuario = {
    ...prepararLogin(datos),
    run: normalizarRun(datos.run),
    nombre: textoEntrada(nombre, 'Nombre'),
    apellido: textoEntrada(apellidos, 'Apellido'),
  };
  if (direcciones !== undefined) {
    if (!Array.isArray(direcciones)) throw new TypeError('Direcciones inválidas.');
    usuario.direcciones = direcciones.map(({ calle, numero, detalle, idComuna }) => ({
      calle: textoEntrada(calle, 'Calle'),
      numero: textoEntrada(numero, 'Número'),
      ...(detalle == null ? {} : { detalle }),
      comuna: { idComuna: idEntrada(idComuna, 'Comuna') },
    }));
  }
  return usuario;
}

export function prepararVenta({ idUsuario, idDireccion, idEstado, idMetodoEnvio, idMetodoPago, detalles }) {
  if (!Array.isArray(detalles) || !detalles.length) throw new TypeError('Detalles de venta inválidos.');
  return {
    usuario: { idUsuario: idEntrada(idUsuario, 'Usuario') },
    direccion: { idDireccion: idEntrada(idDireccion, 'Dirección') },
    estado: { idEstado: idEntrada(idEstado, 'Estado') },
    metodoEnvio: { idMetodoEnvio: idEntrada(idMetodoEnvio, 'Método de envío') },
    metodoPago: { idMetodoPago: idEntrada(idMetodoPago, 'Método de pago') },
    detalles: detalles.map(({ idProducto, cantidad }) => ({
      producto: { idProducto: idEntrada(idProducto, 'Producto') },
      cantidad: enteroEntrada(cantidad, 'Cantidad', 1, 2147483647),
    })),
  };
}
