# Cierre académico definitivo EFT — 11/12/2026

Destino: PostgreSQL local. Se preservan cuentas y compras. Instalación desde base vacía y preparación idempotente del catálogo y roles verificadas. Entregables y manifiesto en `C:\Users\vicen\Entrega_EFT_ChileGol`. Commits locales autorizados; push pendiente. Servidores de grabación conservados en 5173/8081. Los apartados fechados inferiores conservan la historia; el estado vigente se detalla en `CIERRE_EFT.md`.

# Estado del proyecto ChileGol Store EV3

## Estado vigente del cierre EFT — 11/12/2026

### Corrección del catálogo local para la grabación

La API devolvía únicamente el producto de auditoría; la grilla original `auto-fit` expandía esa tarjeta. Se incorporaron los diez productos originales (ocho camisetas y dos shorts) mediante un snapshot de solo lectura del catálogo original, con sus precios, stock inicial, categorías, equipos e imágenes. Neon no fue modificado. La API local devuelve ahora 11 productos: se conserva el fixture por sus ventas asociadas.

`scripts/eft/catalogo-original.json` conserva el snapshot sin credenciales. `scripts/eft/cargar-catalogo-local.mjs` carga exclusivamente en el contenedor `chilegol-eft-audit-20261211`, base `chilegol_eft`, dentro de una transacción con bloqueo. Solo inserta registros faltantes; no reinicia stock ni cambia precios de productos existentes. Dos ejecuciones consecutivas confirmaron idempotencia: la segunda insertó cero categorías, equipos, productos e imágenes. Antes/después se conservaron 13 usuarios, 4 ventas y 4 detalles. El script de arranque invoca esta carga automáticamente.

No se modificaron CSS ni componentes. Pruebas con API real y CSS original en Edge Headless: Inicio (4 destacados), Productos (11 tarjetas e imágenes cargadas) y Categorías (8 camisetas/2 shorts), en escritorio y ventana móvil: 6/6 aprobadas. ESLint y build aprobados. Los servidores permanecen funcionando para grabar. Para repetir solo la carga: definir `DOCKER_EXE` y ejecutar `node scripts/eft/cargar-catalogo-local.mjs` desde frontend. La carga no consulta Neon: usa el snapshot local.

### Preparación posterior para grabar la demostración local

Por instrucción del usuario, la demostración EFT utilizará PostgreSQL local. Se volvió a ejecutar satisfactoriamente `scripts/eft/iniciar-local.ps1` sobre el contenedor conservado. Se dejaron funcionando Spring Boot (PID 40768, puerto 8081) y Vite en modo API (PID 82244, puerto 5173). Frontend, catálogo y Swagger respondieron HTTP 200; el código servido por Vite confirma `VITE_MODO=api` y backend localhost:8081.

Se crearon y verificaron tres cuentas ficticias: `admin.eft.local@gmail.com`, `vendedor.eft.local@gmail.com` y `cliente.eft.local@gmail.com`. Sus claves están únicamente en `tmp/CUENTAS_DEMO_LOCAL.md`, comprobado como excluido de Git. Los roles se asignaron exclusivamente en el contenedor PostgreSQL local. La cuenta cliente completó la venta #3 por $12.000, con historial y stock comprobados. La prueba integrada React/Karma volvió a aprobar registro con RUN, autenticación, restauración y compra. Quedaron 18 unidades del producto ficticio para la grabación. Se conservan los registros de pruebas previas.

No se modificó código funcional, Neon ni las ramas; no hubo commit/push. Las cuentas y el catálogo pertenecen a la base local de auditoría, no a Neon. Para volver a iniciar, usar el tutorial; si el puerto 8081 está ocupado porque esta instancia sigue activa, no ejecutar nuevamente el script de arranque. Reiniciar el backend genera una nueva clave JWT temporal, por lo que se debe volver a iniciar sesión; las cuentas y compras permanecen en PostgreSQL.

