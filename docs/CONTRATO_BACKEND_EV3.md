# Contrato REST de ChileGol Store EV3

## Contrato vigente del cierre — 11/12/2026

Para las ramas locales actuales prevalecen este resumen y [CIERRE_EFT.md](CIERRE_EFT.md). Se conserva debajo la revisión histórica de `ed362fd`.

- PostgreSQL con `ddl-auto: validate`, `dockerfile` y Compose. Neon requiere migración RUN previa.
- BCrypt y JWT; proveedor concreto conectado en App; token en sessionStorage y perfil verificado al restaurar. Sin endpoint refresh/revocación; cierre local y reautenticación tras caducidad.
- GET catálogo/imágenes/ubicaciones públicos. Catálogos de venta bajo `/api/v1/ventas/catalogos/*`, autenticados.
- CRUD productos: ADMIN; POST sin ID, nombre máximo 100, precio/stock enteros no negativos y relaciones obligatorias. Usuarios: lista ADMIN; detalle ADMIN o titular. Ventas: listado global ADMIN/VENDEDOR; historial propio CLIENTE; POST ADMIN/CLIENTE, con titularidad del cliente comprobada.
- Registro público con RUN/dirección y rol CLIENTE asignado por servidor. Duplicados identificados: 409. Ruta privada sin JWT válido: 401. Permiso insuficiente: 403. Validación de producto: 400. IDs inexistentes aún no tienen mapeo general a 404.
- Venta PENDIENTE con dirección propia, métodos existentes, precios del catálogo, bloqueo de productos y transacción; sin cobro bancario ni idempotencia.
- 22 operaciones/18 rutas Swagger. CRUD y compra React probados en PostgreSQL local; Neon solo lectura. No hay CRUD de usuarios ni renovación JWT.

Los apartados históricos sobre proveedor futuro, login sin hash o integración sin ejecutar no describen estas ramas de cierre. Pendientes actuales: [MATRIZ_EFT.md](MATRIZ_EFT.md).

