
# Estado del proyecto ChileGol Store EV3

Actualizado el 29/11/2026 en la rama `ev3-frontend`.

## Información general

Asignatura: Desarrollo Fullstack II.
Institución: Duoc UC.
Evaluación: 3.

Frontend: Vicente.
Backend: Benjamín.

Repositorio:
https://github.com/vsaezm/chilegol-store-frontend

Rama de desarrollo: ev3-frontend.

## Tareas completadas

- [x] Crear repositorio frontend.
- [x] Recuperar código React de EP2.
- [x] Instalar dependencias.
- [x] Ejecutar aplicación localmente.
- [x] Verificar compilación de producción.
- [x] Crear rama ev3-frontend.
- [x] Adaptar configuración de Vite.
- [x] Recuperar imágenes en el navegador local.
- [x] Auditar código mediante Codex.
- [x] Corregir configuración de Karma.
- [x] Implementar cliente HTTP.
- [x] Crear archivo .env.example.
- [x] Actualizar .gitignore.
- [x] Implementar ocho pruebas HTTP nuevas.
- [x] Ejecutar 18 pruebas exitosamente.
- [x] Publicar los cuatro primeros commits de EV3 en GitHub. La referencia de partida confirmada fue `5c7a10e`.
- [x] Completar el paso 16 y verificar las imágenes en la compilación de producción local.
- [x] Recuperar el carrito ante datos inválidos y actualizar la guía de ejecución.
- [x] Verificar el código local del backend y documentar las 22 operaciones REST.
- [x] Implementar y probar los servicios REST y adaptadores del bloque 1.
- [x] Revisar la pauta oficial completa y sus cuatro anexos y comprobar el transporte REST con HTTP local de pruebas.

## Commits de EV3

83d1a93
fix(frontend): adaptar configuracion de Vite para EV3

5cbd3b8
fix(test): ejecutar Jasmine con la configuración real de Karma

ab16481
feat(frontend): implementar cliente HTTP y pruebas unitarias de API

5c7a10e
docs(ev3): documentar instrucciones y estado del frontend

`8e31ef6` — Normalizar las rutas de imágenes y agregar pruebas unitarias (paso 16).

`3de3a0d` — Recuperar los datos del carrito ante errores de almacenamiento.

`9d26598` — Agregar los servicios REST, los adaptadores y las pruebas del bloque 1.

## Paso 16 · Imágenes de la tienda

- En `src/data/products.js`, `resolverImagen` combina la base de Vite con el nombre de archivo. Acepta las rutas guardadas con `images/`, `public/images/` y `tienda_ropa/`, incluso con consulta, fragmento o la ñ ya codificada. Al crear o editar un producto se guarda el nombre codificado. Consultarlo conserva los datos existentes.
- El selector ofrece las ocho imágenes de las camisetas iniciales. Cuatro nombres antiguos que ofrecía EP2 carecían de archivo. Si aparecen en datos guardados, se muestra la camiseta actual de Colo-Colo, U. de Chile, U. Católica o Cobreloa, según el equipo. El bloque de las ocho camisetas coincide con el de `5c7a10e`, incluidos precios, stock y descripciones.
- `ProductCard.jsx`, `ProductForm.jsx`, `Home.jsx`, `Cart.jsx`, `ProductDetail.jsx` y `AdminProducts.jsx` usan el mismo resolvedor. El átomo `src/components/atoms/Image.jsx` muestra `sin-imagen.svg` si falla la carga y evita reintentar el propio respaldo.
- `karma.conf.cjs` sirve las imágenes bajo una subruta de prueba. `src/test/services/imagenes.spec.js`, `src/test/molecules/ProductCard.spec.js` y `src/test/pages/App.spec.js` cubren la normalización, el respaldo y la navegación entre detalle y carrito con datos antiguos.

## Verificación del paso 16

| Ejecución | Jasmine/Karma | Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- | --- | --- |
| 26/11, cliente HTTP | 18/18 | 51.22% (209/408) | 46.10% (142/308) | 52.94% (63/119) | 57.01% (195/342) |
| 26/11, 18:33:46, correcciones manuales | 26/26 | 51.69% (213/412) | 47.48% (151/318) | 52.94% (63/119) | 57.34% (199/347) |
| 28/11, paso 16 completo | 30/30 | 44.44% (260/585) | 39.06% (168/430) | 41.14% (79/192) | 48.49% (241/497) |

La prueba que monta `App` incorpora al informe las páginas importadas por el enrutador. Esto amplía la cantidad de líneas medidas. Las 30 pruebas pasaron en Edge Headless y Karma terminó sin avisos 404 de imágenes.

La compilación del 26/11 registró 69 módulos y 323 ms. Para el paso 16, `npm run build` terminó correctamente con Vite 8.3.4, 59 módulos y 313 ms. Los 11 archivos de `dist/images` coinciden por nombre y SHA-256 con `public/images`.

En la vista previa local de producción bajo `/chilegol-store-frontend/`, se revisaron visualmente el inicio, el catálogo, el detalle, el carrito, la tabla administrativa y la vista previa del formulario. Edge cargó las ocho fotos del catálogo y mostró la camiseta de Unión Española a partir de una ruta antigua. También se comprobó el respaldo con el campo vacío y con un archivo inexistente.