Esta sección prevalece sobre los pendientes históricos conservados debajo. Informe: [CIERRE_EFT.md](CIERRE_EFT.md); aceptación: [MATRIZ_EFT.md](MATRIZ_EFT.md); ejecución: [TUTORIAL_EFT.md](TUTORIAL_EFT.md).

- Ramas de cierre y cambios locales previos conservados; sin commit/push.
- 139/139 Jasmine/Karma; líneas 83,42 %. ESLint y Vite aprobados.
- 32/32 JUnit/Mockito/H2; Maven verify y JAR aprobados con Java 21.
- React, Spring y PostgreSQL local: registro, login, restauración, carrito, venta, historial y stock verificados. HTTP real comprobó CRUD, tres roles, duplicados, Swagger, CORS y diez imágenes.
- Correcciones nuevas: reglas de registro reutilizadas; vendedor sin POST ventas/perfil ajeno; límites de productos; creación sin ID y respuestas HTTP 400/401 correctas.
- Neon solo lectura: 10 productos, 5 categorías, 10 imágenes; falta columna RUN, falta PENDIENTE y un cliente no tiene dirección. Migraciones pendientes de autorización; no se escribieron datos.
- Renovación/revocación JWT, capturas, documentos académicos y publicación pendientes. No declarar cumplimiento total ni despliegue definitivo.

Los registros fechados siguientes son evidencia histórica, no resultados de esta auditoría.

Actualizado el 29/11/2026 en la rama `ev3-frontend`.

## Información general

Asignatura: Desarrollo Fullstack II.
Institución: Duoc UC.
Evaluación: 3.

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
- [x] Corregir configuración de Karma.
- [x] Implementar cliente HTTP.
- [x] Crear archivo .env.example.
- [x] Actualizar .gitignore.
- [x] Implementar ocho pruebas HTTP nuevas.
- [x] Ejecutar 18 pruebas exitosamente.
- [x] Verificar las imágenes en la compilación de producción local.
- [x] Recuperar el carrito ante datos inválidos y actualizar la guía de ejecución.
- [x] Verificar el código local del backend y documentar las 22 operaciones REST.
- [x] Implementar y probar los servicios REST y adaptadores del cliente REST.
- [x] Revisar la pauta oficial completa y sus cuatro anexos y comprobar el transporte REST con HTTP local de pruebas.
- [x] Centralizar permisos y verificar restricciones, listado y detalle de órdenes en modo demostración.
- [x] Integrar las interfaces públicas con el cliente REST y verificar los flujos protegidos con un transporte simulado.
- [x] Centralizar la sesión API y verificar su ciclo, las guardas y el aislamiento respecto de la demostración.

## Commits de EV3

83d1a93
fix(frontend): adaptar configuracion de Vite para EV3

5cbd3b8
fix(test): ejecutar Jasmine con la configuración real de Karma

ab16481
feat(frontend): implementar cliente HTTP y pruebas unitarias de API

5c7a10e
docs(ev3): documentar instrucciones y estado del frontend

`8e31ef6` — Normalizar las rutas de imágenes y agregar pruebas unitarias.

`3de3a0d` — Recuperar los datos del carrito ante errores de almacenamiento.

`9d26598` — Agregar los servicios REST, los adaptadores y las pruebas del cliente REST.

`09bb6ee` — Restringir el acceso por rol y consultar órdenes en modo demostración.

`e440f80` — Integrar el catálogo y preparar los flujos REST de compra y gestión.

`7918ab5` — Centralizar la sesión API y restringir las operaciones privadas.

## Normalización de imágenes

