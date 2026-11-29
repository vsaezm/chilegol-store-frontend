# Contrato REST de ChileGol Store EV3

## Código fuente verificado

Revisión local de `chilegol-backend`, rama `main`, commit `3b3f209`. `pom.xml` declara Java 21, Spring Boot 4.1.2, el controlador PostgreSQL y `springdoc-openapi-starter-webmvc-ui` 3.0.0. El repositorio incluye `mvnw`, `mvnw.cmd` y `.mvn/wrapper/maven-wrapper.properties`. El mensaje del commit identifica Neon como destino de PostgreSQL. `application.yaml` configura el puerto `8081`, las variables `DB_URL`, `DB_USER` y `DB_PASSWORD`, y `ddl-auto: update`.

Los seis controladores declaran rutas bajo `/api/v1` y permiten cualquier origen en CORS. La URL local esperada es `http://localhost:8081/api/v1`. Se puede copiar `.env.example` a `.env.local` para configurar `VITE_API_URL`. Es una variable pública de Vite y debe contener solo la URL base. Los servicios agregan rutas relativas a esa base.

## Las 22 operaciones

La tabla usa rutas completas. Los parámetros de ruta son `Long` y ningún método declara parámetros de consulta. Las respuestas de éxito y las ramas de error de la tabla corresponden a lo que declaran explícitamente los controladores. La validación y el manejo de excepciones de Spring pueden producir otros errores. En particular, las búsquedas individuales de productos y usuarios lanzan `RuntimeException` cuando falta el registro y los controladores no mapean ese caso a un `404`.

| Método | Ruta | Entrada | Respuesta declarada |
| --- | --- | --- | --- |
| GET | `/api/v1/productos` | — | `200` lista de `Producto` |
| GET | `/api/v1/productos/{id}` | ID de producto | `200` `Producto` |
| GET | `/api/v1/productos/categoria/{idCategoria}` | ID de categoría | `200` lista de `Producto` |
| GET | `/api/v1/productos/equipo/{idEquipo}` | ID de equipo | `200` lista de `Producto` |
| POST | `/api/v1/productos` | `Producto`, con `@Valid` | `201` `Producto` |
| PUT | `/api/v1/productos/{id}` | ID de producto y `Producto`, con `@Valid` | `200` `Producto` |
| DELETE | `/api/v1/productos/{id}` | ID de producto | `204` sin cuerpo |
| GET | `/api/v1/usuarios` | — | `200` lista de `Usuario` |
| GET | `/api/v1/usuarios/{id}` | ID de usuario | `200` `Usuario` |
| POST | `/api/v1/usuarios/registro` | `Usuario`, con `@Valid` | `201` `Usuario` o `400` con el mensaje de la excepción capturada |
| POST | `/api/v1/usuarios/login` | `LoginRequest` con `correo` y `password` | `200` `Usuario` o `401` con el mensaje de la excepción capturada |
| GET | `/api/v1/catalogos/categorias` | — | `200` lista de `Categoria` |
| GET | `/api/v1/catalogos/equipos` | — | `200` lista de `Equipo` |
| GET | `/api/v1/ubicaciones/regiones` | — | `200` lista de `Region` |
| GET | `/api/v1/ubicaciones/regiones/{idRegion}/comunas` | ID de región | `200` lista de `Comuna` |
| GET | `/api/v1/ubicaciones/roles` | — | `200` lista de `Rol` |
| GET | `/api/v1/ventas` | — | `200` lista de `Venta` |
| GET | `/api/v1/ventas/usuario/{idUsuario}` | ID de usuario | `200` lista de `Venta` de ese usuario |
| POST | `/api/v1/ventas` | `Venta` | `201` `Venta` o `400` con el mensaje de la excepción capturada |
| GET | `/api/v1/ventas/catalogos/estados` | — | `200` lista de `Estado` |
| GET | `/api/v1/ventas/catalogos/metodos-envio` | — | `200` lista de `MetodoEnvio` |
| GET | `/api/v1/ventas/catalogos/metodos-pago` | — | `200` lista de `MetodoPago` |

Esta revisión no ofrece operaciones de edición o eliminación de usuarios, consulta de venta individual, actualización de venta ni CRUD independiente de imágenes o direcciones.