## Recuperación del carrito local

Cuatro pruebas en `src/test/pages/App.spec.js` reprodujeron fallos al abrir la tienda con JSON incompleto, un objeto en lugar de una lista, una línea dañada o el almacenamiento bloqueado por el navegador.

`src/data/carrito.js` reutiliza las funciones de lectura y escritura de `src/data/storage.js`. Recupera las líneas válidas y admite cantidades y precios guardados como texto numérico. `src/App.jsx` guarda el carrito cuando el usuario lo modifica. Si el navegador bloquea el almacenamiento, las compras en curso se mantienen en memoria mientras la aplicación esté abierta.

Después de la corrección, pasaron las 34 pruebas en Edge Headless. La cobertura fue del 47.77% de sentencias (290/607), 42.69% de ramas (193/452), 44.84% de funciones (87/194) y 51.75% de líneas (266/514). La compilación de producción terminó en 595 ms con 60 módulos.

## Preparación de la integración

- El `README.md` recoge el entorno probado, la ruta del catálogo, la vista previa de producción y la configuración pública de `VITE_API_URL`. Entre los archivos de entorno, Git solo registra `.env.example` y excluye `.env.local`.
- La única llamada a `fetch` de la aplicación está en `src/services/api.js`. Sus pruebas cubren errores HTTP, errores de red, JSON inválido, respuestas vacías y cancelación. Las pantallas actuales leen los datos locales de forma síncrona. Sus estados de carga y sus mensajes de error de servidor se implementarán con cada integración real.
- `npm run lint` pasó tras retirar dos importaciones de React sin uso en `Home.jsx` y `AdminUser.jsx`. La verificación final del 28/11 dio 34/34 pruebas aprobadas, 60 módulos compilados en 658 ms y 11/11 imágenes servidas con HTTP 200 y el tipo de imagen correcto.

## Bloque 1 · Servicios REST y adaptadores

- Se verificó el backend local en `main`, commit `3b3f209`. El [contrato REST](CONTRATO_BACKEND_EV3.md) registra las 22 operaciones, sus modelos, los cuerpos esperados y los límites observados en el código.
- `src/services/rest.js` reutiliza `src/services/api.js` y agrupa productos, usuarios, ventas y catálogos. `.env.example` incluye `http://localhost:8081/api/v1` como URL local esperada. Las pantallas siguen usando el catálogo y los flujos de demostración.
- `src/services/adaptadores.js` convierte los modelos REST y prepara los cuerpos con las relaciones existentes. Conserva los precios, stock e identificadores de la API y los precios históricos de las ventas. El registro de usuario y las escrituras de productos devuelven una confirmación por ID. El registro de venta devuelve además la fecha y el total informados por el servidor.
- El login actual devuelve un `Usuario`, compara la contraseña directamente y carece de JWT. Los controladores tampoco implementan autorización por rol. El frontend deja cerrados por defecto el login, el registro, las consultas sensibles y las escrituras. Las pruebas los ejercitan con un doble de `fetch`.
- La revisión del código, las pruebas con `fetch` simulado y las pruebas HTTP con Karma se completaron sin arrancar Spring Boot ni consultar PostgreSQL. La validación contra el backend real sigue pendiente.

### Verificación del 29/11/2026

`npm run test:ci` pasó en Edge Headless con 67/67 pruebas, incluidas las 34 previas y 33 nuevas. `npm run lint` pasó y `npm run build` compiló 60 módulos en 408 ms con Vite 8.3.4. El primer intento de Karma no pudo iniciar Edge por restricciones del entorno aislado. La ejecución fuera del aislamiento completó la suite y mostró el aviso conocido `DEP0060`.

| Ámbito | Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- | --- |
| Total | 55.38% (406/733) | 48.49% (257/530) | 58.03% (148/255) | 59.80% (372/622) |
| `src/services/adaptadores.js` | 90.12% (73/81) | 85.07% (57/67) | 100% (30/30) | 98.50% (66/67) |
| `src/services/rest.js` | 95.55% (43/45) | 63.63% (7/11) | 100% (31/31) | 97.56% (40/41) |

La revisión contra la pauta añadió dos pruebas con el servidor HTTP local de Karma y el `fetch` del navegador. Pasaron las **69/69 pruebas** en Edge Headless. Una consulta confirmó el catálogo adaptado desde una respuesta `200` y otra comprobó la propagación de un `404` JSON del servidor de pruebas. Los porcentajes de cobertura de la tabla se mantuvieron. ESLint pasó y Vite 8.3.4 compiló 60 módulos en 575 ms.

## Pauta oficial y evidencia pendiente

Se revisaron las diez páginas de la pauta, las tres páginas del Anexo 1 y los anexos de APIs e Integración, Documentación de APIs y Manual de usuario. La pauta asigna 40% a la entrega grupal y 60% a la presentación individual.