- En `src/data/products.js`, `resolverImagen` combina la base de Vite con el nombre de archivo. Acepta las rutas guardadas con `images/`, `public/images/` y `tienda_ropa/`, incluso con consulta, fragmento o la ñ ya codificada. Al crear o editar un producto se guarda el nombre codificado. Consultarlo conserva los datos existentes.
- El selector ofrece las ocho imágenes de las camisetas iniciales. Cuatro nombres antiguos que ofrecía EP2 carecían de archivo. Si aparecen en datos guardados, se muestra la camiseta actual de Colo-Colo, U. de Chile, U. Católica o Cobreloa, según el equipo. El bloque de las ocho camisetas coincide con el de `5c7a10e`, incluidos precios, stock y descripciones.
- `ProductCard.jsx`, `ProductForm.jsx`, `Home.jsx`, `Cart.jsx`, `ProductDetail.jsx` y `AdminProducts.jsx` usan el mismo resolvedor. El átomo `src/components/atoms/Image.jsx` muestra `sin-imagen.svg` si falla la carga y evita reintentar el propio respaldo.
- `karma.conf.cjs` sirve las imágenes bajo una subruta de prueba. `src/test/services/imagenes.spec.js`, `src/test/molecules/ProductCard.spec.js` y `src/test/pages/App.spec.js` cubren la normalización, el respaldo y la navegación entre detalle y carrito con datos antiguos.

## Verificación de imágenes

| Ejecución | Jasmine/Karma | Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- | --- | --- |
| 26/11, cliente HTTP | 18/18 | 51.22% (209/408) | 46.10% (142/308) | 52.94% (63/119) | 57.01% (195/342) |
| 26/11, 18:33:46, correcciones manuales | 26/26 | 51.69% (213/412) | 47.48% (151/318) | 52.94% (63/119) | 57.34% (199/347) |
| 28/11, normalización de imágenes | 30/30 | 44.44% (260/585) | 39.06% (168/430) | 41.14% (79/192) | 48.49% (241/497) |

La prueba que monta `App` incorpora al informe las páginas importadas por el enrutador. Esto amplía la cantidad de líneas medidas. Las 30 pruebas pasaron en Edge Headless y Karma terminó sin avisos 404 de imágenes.

La compilación del 26/11 registró 69 módulos y 323 ms. En la comprobación de imágenes, `npm run build` terminó correctamente con Vite 8.3.4, 59 módulos y 313 ms. Los 11 archivos de `dist/images` coinciden por nombre y SHA-256 con `public/images`.

En la vista previa local de producción bajo `/chilegol-store-frontend/`, se revisaron visualmente el inicio, el catálogo, el detalle, el carrito, la tabla administrativa y la vista previa del formulario. Edge cargó las ocho fotos del catálogo y mostró la camiseta de Unión Española a partir de una ruta antigua. También se comprobó el respaldo con el campo vacío y con un archivo inexistente.

## Recuperación del carrito local

Cuatro pruebas en `src/test/pages/App.spec.js` reprodujeron fallos al abrir la tienda con JSON incompleto, un objeto en lugar de una lista, una línea dañada o el almacenamiento bloqueado por el navegador.

`src/data/carrito.js` reutiliza las funciones de lectura y escritura de `src/data/storage.js`. Recupera las líneas válidas y admite cantidades y precios guardados como texto numérico. `src/App.jsx` guarda el carrito cuando el usuario lo modifica. Si el navegador bloquea el almacenamiento, las compras en curso se mantienen en memoria mientras la aplicación esté abierta.

Después de la corrección, pasaron las 34 pruebas en Edge Headless. La cobertura fue del 47.77% de sentencias (290/607), 42.69% de ramas (193/452), 44.84% de funciones (87/194) y 51.75% de líneas (266/514). La compilación de producción terminó en 595 ms con 60 módulos.

## Preparación de la integración

- El `README.md` recoge el entorno probado, la ruta del catálogo, la vista previa de producción y la configuración pública de `VITE_API_URL`. Entre los archivos de entorno, Git solo registra `.env.example` y excluye `.env.local`.
- La única llamada a `fetch` de la aplicación está en `src/services/api.js`. Sus pruebas cubren errores HTTP, errores de red, JSON inválido, respuestas vacías y cancelación. Las pantallas actuales leen los datos locales de forma síncrona. Sus estados de carga y sus mensajes de error de servidor se implementarán con cada integración real.
- `npm run lint` pasó tras retirar dos importaciones de React sin uso en `Home.jsx` y `AdminUser.jsx`. La verificación final del 28/11 dio 34/34 pruebas aprobadas, 60 módulos compilados en 658 ms y 11/11 imágenes servidas con HTTP 200 y el tipo de imagen correcto.