La actualización del 2 de diciembre documenta el registro y el login de las ramas locales de cierre en las tablas de operaciones, modelos y cuerpos. Los apartados históricos de seguridad y conexión describen la revisión del commit `ed362fd`. El estado de las pruebas y el orden de despliegue del registro con RUN figuran en [ESTADO_EV3.md](ESTADO_EV3.md#registro-con-run-en-las-ramas-de-cierre).

## Código fuente verificado

Revisión de solo lectura de `chilegol-backend` publicado en `main` y `backend`, commit `ed362fd`. `pom.xml` declara Java 21, Spring Boot 4.1.2, el controlador PostgreSQL y `springdoc-openapi-starter-webmvc-ui` 3.0.0. El repositorio incluye `mvnw`, `mvnw.cmd` y `.mvn/wrapper/maven-wrapper.properties`. La configuración admite PostgreSQL mediante variables de entorno. La revisión publicada incluye `.dockerignore` y `docker-compose.yml`. `application.yaml` configura el puerto `8081`, las variables `DB_URL`, `DB_USER` y `DB_PASSWORD`, y `ddl-auto: update`.

Los seis controladores declaran rutas bajo `/api/v1` y permiten cualquier origen en CORS. La URL local esperada es `http://localhost:8081/api/v1`. Se puede copiar `.env.example` a `.env.local` para configurar `VITE_API_URL`. Es una variable pública de Vite y debe contener solo la URL base. Los servicios agregan rutas relativas a esa base.

Compose declara `build: .` y espera un archivo `.env` en el entorno de despliegue. El árbol publicado de `ed362fd` carece de `Dockerfile`. Para la validación aislada está disponible la vía de Java 21 y Maven Wrapper.

## Las 22 operaciones

La tabla usa rutas completas. Los parámetros de ruta son `Long` y ningún método declara parámetros de consulta. Las respuestas de éxito y las ramas de error de la tabla corresponden a lo que declaran explícitamente los controladores. La validación y el manejo de excepciones de Spring pueden producir otros errores. En particular, las búsquedas individuales de productos y usuarios lanzan `RuntimeException` cuando falta el registro y los controladores no mapean ese caso a un `404`.

El acceso de la última columna describe el uso previsto en ChileGol a partir del Anexo 1. **Público** indica lectura de tienda sin sesión. **Inicio de sesión o registro** indica una operación previa a la sesión que requiere protección del backend. Si se nombran roles, el uso previsto exige sesión y autorización. **Por acordar** marca catálogos auxiliares cuya política de acceso debe confirmarse. La revisión `ed362fd` carece de controles efectivos para aplicar esta columna.

| Método | Ruta | Uso | Entrada | Respuesta declarada | Acceso previsto |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/productos` | Listar productos | — | `200` lista de `Producto` | Público. Lectura también en panel de `ADMIN` y `VENDEDOR`. |
| GET | `/api/v1/productos/{id}` | Obtener detalle | ID de producto | `200` `Producto` | Público. Lectura también en panel de `ADMIN` y `VENDEDOR`. |
| GET | `/api/v1/productos/categoria/{idCategoria}` | Filtrar por categoría | ID de categoría | `200` lista de `Producto` | Público |
| GET | `/api/v1/productos/equipo/{idEquipo}` | Filtrar por equipo | ID de equipo | `200` lista de `Producto` | Público |
| POST | `/api/v1/productos` | Crear producto | `Producto`, con `@Valid` | `201` `Producto` | `ADMIN` |
| PUT | `/api/v1/productos/{id}` | Actualizar producto | ID de producto y `Producto`, con `@Valid` | `200` `Producto` | `ADMIN` |
| DELETE | `/api/v1/productos/{id}` | Eliminar producto | ID de producto | `204` sin cuerpo | `ADMIN` |
| GET | `/api/v1/usuarios` | Listar usuarios | — | `200` lista de `Usuario` | `ADMIN` |
| GET | `/api/v1/usuarios/{id}` | Consultar usuario | ID de usuario | `200` `Usuario` | `ADMIN`. Cualquier uso para la cuenta propia debe validar titularidad. |
| POST | `/api/v1/usuarios/registro` | Registrar cuenta | `Usuario` con RUN obligatorio | `201` con la cuenta creada, `400` por datos inválidos o `409` por duplicado | Público |
| POST | `/api/v1/usuarios/login` | Comprobar credenciales | `LoginRequest` con `correo` y `password` | `200` con `AuthResponse` o `401` por credenciales incorrectas | Público |
| GET | `/api/v1/catalogos/categorias` | Listar categorías | — | `200` lista de `Categoria` | Público |
| GET | `/api/v1/catalogos/equipos` | Listar equipos | — | `200` lista de `Equipo` | Público |
| GET | `/api/v1/ubicaciones/regiones` | Listar regiones | — | `200` lista de `Region` | Por acordar según uso en registro o compra |
| GET | `/api/v1/ubicaciones/regiones/{idRegion}/comunas` | Listar comunas de una región | ID de región | `200` lista de `Comuna` | Por acordar según uso en registro o compra |
| GET | `/api/v1/ubicaciones/roles` | Listar roles | — | `200` lista de `Rol` | Por acordar según uso en administración |
| GET | `/api/v1/ventas` | Listar órdenes y sus detalles | — | `200` lista de `Venta` | `ADMIN` y `VENDEDOR` en lectura |
| GET | `/api/v1/ventas/usuario/{idUsuario}` | Consultar historial | ID de usuario | `200` lista de `Venta` de ese usuario | `ADMIN` y `CLIENTE` para su historial en la tienda |
| POST | `/api/v1/ventas` | Registrar compra | `Venta` | `201` `Venta` o `400` con el mensaje de la excepción capturada | `CLIENTE` para su compra en la tienda. Uso administrativo por acordar. |
| GET | `/api/v1/ventas/catalogos/estados` | Listar estados de órdenes | — | `200` lista de `Estado` | Por acordar según uso en compra y gestión de órdenes |
| GET | `/api/v1/ventas/catalogos/metodos-envio` | Listar formas de envío | — | `200` lista de `MetodoEnvio` | Por acordar según flujo de compra |
| GET | `/api/v1/ventas/catalogos/metodos-pago` | Listar formas de pago | — | `200` lista de `MetodoPago` | Por acordar según flujo de compra |

Esta revisión no ofrece operaciones de edición o eliminación de usuarios, consulta de venta individual, actualización de venta ni CRUD independiente de imágenes o direcciones.

## Modelos y conversiones

Los identificadores del backend son `Long` generados con `IDENTITY`. Precios, stock, costo, total y cantidades son `Integer`. En el frontend los IDs enviados deben ser enteros positivos representables sin pérdida en JavaScript. Los adaptadores exponen los IDs de los catálogos como `id` y conservan sus nombres y relaciones.

| Modelo | Campos del backend y representación en el frontend |
| --- | --- |
| `Producto` | `idProducto`, `nombre`, `precio`, `stock`, `categoria`, `equipo`, `imagenes`. El adaptador expone `id`, los nombres de categoría y equipo y `idCategoria` e `idEquipo` para sus relaciones. Precio y stock provienen de la respuesta. `codigo`, `descripcion` y `stockCritico` existen solo en la demostración. |
| `Categoria`, `Equipo` | `idCategoria` o `idEquipo` y `nombre`. |
| `Imagen` | `idImagen`, `url`, `producto`. La referencia de vuelta a `producto` se excluye del JSON con `@JsonBackReference`. El adaptador conserva `id` y `url`, calcula `src` cuando puede obtener una URL HTTP(S) sin credenciales y selecciona la primera URL utilizable como `imagen`. |
| `Usuario` | `idUsuario`, `nombre`, `apellido`, `correo`, `run`, `password`, `rol`, `direcciones`. En las ramas de cierre, `run` y `password` son de escritura para Jackson. `idUsuario` se expone como `id` y `apellido` como `apellidos`. La primera dirección aporta los campos de presentación `direccion`, `comuna` y `region`. La lista completa conserva sus identificadores. `fechaNacimiento` pertenece al modo local de EP2. |
| `Rol` | `idRol` y `nombre`. El modelo es una entidad y `nombre` es un `String`. Los comentarios nombran `ADMIN`, `VENDEDOR` y `CLIENTE`. El adaptador usa `Administrador`, `Vendedor` y `Cliente` para mostrarlos y deja `tipo` en `null` ante un nombre desconocido. Se desconoce el contenido efectivo de la tabla y sus IDs. |
| `Direccion` | `idDireccion`, `calle`, `numero`, `detalle`, `comuna`, `usuario`. `numero` es texto. La referencia de vuelta a `usuario` se excluye del JSON con `@JsonBackReference`. El adaptador conserva la comuna y su región. |
| `Comuna`, `Region` | `Comuna` contiene `idComuna`, `nombre` y `region`. `Region` contiene `idRegion` y `nombre`. |
| `Venta` | `idVenta`, `fecha`, `total`, `usuario`, `direccion`, `estado`, `metodoEnvio`, `metodoPago`, `detalles`. El adaptador conserva el total, la fecha sin reinterpretar su zona horaria y los datos de las relaciones. `fecha` es `LocalDateTime` y se establece en `@PrePersist`. |
| `DetalleVenta` | `idDetalle`, `cantidad`, `precioUnitario`, `producto`, `venta`. La referencia de vuelta a `venta` se excluye del JSON con `@JsonBackReference`. El adaptador conserva el precio histórico aunque el precio actual del producto difiera. |
| `Estado`, `MetodoEnvio`, `MetodoPago` | `idEstado`, `idMetodoEnvio` o `idMetodoPago`, respectivamente, y `nombre`. `MetodoEnvio` agrega `costo`. |

### Cuerpos preparados por el frontend

- **Producto.** Envía `nombre`, `precio`, `stock`, `categoria: { idCategoria }`, `equipo: { idEquipo }` y, opcionalmente, `imagenes: [{ url }]`. En `PUT`, el servicio Java reemplaza la lista de imágenes cuando la recibe. Omitirla conserva la lista y enviar `[]` la vacía.
- **Login.** Convierte `clave` en `password` y envía `correo`. La respuesta contiene el JWT, ID, nombre, correo y rol. Las cuentas históricas con RUN nulo pueden seguir iniciando sesión.
- **Registro.** Envía `run`, `nombre`, `apellido`, `correo`, `password` y la dirección con `calle`, `numero`, `detalle` y `comuna: { idComuna }`. El RUN lleva de seis a ocho dígitos de cuerpo y un verificador de módulo 11, sin separadores. Se normalizan la K, los espacios exteriores y los ceros iniciales redundantes. El servidor asigna `CLIENTE` y vincula cada dirección nueva a la cuenta. Ante un duplicado identificado, el cuerpo del HTTP 409 incluye `codigo` con `RUN_DUPLICADO` o `CORREO_DUPLICADO`.
- **Venta.** Envía `usuario: { idUsuario }`, `direccion: { idDireccion }`, `estado: { idEstado }`, `metodoEnvio: { idMetodoEnvio }`, `metodoPago: { idMetodoPago }` y `detalles: [{ producto: { idProducto }, cantidad }]`. El frontend exige al menos una línea y cantidades positivas. El servicio Java ajusta stock y calcula el precio unitario y total con el precio del producto y el costo de envío dentro de su método transaccional. La fecha, el total y los precios unitarios se omiten del cuerpo preparado.

Los controladores devuelven la entidad guardada. El código puede conservar relaciones construidas solo con el identificador, como la categoría de un producto o la comuna de una dirección recién registrada. El servicio frontend expone `{ id }` al crear o actualizar un producto y al registrar un usuario. Al registrar una venta, expone `{ id, fecha, total }`. Las consultas adaptan los modelos completos para su presentación.

Como decisión del frontend, las rutas de imágenes relativas se resuelven desde el origen de la API. El contrato Java solo define `url` como texto. El servidor que aloja esas rutas y su convención efectiva siguen pendientes de confirmación. Al integrar las vistas, se debe pasar `imagen` directamente al átomo `Image` cuando tenga una URL y usar `resolverImagen()` si es `null`. El átomo gestiona los errores de carga. El resolvedor local de EP2 está diseñado para nombres de archivos del catálogo de demostración.

## Seguridad observada en la revisión histórica de `ed362fd`

- No hay dependencias de Spring Security ni se encontró un filtro de autenticación, emisión o validación de JWT, renovación, cierre de sesión del servidor o restricciones efectivas por rol.
- El login compara la contraseña directamente y devuelve `Usuario`. El registro persiste el objeto recibido y solo aplica el rol `CLIENTE` por defecto cuando el rol viene ausente. El servidor necesita validar y asignar el rol por su cuenta y almacenar contraseñas con un codificador adecuado.
- Las rutas de usuarios y ventas exponen datos personales. Las escrituras de productos, usuarios y ventas dependen hoy de los datos aportados por el cliente. La autorización y la comprobación de pertenencia de los recursos corresponden al backend.
- En `VITE_MODO=api` la aplicación llama al cliente público para catálogo, carrito, regiones y comunas. El login local y sus roles se utilizan exclusivamente en demostración. Las funciones privadas y las escrituras REST requieren un transporte restringido. La aplicación conectada carece de ese transporte y las pruebas lo simulan. El transporte en memoria de la demo atiende las órdenes ficticias y sus catálogos sin llamadas HTTP.

## Verificación y pendientes

- **Código fuente.** Se verificaron las rutas, firmas de controladores, entidades, reglas en los servicios y configuración declarada en `ed362fd`.
- **Pruebas simuladas.** La suite ejercita las 22 rutas, los métodos y cuerpos de las solicitudes, el transporte restringido, los adaptadores, las respuestas vacías y malformadas, los errores HTTP y la cancelación. Una lista vacía válida es `[]`; un cuerpo ausente al consultar un objeto o lista se rechaza. `DELETE 204` se conserva como `null`.
- **HTTP local de pruebas.** Jasmine ejecuta el `fetch` del navegador contra respuestas JSON servidas por Karma. Un `200` de catálogo y otro de detalle prueban el flujo `interfaz → servicio → cliente HTTP → servidor de pruebas → adaptador`. Un `404` de detalle prueba que `ErrorHttp` entrega el estado y el detalle al consumidor. El estado real para un producto inexistente sigue por comprobar en Spring Boot.
- **Servidor real.** No se arrancó Spring Boot ni se contactó PostgreSQL. La disponibilidad del servidor, los datos de sus catálogos, el formato de errores en ejecución y el origen real de imágenes siguen por comprobar.
- **Siguiente integración.** En una instancia aislada y autorizada, verificar el catálogo público, las ubicaciones, las relaciones, el formato real de las respuestas y errores, CORS y el origen de las imágenes.
- **Habilitación de flujos protegidos.** Confirmar el contrato de autenticación JWT, vencimiento, renovación y cierre de sesión. Verificar contraseñas codificadas, asignación de rol en el servidor y comprobación de pertenencia de cuentas, direcciones y ventas. Validar en el servidor el acceso total de `ADMIN`, la lectura de listado y detalle de productos y órdenes de `VENDEDOR`, y el acceso a la tienda y sus propios recursos de `CLIENTE`. `Venta.detalles` ya forma parte de los modelos que devuelve el listado. Confirmar en el entorno de prueba que esa respuesta se carga completa y expone solo los datos autorizados para el vendedor antes de usarla en la vista de detalle. Verificar además validación y consistencia del stock antes de habilitar ventas reales.

## Evidencia de integración para la evaluación

- **Anexo 1.** En el modelo del proyecto, `Venta` y `DetalleVenta` desempeñan los papeles de boleta y detalle de boleta de la figura propuesta. Para la presentación, mostrar el flujo de una consulta desde la tienda hasta la API y la respuesta adaptada. Verificar la URL efectiva de Swagger cuando haya una instancia autorizada.
- **Anexo 2.** El documento de APIs e Integración debe incluir la URL real, las rutas, el flujo de datos, las pruebas y sus resultados. Cuando la interfaz consuma Spring Boot, registrar una captura de la solicitud y capturas de las respuestas de éxito y de error visibles en la tienda, con una explicación por figura.
- **Anexo 3.** La tabla de este contrato sirve como base para documentar método, ruta, descripción, entradas, respuestas y política de acceso. Completar la clasificación pública o privada, el requisito de autenticación y los roles con la política que se verifique en el servidor.
- **Anexo 4.** El manual final requiere el entorno, la instalación, la configuración y los pasos de registro, acceso y uso. Documentar las funciones que pueda ejecutar cada rol con capturas de ChileGol, numeradas, tituladas, con nota y borde negro de 1 px.

## Consumo REST en las interfaces

- `Home`, `Products`, `Categories` y `ProductDetail` usan el listado, los catálogos y el detalle. Si se seleccionan ambos filtros, se solicita la categoría y se aplica el ID de equipo sobre esa respuesta. La búsqueda se aplica a los resultados. Las imágenes HTTP(S) conservan su URL y las rutas relativas se resuelven desde el origen de la API. El respaldo local se usa ante ausencia, valor inválido o error de carga. No hay carga de archivos.
- El carrito API conserva ID y cantidad. Al abrir carrito o checkout, consulta `GET /productos` y cruza los IDs para informar precios, stock y productos ausentes sin depender del estado devuelto por una consulta individual. El carrito demo conserva su clave y la recuperación de datos previos. Las líneas sin stock suficiente impiden continuar.
- `AdminProductsApi` y `ProductFormApi` admiten crear, editar y eliminar mediante un transporte autorizado, y recargan el listado tras el éxito. Se prueban con respuestas simuladas. Usan los IDs de categoría y equipo. Código, descripción y stock crítico pertenecen al formulario de demostración. Al editar imágenes, conservar la lista omite `imagenes`; vaciar el campo después de cambiarlo envía `[]`.
- `RegisterApi` permite consultar regiones y comunas en API. Reinicia la comuna al cambiar de región. El envío probado pasa `nombre`, `apellido`, `correo`, `password` y direcciones con `calle`, `numero`, `detalle` e ID de comuna, sin asignar rol. `UsuariosApi` prepara lista y detalle. La edición y el borrado de usuarios pertenecen a la demostración.
- El checkout usa la dirección del comprador y los catálogos de estado, envío y pago. El frontend busca el nombre `Pendiente` en lugar de fijar un ID. Falta que el backend confirme ese estado inicial o lo determine en el servidor. Se comprueban precio y stock antes de registrar. El total definitivo y el identificador provienen de la respuesta de la venta. El frontend bloquea envíos concurrentes y conserva el carrito si falla el POST. La API inspeccionada registra una venta y no confirma un pago bancario. Ante un resultado incierto por pérdida de conexión, falta un contrato de idempotencia o consulta que permita reintentar con seguridad.
- El historial del comprador solo consulta `ventas/usuario/{idUsuario}` con el ID de la sesión entregada al componente. Reutiliza el detalle del listado, al igual que el panel. Activarlo en modo API exige que el backend verifique la titularidad y que el vendedor reciba únicamente los campos autorizados.

## Autenticación y sesión

Las ramas publicadas `main` y `backend` apuntan a `ed362fd`. El código mantiene el login que compara contraseñas directamente, el CORS abierto de los controladores y las consultas de ventas por ID de usuario sin comprobación de titularidad. La sesión de React admite un proveedor abstracto. La aplicación omite ese proveedor hasta confirmar un backend y una instancia autorizados.

### Interfaz interna del frontend

El futuro adaptador implementará `restaurar({ signal })`, `iniciar(credenciales, { signal })` y `cerrar({ signal })`. Estos son métodos JavaScript, no rutas ni formatos de respuesta del backend. `restaurar` devuelve `null` si el servidor confirma que no hay sesión. Una identidad válida expone internamente `id`, `nombre`, `rol` e `idDirecciones` cuando el servidor haya confirmado dichas direcciones. El frontend conserva esos campos en memoria y deja el transporte y la persistencia de credenciales al contrato de autenticación que se verifique en el servidor. `ErrorSesion` permite al adaptador distinguir expiración, revocación e identidad inválida cuando el servidor proporcione esa distinción.

| Resultado | Comportamiento del frontend |
| --- | --- |
| Restauración en curso | La guarda muestra el estado de comprobación y deja sin montar el recurso privado. |
| Login `401` | Muestra credenciales inválidas y permite corregirlas. |
| Restauración `401` | Tratar como sesión ausente. Un motivo explícito permite distinguir revocación o expiración. |
| Solicitud privada `401` | Invalida la identidad y cancela las demás solicitudes privadas. Un `401` genérico no se interpreta como expiración confirmada. |
| Solicitud privada `403` | Mantiene la identidad y entrega el error al consumidor. |
| Fallo de red o cancelación de solicitud privada | Mantiene la identidad, propaga el error y permite decidir en la vista. |
| Cierre de sesión | Oculta la identidad y cancela solicitudes privadas al comenzar. Si la revocación no se confirma por error de comunicación, mantiene cerrado el acceso y permite reintentar explícitamente. |

La guarda de transporte deniega por defecto las operaciones que carecen de regla. El vendedor puede consultar el listado de órdenes y el administrador puede gestionar productos y consultar usuarios y órdenes. Para historial y compra se exige el ID de la identidad comprobada y, al registrar una venta, una dirección verificada de esa identidad. El backend debe repetir estas verificaciones. Los roles desconocidos se quedan sin recursos privados. Los errores no provocan renovación automática ni repetición de escrituras.

### Conexión pendiente por archivo

1. Crear un adaptador de autenticación cuando se publiquen las operaciones de inicio, comprobación de identidad, renovación y cierre, con respuestas y semántica `401` y `403` verificadas. Si usa cookies HttpOnly, aplicar las reglas confirmadas de origen, credenciales y CSRF. Si usa Bearer, aplicar el mecanismo de transporte, vencimiento y renovación confirmado. No usar el login anterior como sesión segura.
2. En `src/App.jsx`, entregar ese adaptador a `useSesionApi` y usar su identidad para `MainLayout`, el panel y las guardas de cuenta. Conectar `AdminProductsApi`, `UsuariosApi`, `AdminOrders`, `MisCompras` y `Checkout` solo después de comprobar identidad y permisos. Cargar direcciones de la cuenta mediante el contrato real para construir el comprador. El registro público requerirá su propio transporte aprobado, con rol asignado en el servidor.
3. Usar `sesionApi.proteger(transporteAutorizado)` como `solicitarRestringido` de `crearServiciosRest` cuando se confirmen las operaciones privadas. El transporte concreto debe seguir reutilizando `src/services/api.js`. Confirmar el método de renovación y mantener una única renovación en curso si el contrato la necesita. Antes de habilitar el POST de ventas, confirmar la política de idempotencia o recuperación ante resultados inciertos.
4. Repetir en Spring Boot las pruebas de recarga, caducidad, revocación, cierre, roles, titularidad y CORS. Registrar en Swagger las operaciones efectivas y capturar su evidencia sin exponer credenciales.

### Entorno de integración aislado

El repositorio exige Java 21 y trae Maven Wrapper. La terminal local seleccionaba Java 8 y no se encontró una instancia local verificada en los puertos esperados. Para un entorno futuro autorizado, preparar una base PostgreSQL desechable con sus propios datos ficticios y un usuario limitado a esa base. Comprobar que `DB_URL`, `DB_USER` y `DB_PASSWORD` de esa sesión de terminal apuntan al entorno aislado antes de ejecutar `mvnw.cmd spring-boot:run` con Java 21 desde el repositorio del backend. `ddl-auto: update` puede modificar el esquema elegido. Mantener las variables fuera del frontend, de Git y de las capturas. Con el servicio listo, verificar primero el origen de Vite, Swagger y lecturas públicas. Las escrituras requieren además autorización específica para esa base de pruebas y autenticación efectiva. Este procedimiento quedó documentado y aún no se ejecutó.