| Indicadores de entrega y presentación | Evidencia disponible | Pendiente para evaluación |
| --- | --- | --- |
| IE3.1.1 / IE3.1.2 · Backend, datos y lógica (8% / 12%) | Entidades y lógica de ventas revisadas en el código. | Verificar en un entorno aislado la conexión, las relaciones y la lógica de negocio. El Anexo 1 menciona MySQL, Oracle Cloud y Firebase. Confirmar con el docente si el PostgreSQL de ChileGol se acepta para la entrega. |
| IE3.2.1 / IE3.2.3 · API REST, CRUD y Swagger (8% / 12%) | 22 operaciones versionadas verificadas en el código. Productos declara las cuatro operaciones CRUD. | Abrir Swagger en el entorno de prueba y verificar las operaciones requeridas, incluidas las escrituras autorizadas. |
| IE3.2.2 / IE3.2.4 · Integración REST y flujo de datos (6% / 10%) | Servicios y adaptadores probados con `fetch` simulado y con HTTP de pruebas desde el navegador. | Conectar las vistas con Spring Boot, ejecutar pruebas de integración y capturar solicitud y resultados de éxito y error según el Anexo 2. |
| IE3.3.1 / IE3.3.4 · JWT y roles en backend (6% / 10%) | El código revisado devuelve un usuario en el login. | Verificar JWT real, su generación, validación y renovación segura, y la autorización de los recursos por rol. |
| IE3.3.2 / IE3.3.5 · Sesión segura del frontend (6% / 8%) | La sesión actual corresponde al modo demostración. | Integrar el contrato seguro y comprobar persistencia tras recarga, expiración, renovación y cierre de sesión. |
| IE3.3.3 / IE3.3.6 · Restricciones del frontend (6% / 8%) | El contrato registra los accesos previstos por ruta. | Probar interfaces, enlaces directos y acciones por rol. El administrador tiene acceso total, el vendedor solo ve listado y detalle de productos y órdenes, y el cliente accede a la tienda. |

Para la entrega final faltan preparar los enlaces públicos y los archivos comprimidos de ambos proyectos, completar el ERS, el documento de integración, la tabla de APIs y el manual con capturas de los flujos reales. El Anexo 1 contempla 15 minutos de presentación y 5 minutos de preguntas. Las plantillas oficiales aportan la estructura de la evidencia. El [contrato REST](CONTRATO_BACKEND_EV3.md) recopila los datos específicos de ChileGol disponibles para completarla.

## Modelo conceptual de datos

Entidades identificadas en el diseño del equipo:

1. Rol.
2. Usuario.
3. Dirección.
4. Comuna.
5. Región.
6. Estado.
7. Venta.
8. Método de envío.
9. Método de pago.
10. Detalle de venta.
11. Producto.
12. Categoría.
13. Equipo.
14. Imagen.

Los atributos, tipos y endpoints revisados en el código local se detallan en el contrato REST. Su comportamiento en ejecución se verificará con una instancia de prueba.

## Tareas pendientes

- [x] Obtener acceso local al repositorio backend.
- [x] Analizar el contrato declarado en el código de la API.
- [x] Documentar `VITE_API_URL` para el entorno local en `.env.example`.
- [ ] Confirmar la URL activa y verificar el contrato con una instancia de prueba autorizada.
- [ ] Integrar productos.
- [ ] Integrar categorías.
- [ ] Integrar equipos.
- [ ] Integrar imágenes.
- [ ] Integrar usuarios y roles.
- [ ] Integrar login y registro.
- [ ] Integrar regiones y comunas.
- [ ] Integrar direcciones.
- [ ] Adaptar carrito.
- [ ] Integrar métodos de envío.
- [ ] Integrar métodos de pago.
- [ ] Integrar ventas.
- [ ] Integrar detalles de venta.
- [ ] Integrar panel administrativo.
- [ ] Ejecutar pruebas de integración.
- [ ] Preparar entrega final.

## Problemas conocidos

- Node.js 24.22.0 emite `DEP0060` durante las pruebas. Karma 6.4.4 utiliza `http-proxy` 1.18.1 para servir su proxy y esa dependencia llama a `util._extend`. Las versiones figuran en el árbol local de npm.
- La tienda, las cuentas, el carrito y el flujo de compra siguen usando los datos locales de EP2. El contrato del servidor se ha revisado en el repositorio de Benjamín. Las pruebas de red usan un doble de `fetch`.

## Inicio del bloque 2

1. Acordar con Benjamín una instancia de prueba aislada, su URL y los datos de prueba. Verificar allí productos, categorías, equipos, CORS, errores y origen real de las imágenes. Sobre la URL activa y los datos desplegados, «No tengo información segura sobre esto».
2. Conectar el catálogo público y su detalle tras confirmar la API de prueba. Incorporar estados de carga, vacío y error y conservar la opción de demostración.
3. Antes de integrar flujos protegidos, acordar JWT, vencimiento, renovación y cierre de sesión. Verificar hash de contraseñas, asignación y autorización de roles en el servidor y pertenencia de los recursos. Confirmar que la lista de ventas entrega los detalles de orden autorizados para el vendedor. Los requisitos de ventas incluyen validación de las relaciones y consistencia de stock.
