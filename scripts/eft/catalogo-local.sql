-- Solo para la base vacía chilegol_eft del contenedor de auditoría.
-- Datos ficticios: no ejecutar sobre Neon ni repetir en una base poblada.
BEGIN;
INSERT INTO rol(nombre) VALUES ('ADMIN'),('VENDEDOR'),('CLIENTE');
INSERT INTO region(nombre) VALUES ('Region de auditoria');
INSERT INTO comuna(nombre,id_region) SELECT 'Comuna de auditoria',id_region FROM region;
INSERT INTO categoria(nombre) VALUES ('Camisetas de prueba');
INSERT INTO equipo(nombre) VALUES ('Club de prueba');
INSERT INTO estado(nombre) VALUES ('PENDIENTE');
INSERT INTO metodo_envio(nombre,costo) VALUES ('Retiro de prueba',0);
INSERT INTO metodo_pago(nombre) VALUES ('Transferencia de prueba');
INSERT INTO producto(nombre,precio,stock,id_categoria,id_equipo)
SELECT 'Camiseta auditoria EFT',12000,5,c.id_categoria,e.id_equipo FROM categoria c CROSS JOIN equipo e;
INSERT INTO imagen(url,id_producto) SELECT '/img/goku-colocolo.webp',id_producto FROM producto;
COMMIT;
