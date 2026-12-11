# Informe de cierre EFT — ChileGol Store

**Auditoría del 11/12/2026.** Resultado: funcionamiento integrado acreditado en entorno local aislado; **destino definitivo de la demostración: PostgreSQL local**, elegido por el usuario. Se preparan commits locales y ZIP; no se ejecuta push. Se conservaron todos los cambios locales encontrados, las ramas `ev3-cierre` y `ev3-cierre-backend`, el diseño y Atomic Design.

## 1. Criterio de aceptación

Se leyeron los dos PDF oficiales aportados. La pauta EFT distingue encargo 40 % y defensa 60 %, con 16 indicadores ponderados. El anexo detalla reglas de formulario, roles, flujos y entregables. La [matriz completa](MATRIZ_EFT.md) contrasta cada indicador con código, evidencia y pendientes, sin asignar una nota inventada. La pauta no autoriza acciones sobre repositorios o Neon; se mantuvieron las restricciones del usuario.

## 2. Auditoría de cambios existentes

Frontend tenía diez archivos modificados al inicio: contrato/estado, ProductFormApi, About, Checkout, RegisterApi, adaptadores, FlujosApi, rest.spec y validaciones. Backend tenía modificaciones en POM, usuario/controlador/repositorios/servicios, application.yaml, pruebas y scripts SQL sin seguimiento. Se inspeccionaron diff y archivos completos relevantes antes de editar.

Los cambios anteriores de RUN son consistentes entre formulario, adaptador, servicio Java, columna única y script SQL; requieren migración previa al backend. Los de checkout recalculan precios y total, comprueban titularidad de dirección, agregan cantidades repetidas y toman bloqueo pesimista de productos dentro de transacción. Los cambios de imágenes resuelven URLs localhost sobre el origen configurado. Se reutilizaron y probaron, sin desarrollarlos nuevamente.

No se atribuyen a esta auditoría las implementaciones previas de JWT, RUN, carrito, ventas, imágenes ni la actualización de autoría en Nosotros.

## 3. Correcciones de esta auditoría

| Problema encontrado | Corrección mínima | Verificación |
| --- | --- | --- |
| Registro API no reutilizaba límites académicos ya existentes | Reutilización de validadores de nombre, apellidos, correo, clave y calle; errores por campo y autocompletar | Nueva prueba negativa en `FlujosApi.spec.js`; suite 139/139 |
| Vendedor podía registrar ventas mediante HTTP aunque la UI lo impedía | POST `/api/v1/ventas` restringido a ADMIN/CLIENTE | JUnit/MockMvc y HTTP PostgreSQL: vendedor recibe 403 |
| Vendedor podía consultar perfil ajeno | Solo ADMIN o titular pueden consultar `/usuarios/{id}`; perfil propio del vendedor conservado | JUnit y HTTP real: ajeno 403; propio 200 |
| Backend admitía precio/stock negativos y relaciones ausentes en productos | `@Min(0)`, `@NotNull` y nombre de máximo 100 caracteres | JUnit y HTTP real: entrada inválida 400, sin guardar |
| POST de producto aceptaba ID existente y podía convertirse en actualización | Rechazo explícito de ID en creación y mapeo a 400 | Regresión CRUD JUnit |
| Error de validación HTTP real terminaba como 403 al pasar por `/error` | Permitir dispatcher interno ERROR y responder 401 ante ausencia de autenticación | Descubierto por prueba HTTP real; posterior stock negativo 400 y JWT inválido 401 |
| Faltaba prueba integrada reproducible con PostgreSQL | Prueba optativa React/Karma y verificación HTTP; arranque/fixture local separado | Ambas aprobadas contra PostgreSQL 16 local, sin mocks del transporte |

Se ajustaron configuración de ESLint para las pruebas optativas e ignorado de `tmp/` para evitar incorporar logs/artefactos temporales. No se actualizaron dependencias.

## 4. Resultados comprobados