## Modelos y conversiones

Los identificadores del backend son `Long` generados con `IDENTITY`. Precios, stock, costo, total y cantidades son `Integer`. En el frontend los IDs enviados deben ser enteros positivos representables sin pérdida en JavaScript. Los adaptadores exponen los IDs de los catálogos como `id` y conservan sus nombres y relaciones.

| Modelo | Campos del backend y representación en el frontend |
| --- | --- |
| `Producto` | `idProducto`, `nombre`, `precio`, `stock`, `categoria`, `equipo`, `imagenes`. El adaptador expone `id`, los nombres de categoría y equipo y `idCategoria` e `idEquipo` para sus relaciones. Precio y stock provienen de la respuesta. `codigo`, `descripcion` y `stockCritico` existen solo en la demostración. |
| `Categoria`, `Equipo` | `idCategoria` o `idEquipo` y `nombre`. |
| `Imagen` | `idImagen`, `url`, `producto`. La referencia de vuelta a `producto` se excluye del JSON con `@JsonBackReference`. El adaptador conserva `id` y `url`, calcula `src` cuando puede obtener una URL HTTP(S) sin credenciales y selecciona la primera URL utilizable como `imagen`. |
| `Usuario` | `idUsuario`, `nombre`, `apellido`, `correo`, `password`, `rol`, `direcciones`. `password` es de escritura para Jackson y el adaptador lo omite incluso si aparece en una respuesta. `idUsuario` se expone como `id` y `apellido` como `apellidos`. La primera dirección aporta los campos de presentación `direccion`, `comuna` y `region`; la lista completa conserva sus identificadores. `run` y `fechaNacimiento` son campos locales de EP2. |
| `Rol` | `idRol` y `nombre`. El modelo es una entidad y `nombre` es un `String`. Los comentarios nombran `ADMIN`, `VENDEDOR` y `CLIENTE`. El adaptador usa `Administrador`, `Vendedor` y `Cliente` para mostrarlos y deja `tipo` en `null` ante un nombre desconocido. Se desconoce el contenido efectivo de la tabla y sus IDs. |
| `Direccion` | `idDireccion`, `calle`, `numero`, `detalle`, `comuna`, `usuario`. `numero` es texto. La referencia de vuelta a `usuario` se excluye del JSON con `@JsonBackReference`. El adaptador conserva la comuna y su región. |
| `Comuna`, `Region` | `Comuna` contiene `idComuna`, `nombre` y `region`. `Region` contiene `idRegion` y `nombre`. |
| `Venta` | `idVenta`, `fecha`, `total`, `usuario`, `direccion`, `estado`, `metodoEnvio`, `metodoPago`, `detalles`. El adaptador conserva el total, la fecha sin reinterpretar su zona horaria y los datos de las relaciones. `fecha` es `LocalDateTime` y se establece en `@PrePersist`. |
| `DetalleVenta` | `idDetalle`, `cantidad`, `precioUnitario`, `producto`, `venta`. La referencia de vuelta a `venta` se excluye del JSON con `@JsonBackReference`. El adaptador conserva el precio histórico aunque el precio actual del producto difiera. |
| `Estado`, `MetodoEnvio`, `MetodoPago` | `idEstado`, `idMetodoEnvio` o `idMetodoPago`, respectivamente, y `nombre`. `MetodoEnvio` agrega `costo`. |

### Cuerpos preparados por el frontend

- **Producto.** Envía `nombre`, `precio`, `stock`, `categoria: { idCategoria }`, `equipo: { idEquipo }` y, opcionalmente, `imagenes: [{ url }]`. En `PUT`, el servicio Java reemplaza la lista de imágenes cuando la recibe. Omitirla conserva la lista y enviar `[]` la vacía.
- **Login.** Convierte `clave` en `password` y envía `correo`. El resultado se adapta como un usuario.
- **Registro.** Envía `nombre`, `apellido`, `correo`, `password` y, si corresponde, `direcciones: [{ calle, numero, detalle, comuna: { idComuna } }]`. El adaptador omite el rol. El servicio Java busca `CLIENTE` por nombre cuando falta el rol.
- **Venta.** Envía `usuario: { idUsuario }`, `direccion: { idDireccion }`, `estado: { idEstado }`, `metodoEnvio: { idMetodoEnvio }`, `metodoPago: { idMetodoPago }` y `detalles: [{ producto: { idProducto }, cantidad }]`. El frontend exige al menos una línea y cantidades positivas. El servicio Java ajusta stock y calcula el precio unitario y total con el precio del producto y el costo de envío dentro de su método transaccional. La fecha, el total y los precios unitarios se omiten del cuerpo preparado.

