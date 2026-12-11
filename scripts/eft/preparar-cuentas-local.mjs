// Crea cuentas de demostracion solo en PostgreSQL local. No cambia cuentas existentes.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const docker = process.env.DOCKER_EXE || 'docker';
const container = process.env.EFT_CONTAINER || 'chilegol-eft-audit-20261211';
const base = process.env.EFT_API_URL || 'http://localhost:8081/api/v1';
assert.match(container, /^chilegol-eft-[a-z0-9-]+$/);
assert.match(base, /^http:\/\/localhost:\d+\/api\/v1$/);
const sql = query => execFileSync(docker, ['exec', '-i', container, 'psql', '-X', '-U', 'postgres', '-d', 'chilegol_eft', '-v', 'ON_ERROR_STOP=1', '-At'], { input: query, encoding: 'utf8' }).trim();
assert.equal(sql('SELECT current_database();'), 'chilegol_eft');
const tmp = fileURLToPath(new URL('../../tmp/', import.meta.url));
mkdirSync(tmp, { recursive: true });
const file = tmp + `/cuentas-${container}.json`;
const cuentas = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
async function api(path, data, expected = 200) {
  const response = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  assert.equal(response.status, expected, path);
  return response.json();
}
const comuna = Number(sql('SELECT min(id_comuna) FROM comuna;'));
assert.ok(comuna > 0, 'Preparar primero el catalogo local.');
for (const rol of ['ADMIN', 'VENDEDOR', 'CLIENTE']) {
  const correo = `${rol.toLowerCase()}.eft.local@gmail.com`;
  const existente = sql(`SELECT id_usuario FROM usuario WHERE correo='${correo}';`);
  if (!existente) {
    let run;
    do {
      const cuerpo = String(10000000 + randomBytes(4).readUInt32BE() % 70000000);
      const suma = [...cuerpo].reverse().reduce((s, n, i) => s + Number(n) * (2 + i % 6), 0);
      run = cuerpo + '0123456789K'[(11 - suma % 11) % 11];
    } while (sql(`SELECT count(*) FROM usuario WHERE run='${run}';`) !== '0');
    const clave = randomBytes(5).toString('hex');
    const usuario = await api('/usuarios/registro', { run, nombre: rol, apellido: 'Demo EFT', correo, password: clave, direcciones: [{ calle: 'Calle de demostracion', numero: '123', comuna: { idComuna: comuna } }] }, 201);
    sql(`UPDATE usuario SET id_rol=(SELECT id_rol FROM rol WHERE nombre='${rol}') WHERE id_usuario=${Number(usuario.idUsuario)};`);
    cuentas.push({ rol, correo, clave });
    writeFileSync(file, JSON.stringify(cuentas, null, 2));
  }
  const cuenta = cuentas.find(c => c.correo === correo);
  if (cuenta) {
    const login = await api('/usuarios/login', { correo, password: cuenta.clave });
    assert.equal(login.rol, rol);
    console.log(`${rol}: cuenta disponible y login verificado.`);
  } else {
    assert.equal(sql(`SELECT r.nombre FROM usuario u JOIN rol r ON r.id_rol=u.id_rol WHERE u.correo='${correo}';`), rol);
    console.log(`${rol}: cuenta existente conservada; usar su clave actual. No se verifico login sin esa clave.`);
  }
}
console.log(`Credenciales nuevas guardadas solo en ${file}. No incluir tmp en la entrega.`);
