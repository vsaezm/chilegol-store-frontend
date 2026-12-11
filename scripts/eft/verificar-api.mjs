// Ejecutar solo con el contenedor local creado por iniciar-local.ps1.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.EFT_PRUEBA_LOCAL !== 'SI') throw new Error('Requiere EFT_PRUEBA_LOCAL=SI');
const docker = process.env.DOCKER_EXE || 'docker';
const contenedor = 'chilegol-eft-audit-20261211';
const sql = (query) => execFileSync(docker, ['exec', contenedor, 'psql', '-U', 'postgres', '-d', 'chilegol_eft', '-v', 'ON_ERROR_STOP=1', '-Atc', query], { encoding: 'utf8' }).trim();
assert.equal(sql('select current_database()'), 'chilegol_eft');
const base = 'http://localhost:8081';
async function api(ruta, status = 200, method = 'GET', data, token) {
  const response = await fetch(base + ruta, { method, headers: {
    ...(data ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }, ...(data ? { body: JSON.stringify(data) } : {}) });
  assert.equal(response.status, status, `${method} ${ruta}`);
  const texto = await response.text();
  try { return JSON.parse(texto); } catch { return texto; }
}
const productos = await api('/api/v1/productos');
const p = productos.find(p => p.nombre === 'Camiseta auditoria EFT');
assert.ok(p, 'Se requiere el producto ficticio local de auditoría');
const comuna = Number(sql('select min(id_comuna) from comuna'));
const clave = crypto.randomUUID().slice(0, 8);
function run(cuerpo) {
  const suma = [...String(cuerpo)].reverse().reduce((s, n, i) => s + Number(n) * (2 + i % 6), 0);
  return cuerpo + '0123456789K'[(11 - suma % 11) % 11];
}
async function cuenta(rol, i) {
  const correo = `eft.${rol.toLowerCase()}.${Date.now()}@gmail.com`;
  const datos = { run: run(10000000 + (Date.now() % 70000000) + i), nombre: 'Prueba', apellido: rol,
    correo, password: clave, direcciones: [{ calle: 'Ficticia', numero: '42', comuna: { idComuna: comuna } }] };
  const usuario = await api('/api/v1/usuarios/registro', 201, 'POST', datos);
  await api('/api/v1/usuarios/registro', 409, 'POST', datos);
  await api('/api/v1/usuarios/registro', 409, 'POST', { ...datos, run: run(80000000 + i) });
  // Solo roles de fixtures en el contenedor local verificado.
  sql(`update usuario set id_rol=(select id_rol from rol where nombre='${rol}') where id_usuario=${Number(usuario.idUsuario)}`);
  const auth = await api('/api/v1/usuarios/login', 200, 'POST', { correo, password: clave });
  assert.equal(auth.rol, rol);
  return { ...usuario, token: auth.token };
}
const admin = await cuenta('ADMIN', 1);
const vendedor = await cuenta('VENDEDOR', 2);
const cliente = await cuenta('CLIENTE', 3);
await api('/api/v1/usuarios', 200, 'GET', null, admin.token);
await api('/api/v1/usuarios', 403, 'GET', null, cliente.token);
await api('/api/v1/ventas', 200, 'GET', null, vendedor.token);
await api('/api/v1/ventas', 403, 'GET', null, cliente.token);
await api('/api/v1/ventas', 403, 'POST', {}, vendedor.token);
await api(`/api/v1/usuarios/${cliente.idUsuario}`, 403, 'GET', null, vendedor.token);
await api(`/api/v1/usuarios/${admin.idUsuario}`, 403, 'GET', null, cliente.token);
const cuerpo = { nombre: 'Producto CRUD aislado', precio: 1000, stock: 2, categoria: p.categoria, equipo: p.equipo,
  imagenes: [{ url: '/img/goku-colocolo.webp' }] };
await api('/api/v1/productos', 403, 'POST', cuerpo, vendedor.token);
await api('/api/v1/productos', 400, 'POST', { ...cuerpo, stock: -1 }, admin.token);
const nuevo = await api('/api/v1/productos', 201, 'POST', cuerpo, admin.token);
await api(`/api/v1/productos/${nuevo.idProducto}`, 200, 'PUT', { ...cuerpo, precio: 2000, imagenes: [] }, admin.token);
const editado = await api(`/api/v1/productos/${nuevo.idProducto}`);
assert.equal(editado.precio, 2000); assert.equal(editado.imagenes.length, 0);
await api(`/api/v1/productos/${nuevo.idProducto}`, 204, 'DELETE', null, admin.token);
const estado = (await api('/api/v1/ventas/catalogos/estados', 200, 'GET', null, cliente.token))[0];
const envio = (await api('/api/v1/ventas/catalogos/metodos-envio', 200, 'GET', null, cliente.token))[0];
const pago = (await api('/api/v1/ventas/catalogos/metodos-pago', 200, 'GET', null, cliente.token))[0];
const venta = { usuario: { idUsuario: cliente.idUsuario }, direccion: cliente.direcciones[0], estado,
  metodoEnvio: envio, metodoPago: pago, total: 1, detalles: [{ producto: { idProducto: p.idProducto }, cantidad: 999 }] };
const antes = sql('select count(*) from venta');
await api('/api/v1/ventas', 400, 'POST', venta, cliente.token);
assert.equal(sql('select count(*) from venta'), antes);
assert.equal((await api(`/api/v1/productos/${p.idProducto}`)).stock, p.stock);
await api('/api/v1/ventas', 403, 'POST', { ...venta, usuario: { idUsuario: admin.idUsuario } }, cliente.token);
await api('/api/v1/usuarios', 401, 'GET', null, 'jwt.invalido.firma');
const openapi = await api('/v3/api-docs');
assert.ok(openapi.paths['/api/v1/productos']);
const cors = await fetch(base + '/api/v1/productos', { headers: { Origin: 'http://localhost:5173' } });
assert.equal(cors.headers.get('access-control-allow-origin'), 'http://localhost:5173');
const imagenes = readdirSync(join(process.env.BACKEND_DIR || '../chilegol-backend', 'src/main/resources/static/img'));
for (const nombre of imagenes) {
  const respuesta = await fetch(base + '/img/' + nombre);
  assert.equal(respuesta.status, 200, nombre); assert.ok((await respuesta.arrayBuffer()).byteLength > 0);
}
console.log(JSON.stringify({ resultado: 'APROBADO', roles: 3, imagenes: imagenes.length,
  swaggerRutas: Object.keys(openapi.paths).length, crud: true, duplicados: true, stockInsuficienteSinVenta: true, cors: true }));