## Servicios REST y adaptadores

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
| IE3.2.2 / IE3.2.4 · Integración REST y flujo de datos (6% / 10%) | Lecturas públicas verificadas con HTTP local. La suite de sesión cubrió con `fetch` simulado el control de solicitudes restringidas, `401`, `403` y la ausencia de reintento de ventas. | Repetir la integración y sus capturas contra Spring Boot en una instancia aislada. Los flujos protegidos requieren autorización efectiva. |
| IE3.3.1 / IE3.3.4 · JWT y roles en backend (6% / 10%) | El código revisado devuelve un usuario en el login. | Verificar JWT real, su generación, validación y renovación segura, y la autorización de los recursos por rol. |
| IE3.3.2 / IE3.3.5 · Sesión segura del frontend (6% / 8%) | Ciclo central de sesión, restauración al volver a montar, expiración, revocación y cierre verificados con un proveedor simulado. En la demo se comprobó la recarga local en Edge. | Conectar el contrato seguro y comprobar persistencia tras recarga, expiración, renovación y cierre de sesión contra Spring Boot. |
| IE3.3.3 / IE3.3.6 · Restricciones del frontend (6% / 8%) | Guardas, menú, formularios y acciones verificados en demostración. Pruebas de sesión cubren verificación previa al montaje, roles, titularidad e incompatibilidad de sesión y carrito demo con la API. | Repetir los casos con sesiones verificadas por el backend y comprobar que el servidor también deniega las solicitudes no autorizadas. |

Para la entrega final faltan preparar los enlaces públicos y los archivos comprimidos de ambos proyectos, completar el ERS, el documento de integración, la tabla de APIs y el manual con capturas de los flujos reales. El Anexo 1 contempla 15 minutos de presentación y 5 minutos de preguntas. Las plantillas oficiales aportan la estructura de la evidencia. El [contrato REST](CONTRATO_BACKEND_EV3.md) recopila los datos específicos de ChileGol disponibles para completarla.

## Permisos, productos y órdenes

### Auditoría y cambios

- El panel original redirigía a visitantes y clientes, pero aceptaba roles desconocidos. El vendedor podía abrir el resumen y la tienda, y el listado administrativo de productos enlazaba al detalle público con compra. La administración de usuarios tenía una comprobación propia. `AdminUser.jsx` es un componente previo sin ruta y la gestión activa está en `AdminUsers.jsx`.
- `src/data/permisos.js` traduce `ADMIN`, `VENDEDOR` y `CLIENTE` a los nombres que usa la interfaz. `AdminLayout` controla la entrada al panel, `AccesoPanel` comprueba el permiso de cada ruta antes de montar su página y `MainLayout` restringe la tienda mientras esté activa la sesión de vendedor. El mismo mapa decide el destino del login, los enlaces de navegación y los permisos de los formularios.
- El formulario de productos se abre mediante `?nuevo` o `?editar=ID` solo para el administrador. Los controladores de guardado y confirmación de borrado revisan el permiso. La gestión de usuarios conserva sus operaciones de demostración en `localStorage` y el borrado del propio usuario está bloqueado. Las órdenes ofrecen consulta y reintento.
- `ProductDetail` tiene un modo administrativo sin acciones de compra. `AdminOrders` implementa listado, carga, error, reintento, vacío y orden inexistente. El componente `OrderDetail` muestra cliente, dirección, estado, fecha, envío, pago y líneas con cantidades, precios históricos, subtotales y total de la venta.

### Matriz de permisos en la aplicación

