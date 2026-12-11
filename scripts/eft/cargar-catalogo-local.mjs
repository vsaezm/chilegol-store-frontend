// Snapshot original, sin credenciales. Nunca conecta a Neon.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const docker = process.env.DOCKER_EXE || 'docker';
const contenedor = process.env.EFT_CONTAINER || 'chilegol-eft-audit-20261211';
assert.match(contenedor, /^chilegol-eft-[a-z0-9-]+$/);
const ejecutar = (sql) => execFileSync(docker, ['exec', '-i', contenedor, 'psql', '-X', '-U', 'postgres', '-d', 'chilegol_eft', '-v', 'ON_ERROR_STOP=1', '-At'], { input: sql, encoding: 'utf8' });
assert.equal(ejecutar('SELECT current_database();').trim(), 'chilegol_eft');
const datos = JSON.parse(readFileSync(new URL('./catalogo-original.json', import.meta.url), 'utf8'));
assert.equal(datos.length, 10);
for (const p of datos) p.imagenes = p.imagenes.map(url => new URL(url).pathname);
const literal = JSON.stringify(datos).replaceAll("'", "''");
const resultado = ejecutar(`
BEGIN;
SET LOCAL lock_timeout='5s';
LOCK TABLE categoria,equipo,producto,imagen IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE catalogo_importado ON COMMIT DROP AS
SELECT * FROM json_to_recordset('${literal}'::json)
AS x(nombre text,precio integer,stock integer,categoria text,equipo text,imagenes json);
INSERT INTO categoria(nombre)
SELECT DISTINCT s.categoria FROM catalogo_importado s
WHERE NOT EXISTS(SELECT 1 FROM categoria c WHERE c.nombre=s.categoria);
INSERT INTO equipo(nombre)
SELECT DISTINCT s.equipo FROM catalogo_importado s
WHERE NOT EXISTS(SELECT 1 FROM equipo e WHERE e.nombre=s.equipo);
INSERT INTO producto(nombre,precio,stock,id_categoria,id_equipo)
SELECT s.nombre,s.precio,s.stock,c.id_categoria,e.id_equipo
FROM catalogo_importado s JOIN categoria c ON c.nombre=s.categoria JOIN equipo e ON e.nombre=s.equipo
WHERE NOT EXISTS(SELECT 1 FROM producto p WHERE p.nombre=s.nombre AND p.id_equipo=e.id_equipo);
INSERT INTO imagen(url,id_producto)
SELECT url,p.id_producto FROM catalogo_importado s JOIN equipo e ON e.nombre=s.equipo
JOIN producto p ON p.nombre=s.nombre AND p.id_equipo=e.id_equipo
CROSS JOIN LATERAL json_array_elements_text(s.imagenes) AS urls(url)
WHERE NOT EXISTS(SELECT 1 FROM imagen i WHERE i.id_producto=p.id_producto
AND (i.url=url OR i.url='http://localhost:8081'||url));
COMMIT;
SELECT 'productos='||count(*) FROM producto;
`);
console.log(resultado.trim());