| Verificación | Resultado y alcance |
| --- | --- |
| `npm.cmd run test:ci` | **139/139 aprobadas** en Edge Headless. Componentes, servicios, errores y flujos con mocks/servidor de prueba según cada suite. |
| Cobertura frontend | Sentencias **80,27 %**, ramas **76,51 %**, funciones **82,60 %**, líneas **83,42 %**. Fuente: `coverage/coverage-summary.json`. |
| `npm.cmd run lint` | Código de salida 0. |
| `npm.cmd run build` | Código de salida 0; Vite 8.3.4, 85 módulos. |
| Backend `.\mvnw.cmd -B verify`, Java 21 | **32 pruebas**, 0 fallos, 0 errores, 0 omitidas; JAR generado. 15 casos Mockito de VentaService y 17 casos reportados entre contexto/registro/permisos/CRUD con H2. |
| React + Spring Boot + PostgreSQL | **1/1 prueba integrada aprobada**, con registro, login, restauración de perfil al remontar React, carrito, checkout, confirmación e historial. No se sustituyó `fetch` por mocks. |
| Persistencia PostgreSQL | Tras la primera compra: una venta por $12.000, un detalle y stock 4 frente a 5 inicial. Una segunda ejecución aprobada volvió a consumir una unidad. Los totales de fixtures dependen de las repeticiones. |
| HTTP real | Tres roles, duplicados de RUN/correo, CRUD de producto y cambio de imágenes, venta de otro usuario rechazada, stock insuficiente sin nueva venta ni descuento, JWT inválido 401, CORS localhost:5173. |
| Swagger e imágenes | OpenAPI HTTP 200, **18 rutas / 22 operaciones**. **10/10 archivos de imágenes** del backend responden 200 con contenido. |
| SQL `registro_run.sql` | Ensayado en PostgreSQL local separado con tabla mínima de usuario: migración aplicada y cuenta anterior conservada con RUN nulo. No es un ensayo sobre copia completa de Neon. |
| SQL `checkout_prueba.sql` | Ejecutado con éxito en PostgreSQL local para cliente ficticio con dirección y estado ya existentes; no se duplicaron por esa ejecución. La rama de creación para una cuenta sin dirección no quedó cubierta por este ensayo. |
| Neon | **Solo lectura**, sesión configurada read-only y `BEGIN READ ONLY`. Ninguna migración, alta, venta ni cambio de datos. |

Incidencias de ejecución resueltas: sandbox impidió iniciar Edge; se ejecutó con permiso fuera del sandbox. La prueba integrada necesitó corregir basePath, texto del botón y proxy `/img/`. Windows bloqueó el reempaquetado del JAR en uso; se detuvo únicamente la instancia local creada en la auditoría y se repitió `verify` con éxito. No se presentan esos intentos fallidos como pruebas aprobadas. Persisten advertencias de Karma `util._extend`, autoagente Mockito y `@Valid` sobre colección; no causaron fallos ni motivaron actualizar dependencias.

Evidencia conservada sin credenciales: [frontend](evidencias/eft-2026-12-11/frontend-resultados.txt), [backend](evidencias/eft-2026-12-11/backend-resultados.txt), [integración](evidencias/eft-2026-12-11/integracion-resultados.txt) y [OpenAPI obtenido del servidor local](evidencias/eft-2026-12-11/openapi-local.json). El script de arranque también se ejecutó satisfactoriamente reutilizando el contenedor y validando el esquema.

## 5. Migraciones de Neon fuera del destino de demostración

Lectura actual: **10 productos, 5 categorías, 10 imágenes, 2 métodos de pago, 2 de envío, roles CLIENTE/ADMIN/VENDEDOR, 0 columnas `usuario.run`, 0 estados PENDIENTE y 1 cliente sin dirección**. Estos conteos no prueban escritura ni checkout sobre Neon. La respuesta de imágenes se verificó desde el backend local, no desde un despliegue remoto.

### Bloqueo P0: `scripts/registro_run.sql` del backend

Agrega `public.usuario.run varchar(9)` nullable, restricción única `uk_usuario_run` y check de formato. Conserva cuentas previas con RUN nulo. El módulo 11 lo aplica Java; el check SQL de formato no calcula ese algoritmo. Es de una sola ejecución: repetirlo falla porque la columna existe. Requiere privilegio ALTER y bloqueo de tabla, con `lock_timeout` de 5 s. El backend final usa `ddl-auto: validate`, por lo que debe aplicarse **antes** del arranque definitivo. Pendiente de autorización y ejecución en Neon.

### Bloqueo de checkout: `scripts/checkout_prueba.sql` del backend

Comprueba ID/correo/rol CLIENTE y comuna; crea PENDIENTE si falta y una dirección **ficticia** solo si esa cuenta no tiene direcciones. Requiere tablas/campos existentes, claves de comuna/usuario y unicidad de `estado.nombre` para `ON CONFLICT`. No ejecutarlo con identificadores adivinados ni asignar una dirección ficticia a una persona real sin autorización. Puede usarse para una cuenta de demostración autorizada. Un cliente nuevo registrado con dirección no necesita esa inserción, pero sí el estado PENDIENTE.