| Vista o acción | Administrador | Vendedor | Cliente | Visitante o rol desconocido |
| --- | --- | --- | --- | --- |
| Dashboard `/admin` | Sí | Redirige a productos | Redirige a tienda | Visitante → login. Rol desconocido → tienda. |
| Productos `/admin/productos` y detalle `/admin/productos/:id` | Lectura | Lectura | Sin acceso | Sin acceso |
| Crear, editar o eliminar productos | Sí, en demostración | Sin acceso | Sin acceso | Sin acceso |
| Usuarios `/admin/usuarios` | Gestión local de demostración | Sin acceso | Sin acceso | Sin acceso |
| Órdenes `/admin/ordenes` y detalle `/admin/ordenes/:id` | Lectura | Lectura | Sin acceso | Sin acceso |
| Tienda y carrito | Sí | Sin acceso durante su sesión | Sí | Navegación pública |
| Cierre de sesión | Sí | Sí | Sí | Disponible para sesión de rol desconocido |

### Datos y seguridad

El controlador `VentaController` devuelve `List<Venta>` en `GET /api/v1/ventas` y `Venta.detalles` contiene las líneas de cada orden. La pantalla usa `ventas.listar` y selecciona el identificador de la ruta dentro del resultado. Al abrir el detalle desde un enlace directo o después de recargar, se vuelve a consultar el listado. Las líneas conservan el precio unitario histórico. El total proviene de la orden y los subtotales de la multiplicación de cantidad por precio unitario.

`src/services/ventasDemo.js` inyecta un transporte de lectura en memoria con datos ficticios. Las respuestas pasan por `crearServiciosRest` y los adaptadores del cliente REST. El panel indica «Modo demostración». Las pruebas de error inyectan por separado el cliente HTTP con `fetch` simulado y confirman que un fallo se muestra sin recurrir a las órdenes de demostración. La aplicación sigue sin utilizar el backend para datos privados.

Las guardas y la sesión local demuestran IE3.3.3 y preparan la explicación de IE3.3.6. La sesión se guarda localmente para probar la recarga. Spring Security, JWT y los controles del servidor siguen pendientes para autorizar datos reales. El modelo incluye datos de usuario y dirección. Antes de habilitar el listado, se debe verificar qué campos está autorizado a recibir el vendedor.

### Verificación del panel de demostración

Pasaron 89/89 pruebas en Edge Headless, incluidas las 69 previas y 20 nuevas. La primera ejecución encontró tres fallos en los nuevos recorridos. Se ajustaron los enlaces de los listados para identificar cada detalle y la ejecución final terminó sin fallos. La revisión visual también detectó un aviso de acceso indebido después de un login válido de vendedor. Se corrigió y se agregó una comprobación al recorrido de login. ESLint pasó. Vite 8.3.4 compiló 68 módulos en 308 ms.

| Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- |
| 65.86% (521/791) | 58.48% (348/595) | 68.88% (186/270) | 70.59% (473/670) |

Edge `157.0.4341.60` verificó la compilación local a 1280 × 800 y 390 × 844. Se probaron los tres inicios de sesión, los enlaces de detalle, la recarga de una orden, los accesos directos restringidos y el cierre de sesión. El [documento de evidencias](evidencias/bloque-2/index.html) incluye 12 figuras con título, imagen, nota y borde negro de 1 px, según el Anexo 4. Las cuentas de las capturas y las órdenes son ficticias.

## Integración de interfaces