Los controladores devuelven la entidad guardada. El código puede conservar relaciones construidas solo con el identificador, como la categoría de un producto o la comuna de una dirección recién registrada. El servicio frontend expone `{ id }` al crear o actualizar un producto y al registrar un usuario. Al registrar una venta, expone `{ id, fecha, total }`. Las consultas adaptan los modelos completos para su presentación.

Como decisión del frontend, las rutas de imágenes relativas se resuelven desde el origen de la API. El contrato Java solo define `url` como texto. El servidor que aloja esas rutas y su convención efectiva siguen pendientes de confirmación. Al integrar las vistas, se debe pasar `imagen` directamente al átomo `Image`, que ofrece el respaldo visual existente. El resolvedor local de EP2 está diseñado para nombres de archivos del catálogo de demostración.

## Seguridad observada en el código

- No hay dependencias de Spring Security ni se encontró un filtro de autenticación, emisión o validación de JWT, renovación, cierre de sesión del servidor o restricciones efectivas por rol.
- El login compara la contraseña directamente y devuelve `Usuario`. El registro persiste el objeto recibido y solo aplica el rol `CLIENTE` por defecto cuando el rol viene ausente. El servidor necesita validar y asignar el rol por su cuenta y almacenar contraseñas con un codificador adecuado.
- Las rutas de usuarios y ventas exponen datos personales. Las escrituras de productos, usuarios y ventas dependen hoy de los datos aportados por el cliente. La autorización y la comprobación de pertenencia de los recursos corresponden al backend.
- El frontend mantiene desconectadas las pantallas del servidor. En `crearServiciosRest`, el cliente HTTP público se usa para consultas de productos y catálogos. Login, registro, lecturas de usuarios y ventas y escrituras requieren un transporte restringido inyectado explícitamente. La aplicación no configura ese transporte. En las pruebas ambos transportes usan el cliente HTTP con `fetch` simulado.

## Verificación y pendientes

- **Código fuente.** Se verificaron las rutas, firmas de controladores, entidades, reglas en los servicios y configuración declarada en `3b3f209`.
- **Pruebas simuladas.** La suite ejercita las 22 rutas, los métodos y cuerpos de las solicitudes, el transporte restringido, los adaptadores, las respuestas vacías y malformadas, los errores HTTP y la cancelación. Una lista vacía válida es `[]`; un cuerpo ausente al consultar un objeto o lista se rechaza. `DELETE 204` se conserva como `null`.
- **Servidor real.** No se arrancó Spring Boot ni se contactó PostgreSQL. La disponibilidad del servidor, los datos de sus catálogos, el formato de errores en ejecución y el origen real de imágenes siguen por comprobar.
- **Inicio del bloque 2.** Acordar con Benjamín una instancia de prueba aislada con datos de prueba. En esa instancia, verificar el catálogo público, las relaciones, el formato real de la respuesta, los errores, CORS y las imágenes. Con el contrato confirmado, conectar el catálogo público con estados de carga, vacío y error, y conservar la opción de demostración.
- **Habilitación de flujos protegidos.** Confirmar el contrato de autenticación JWT, vencimiento, renovación y cierre de sesión. Verificar contraseñas codificadas, asignación de rol en el servidor y comprobación de pertenencia de cuentas, direcciones y ventas. Validar en el servidor el acceso total de `ADMIN`, la lectura de listado y detalle de productos y órdenes de `VENDEDOR`, y el acceso a la tienda y sus propios recursos de `CLIENTE`. El detalle individual de órdenes requiere acordar una ruta o un comportamiento respaldado por el contrato. Verificar además validación y consistencia del stock antes de habilitar ventas reales.