Comandos de aplicación **solo tras autorización**, desde backend y con `psql` instalado y conexión PostgreSQL privada ya configurada mediante variables `PG*`:

```powershell
psql -X -v ON_ERROR_STOP=1 -f scripts/registro_run.sql
psql -X -v ON_ERROR_STOP=1 -v "id_cliente=$idClienteVerificado" -v "correo_cliente=$correoClienteVerificado" -v "id_comuna=$idComunaVerificada" -f scripts/checkout_prueba.sql
```

No tengo información segura sobre los identificadores/correo que el usuario autoriza para preparar esa cuenta en Neon; por eso no se incluyen valores supuestos. Los scripts no sustituyen un esquema inicial completo ni un respaldo. El catálogo local sí se reconstruye desde `scripts/eft/catalogo-original.json`, cargado de forma idempotente. El esquema inicial local se genera desde las entidades JPA; no se entrega un dump privado de Neon.

## 6. Pendientes que impiden declarar cumplimiento total

- Neon queda fuera de la entrega local. Sus migraciones solo serían necesarias para un futuro despliegue allí, previa autorización. En PostgreSQL local ya están disponibles RUN, PENDIENTE y direcciones de las cuentas de prueba.
- Renovación JWT y revocación server-side no implementadas. El cierre elimina el token del navegador, pero un token copiado conserva vigencia hasta expirar.
- El backend no aplica todas las restricciones académicas de nombre/apellidos/dominio/longitud de clave; frontend de registro sí. Login API conserva validación básica por compatibilidad con cuentas previas. No se probó carrera simultánea de duplicados ni ventas concurrentes en PostgreSQL; hay restricción única de RUN y bloqueo transaccional, pero esa inspección no sustituye un ensayo de concurrencia.
- La API no tiene CRUD de usuarios, atributos de producto como descripción/stock crítico, carga de imágenes, endpoint de contacto, renovación, ni pago bancario. No se inventaron para cerrar el informe. Ausencia de video embebido y otras vistas sugeridas del anexo debe transparentarse en ERS.
- Falta revisión visual manual responsive actual y capturas de los flujos definitivos para el manual. El conector de navegador no estaba disponible; las pruebas de componentes en navegador no acreditan layout visual.
- Publicación GitHub, grabación del tutorial y defensa individual pendientes. Las copias académicas y ZIP se preparan en `Entrega_EFT_ChileGol`; su inventario y commits están en el manifiesto de esa carpeta.

## 7. Entregables de esta auditoría

- [Matriz de los 16 indicadores EFT](MATRIZ_EFT.md).
- [Tutorial de instalación, configuración, ejecución, Swagger y roles](TUTORIAL_EFT.md).
- [Documentos académicos que requieren actualización](DOCUMENTOS_EFT.md).
- Scripts reproducibles `scripts/eft/` y prueba backend `CierreIntegrationTests.java`.
- Resumen actual en `ESTADO_EV3.md`, `Cobertura_Testing.md` y `CONTRATO_BACKEND_EV3.md`; se conserva su historia.

Las pruebas respaldan estabilidad local. **No equivalen a una entrega desplegada en Neon ni a 100 % de la rúbrica.**

Para la grabación se mantienen Vite en 5173, Spring en 8081 y PostgreSQL en 55439. No detenerlos al preparar la entrega. El arranque también se ensayó con una base local vacía separada, en 55440/8082, sin reemplazar la demostración.

## 8. Cierre del catálogo e instalación reproducible

Se incorporaron ocho camisetas y dos shorts originales, sus imágenes, categorías y equipos mediante una carga transaccional idempotente. La API devuelve 11 productos porque se conserva el fixture ya referenciado por compras. La carga repetida insertó cero filas y mantuvo cuentas, ventas y stock. No se modificó CSS ni el diseño original. Inicio, Productos y Categorías aprobaron 6/6 pruebas de navegador a 1440 y 390 px; no equivalen a una revisión visual manual de todas las pantallas.

En un contenedor local vacío separado se ejecutó el arranque versionado: esquema JPA, datos mínimos, catálogo completo y tres cuentas con contraseñas aleatorias. Se verificó login ADMIN/VENDEDOR/CLIENTE y repetición sin duplicados. Los temporales son salidas generadas, no requisitos de instalación. Fuente: `evidencias/eft-2026-12-11/reproducibilidad-resultados.txt`.