| Flujo | Resultado verificado | Condición pendiente |
| --- | --- | --- |
| Catálogo, destacados, filtros, categorías y detalle | Las pantallas usan el cliente REST en modo API. Carga, vacío, errores con reintento y consultas obsoletas canceladas. Imágenes HTTP(S), relativas y respaldo local. | Verificar catálogo, CORS, imágenes y errores con Spring Boot. |
| CRUD de productos | Conserva el CRUD local. El formulario API usa los IDs de equipo y categoría y actualiza el listado tras crear, editar y borrar. El borrado pide confirmación. El vendedor permanece en lectura. | Habilitar operaciones reales cuando exista sesión de administrador verificable y una base aislada autorizada. |
| Usuarios y registro | Listado y detalle API y envío del registro comprobados con respuestas simuladas. El registro no puede elegir el rol. El registro demo usa la clave pública fija de prueba. | Requiere seguridad del backend. El contrato no ofrece edición ni eliminación de usuarios. |
| Ubicaciones y direcciones | `#/registro` consulta regiones y comunas en modo API. Cambiar de región reinicia y valida la selección de comuna. La dirección se envía dentro del registro simulado. | Confirmar catálogos y formato de respuestas con la instancia autorizada. |
| Carrito y checkout | Los carritos tienen claves separadas. El de API conserva IDs y cantidades y verifica precios y stock con el catálogo. El checkout simulado comprueba dirección, envío, pago y disponibilidad, impide envíos simultáneos, preserva el carrito en caso de error y confirma el ID y total de la respuesta. | El modo API permite revisar el pedido pero mantiene bloqueado su envío. Confirmar el estado inicial de venta y el manejo de resultados inciertos con el backend. |
| Historial | `#/mis-compras` y `#/mis-compras/:id` muestran las órdenes propias de demostración mientras la aplicación permanece abierta. El panel conserva el listado y detalle. El historial preparado consulta `ventas/usuario/{idUsuario}` con el ID de la sesión. | Confirmar la titularidad en el backend y qué campos de las órdenes puede leer el vendedor. |

`VITE_MODO=demo` es el valor predeterminado. `VITE_MODO=api` habilita las lecturas públicas con `VITE_API_URL`. Una sesión demo no habilita rutas privadas de la API. Las operaciones HTTP reutilizan `src/services/api.js` y `rest.js`. `useConsulta` cancela peticiones obsoletas y da estados de carga, error y reintento. Los fallos del servidor se muestran en la vista sin sustituir datos locales.

### Pruebas y cobertura

Jasmine/Karma ejecutó **105/105 pruebas en Edge Headless**, incluidas las 89 previas y 16 nuevas. Los ensayos unitarios cubren el cliente, almacenamiento y adaptadores. Los ensayos de componentes verifican filtros, imágenes, carrito, CRUD, usuarios, dirección, checkout e historial. Los flujos privados usan `fetch` simulado. Los ensayos HTTP de Karma usan `fetch` del navegador contra un servidor local de pruebas e incluyen el recorrido de inicio a detalle. La verificación final de checkout cubre que los controles sigan deshabilitados durante el registro aunque llegue un segundo envío, y que vuelvan a activarse si falla la venta. ESLint y `git diff --check` pasaron. Vite 8.3.4 compiló 78 módulos en 318 ms.

| Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- |
| 73.57% (785/1067) | 71.31% (706/990) | 78.17% (283/362) | 77.10% (687/891) |

### Backend y evaluación

El backend publicado se inspeccionó por código. La ejecución de Spring Boot y la validación con una base de pruebas aislada siguen pendientes.

IE3.2.2 queda implementado en las interfaces de lectura y verificado con HTTP de pruebas. IE3.2.4 tiene flujo documentado de solicitud, respuesta, adaptación y presentación, incluidos éxito y error. En Edge `157.0.4341.60` se verificaron por separado las compilaciones de API y demostración. El servidor HTTP local, en un origen distinto, recibió 14 solicitudes `GET` de catálogo, ubicación y verificación de carrito. Se comprobó un `503` y la recuperación con reintento. El [documento de evidencias](evidencias/bloque-3/index.html) contiene 10 figuras revisadas con datos ficticios y borde negro de 1 px. Falta repetir las pruebas y las capturas de integración con Spring Boot.

## Autenticación y autorización

`src/services/sesionApi.js` mantiene en memoria una identidad normalizada. El futuro proveedor se conecta con `useSesionApi`. `LoginApi` y `AccesoApi` consumen el mismo estado y distinguen comprobación inicial, sesión ausente, autenticación, cierre, identidad inválida o revocada, expiración confirmada, acceso denegado y error de comunicación. Las páginas privadas esperan una identidad antes de montarse. La demo conserva la sesión local para sus propias vistas. Cambiar de modo remonta la aplicación y recupera únicamente su propio carrito y tipo de sesión.

`src/services/permisosApi.js` usa el mapa de permisos existente para controlar las operaciones privadas. Usuario y dirección deben corresponder a la identidad verificada para registrar una venta. El historial se limita al identificador del comprador. La guarda conserva la sesión ante `403`, fallos de red y cancelaciones. Invalida tras un `401` de una solicitud privada vigente. El cierre oculta la identidad y cancela solicitudes en curso. Una respuesta tardía de una sesión anterior queda descartada. Los envíos de venta se ejecutan una vez y requieren decisión explícita para reintentar.

Las ramas publicadas main y backend apuntan a `ed362fd`. La revisión conserva las 22 operaciones REST y no encontró Spring Security, JWT ni autorización efectiva por rol y titularidad. El login devuelve un usuario y el frontend mantiene cerradas las operaciones privadas del modo API. La URL activa y el contrato de autenticación siguen pendientes. No tengo información segura sobre esto.

### Pruebas y cobertura

Pasaron **127/127 pruebas** en Edge Headless, incluidas las 105 previas y 22 nuevas. El ciclo de sesión y las vistas se probaron con un proveedor simulado. La prueba de transporte reutiliza `crearClienteApi` con `fetch` simulado para `401`, `403`, red y cancelación. También se verificaron los límites de roles y titularidad y los efectos tardíos de peticiones de sesiones anteriores. Pasaron ESLint, `git diff --check` y la compilación de Vite 8.3.4 con 84 módulos en 338 ms. La primera verificación de lint detectó un import de pruebas sin uso. La ejecución final verificó su uso en la prueba del `401` tardío.

| Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- |
| 76.01% (903/1188) | 73.04% (813/1113) | 79.94% (311/389) | 79.41% (787/991) |

Las [seis figuras de sesión](evidencias/bloque-4/index.html) muestran el bloqueo API con sesión demo presente, la recarga y el cierre de sesión de demostración, y la guarda en espera y la denegación en una prueba de componente. Se verificaron en Edge `157.0.4341.60`. El conjunto de evidencias reúne 28 figuras. Las capturas distinguen demostración, pruebas de componente e interfaces API cerradas. La evidencia real de Spring Boot sigue pendiente.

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
- [x] Integrar las lecturas de productos, categorías, equipos e imágenes en el modo API.
- [ ] Integrar usuarios y roles.
- [ ] Integrar login y registro.
- [x] Integrar las lecturas de regiones y comunas en el formulario API.
- [ ] Integrar direcciones.
- [x] Adaptar el carrito y separar su persistencia por modo.
- [ ] Integrar métodos de envío.
- [ ] Integrar métodos de pago.
- [ ] Integrar ventas.
- [ ] Integrar detalles de venta.
- [ ] Integrar panel administrativo.
- [ ] Ejecutar pruebas de integración.
- [ ] Acreditar la integración real antes de cerrar la entrega.

## Problemas conocidos

- Node.js 24.22.0 emite `DEP0060` durante las pruebas. Karma 6.4.4 utiliza `http-proxy` 1.18.1 para servir su proxy y esa dependencia llama a `util._extend`. Las versiones figuran en el árbol local de npm.
- La tienda de demostración usa el catálogo local de EP2. El modo API consulta los datos públicos de la base configurada. Las pruebas de red usan respuestas simuladas o servidores HTTP locales de pruebas y quedan pendientes las pruebas contra Spring Boot.

## Alcance de la validación

El frontend cuenta con servicios REST, gestión centralizada
de sesiones, protección de rutas y restricciones según roles.

Las funcionalidades fueron verificadas mediante 127 pruebas
automatizadas, pruebas HTTP locales y evidencias visuales.

La verificación de cierre del 29/11/2026 aprobó las 127 pruebas en
Edge Headless, ESLint y la compilación de Vite. Jasmine/Karma
registró 76,01 % de sentencias, 73,04 % de ramas, 79,94 % de
funciones y 79,41 % de líneas.

## Cierre local del 2 de diciembre de 2026

Ramas de trabajo: `ev3-cierre` en frontend y `ev3-cierre-backend` en backend.

- Según el diagnóstico de la sesión, JWT funciona y el cliente de prueba tiene dos opciones de pago y dos de envío. Faltan una dirección propia y el estado inicial `PENDIENTE`. El checkout identifica cada requisito faltante y conserva el carrito. La suite reproduce ese escenario y la ausencia individual de cada método.
- `VentaService` contrasta dirección, usuario y estado con los registros del servidor, exige cantidades positivas y valida el stock acumulado de cada producto. Bloquea los productos durante la transacción y calcula el total con precios y costo de envío del catálogo.
- El script manual del backend `scripts/checkout_prueba.sql` comprueba el ID, correo y rol del cliente, y la existencia de la comuna. Usa el esquema `public`, acepta un estado pendiente ya existente e incorpora la dirección ficticia solo si la cuenta sigue sin direcciones. Queda pendiente su ejecución autorizada y la comprobación del checkout con una venta real.
- La lectura de `GET /api/v1/productos` devolvió diez productos con diez URLs locales bajo `/img/`. Una imagen respondió HTTP 200. El frontend resuelve esas rutas sobre el origen de `VITE_API_URL`. En un despliegue, ese origen debe servir tanto `/api/v1` como `/img/`. Si se utiliza un proxy, ambas rutas deben apuntar al backend. La resolución con origen HTTPS se probó con datos simulados.
- La página Nosotros asigna frontend, integración REST y QA a Vicente Sáez, y backend y base de datos a Benjamín Pizarro.

| Verificación local | Resultado |
| --- | --- |
| Backend · Maven con Java 21 | 15 casos de JUnit/Mockito con repositorios simulados y una prueba de contexto Spring con H2 en memoria. 16 aprobados, cero fallos, errores u omitidos. |
| Frontend · `npm run test:ci` | 135/135 aprobadas en Edge Headless. Cobertura de líneas del 80,51 %. |
| Frontend · `npm run lint` y `npm run build` | Ambos finalizaron con código 0. |

Para iniciar desde cada repositorio en Windows:

- Backend con Docker Compose y su `.env` local configurado: `docker compose up --build backend` (puerto 8081). Para ejecutar las pruebas con Java 21: `.\mvnw.cmd test`.
- Frontend con dependencias instaladas y `.env.local` configurado con `VITE_MODO=api` y `VITE_API_URL=http://localhost:8081/api/v1`: `npm.cmd run dev -- --port 5173 --strictPort`.

### Registro con RUN en las ramas de cierre

La inspección de los metadatos de PostgreSQL se hizo en una transacción de solo lectura. La tabla `public.usuario` carecía de columnas `run` y `rut`. La dirección tiene claves obligatorias a usuario y comuna.

Para desplegar este cambio, aplicar primero la migración manual `scripts/registro_run.sql` del backend con autorización, luego desplegar el backend y por último el frontend. La migración se aplica una sola vez y agrega una columna nullable y una restricción única. Las cuentas existentes conservan un RUN nulo y su acceso por correo. Hibernate ahora usa `ddl-auto: validate` y el backend actualizado requiere la columna al iniciar. El script está pendiente de ejecución.

El alta pública valida el módulo 11 en React y Spring, asigna el rol `CLIENTE` y guarda las direcciones en la misma transacción que la cuenta. La restricción única protege también altas simultáneas. El RUN es de escritura en la API y queda fuera del JWT.

En la verificación aislada pasaron las 138 pruebas del frontend en Edge Headless, ESLint y la compilación de Vite. Maven con Java 21 aprobó 28 pruebas y generó el JAR ejecutable en una copia temporal del backend. Se verificaron con H2 y MockMvc el registro, la dirección persistida, el rol, el rechazo de duplicados y el acceso al perfil con JWT para cuentas nuevas y anteriores. El flujo sobre Neon queda pendiente de la migración autorizada.
