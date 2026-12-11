# Tutorial de instalación, configuración y uso

ChileGol Store, cierre EFT del 11/12/2026. Frontend `ev3-cierre`; backend `ev3-cierre-backend`. Se continúa el código existente. No ejecutar reset, cambiar de rama con cambios pendientes, ni volver a clonar encima de estas carpetas.

## 1. Requisitos

- Node.js: verificado con 24.22.0; npm y las versiones de `package-lock.json`.
- Java 21: en esta máquina `C:\Users\vicen\.jdks\temurin-21.0.12`. El Java predeterminado de Windows es 8 y no sirve para compilar este proyecto.
- Maven Wrapper incluido en backend (`mvnw.cmd`); no se necesita instalar Maven global.
- Edge o Chrome para Jasmine/Karma; la configuración detecta Edge en Windows.
- Docker Desktop con contenedores Linux para la demostración PostgreSQL local. El cliente de esta máquina está en `C:\Users\vicen\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe`.
- Puertos libres: 5173 frontend, 8081 backend, 55439 PostgreSQL de auditoría, 9876 pruebas normales, 9877 prueba integrada.

## 2. Instalar y verificar sin Neon

Descomprimir ambos ZIP en la misma carpeta conservando los nombres `chilegol-store-frontend` y `chilegol-backend`. Sustituir `C:\Users\vicen` y la ruta del JDK por las de su equipo. No copiar `tmp`, `.env` ni bases antiguas. `npm ci` y Maven descargan dependencias; Docker descarga `postgres:16-alpine` si falta. Se requiere conexión para esa primera preparación. En PowerShell, si la política bloquea el script, usar `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\eft\iniciar-local.ps1 -DockerExe $docker -BackendDir ..\chilegol-backend`. Esta opción afecta solo ese proceso.

En PowerShell, backend:

```powershell
Set-Location C:\Users\vicen\chilegol-backend
git branch --show-current
git status --short
$env:JAVA_HOME='C:\Users\vicen\.jdks\temurin-21.0.12'
.\mvnw.cmd -B verify
```

Debe mostrar `ev3-cierre-backend`, 32 pruebas sin fallos y `BUILD SUCCESS`. Las dos clases de integración fuerzan H2 en memoria, sus credenciales de prueba, creación/borrado del esquema H2 y clave JWT aleatoria. Mockito usa repositorios simulados. No cargan `.env` ni necesitan Neon. El JAR queda en `target\chilegol-0.0.1-SNAPSHOT.jar`. Detener la instancia que use ese mismo JAR antes de recompilar en Windows; el script local de abajo ejecuta una copia para evitar bloquear el archivo.

En otra terminal, frontend:

```powershell
Set-Location C:\Users\vicen\chilegol-store-frontend
git branch --show-current
git status --short
# Solo si faltan dependencias o en una copia nueva:
npm.cmd ci
npm.cmd run test:ci
npm.cmd run lint
npm.cmd run build
```

La rama debe ser `ev3-cierre`. La suite ordinaria tiene 139 casos; `coverage\index.html` permite revisar cobertura por archivo. `dist\` contiene el build. No usar `npm update` para preparar el examen.

## 3. Demostración completa con PostgreSQL local

Este entorno usa exclusivamente datos ficticios y no lee el `.env` de backend. Primero iniciar Docker Desktop. Luego, desde frontend:

```powershell
$docker='C:\Users\vicen\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe'
$env:JAVA_HOME='C:\Users\vicen\.jdks\temurin-21.0.12'
.\scripts\eft\iniciar-local.ps1 -DockerExe $docker -BackendDir ..\chilegol-backend
$env:DOCKER_EXE=$docker
node scripts/eft/preparar-cuentas-local.mjs
```

El script crea el contenedor `chilegol-eft-audit-20261211` si no existe, publica PostgreSQL solamente en `127.0.0.1:55439`, genera contraseña y clave JWT temporales, ejecuta una copia del JAR y carga `scripts/eft/catalogo-local.sql` solo al crear la base. En una base nueva usa `ddl-auto=create`; al reutilizarla usa `validate`. No aplicar esa configuración de creación a Neon. Si el puerto 8081 está ocupado, el script se detiene sin reemplazar servicios. Anotar el PID que devuelve para detener después únicamente ese backend.

El fixture inicial conserva el producto de auditoría de $12.000 y sus opciones de pago/envío. El arranque también ejecuta `cargar-catalogo-local.mjs`, que incorpora ocho camisetas y dos shorts originales con sus imágenes, categorías y equipos desde `catalogo-original.json`, sin consultar Neon. La API devuelve 11 productos contando el fixture conservado por sus compras. Repetir la carga no duplica registros ni reinicia stock de productos existentes. El contenedor conserva los datos hasta que el usuario decida administrarlo; no se elimina automáticamente.

Levantar React en otra terminal:

```powershell
Set-Location C:\Users\vicen\chilegol-store-frontend
$env:VITE_MODO='api'
$env:VITE_API_URL='http://localhost:8081/api/v1'
npm.cmd run dev -- --port 5173 --strictPort
```

Abrir **http://localhost:5173/chilegol-store-frontend/**. El subdirectorio viene de `vite.config.js`; las rutas usan `#` (HashRouter). Usar `localhost`, porque el CORS actual permite `http://localhost:5173` y `http://localhost:3000`, no cualquier host o puerto.

Ejecutar las verificaciones reales opcionales desde una tercera terminal:

```powershell
Set-Location C:\Users\vicen\chilegol-store-frontend
$env:EFT_PRUEBA_LOCAL='SI'
$env:DOCKER_EXE='C:\Users\vicen\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe'
node scripts/eft/verificar-api.mjs
.\node_modules\.bin\karma.cmd start scripts/eft/karma.real.cjs
```

La primera crea cuentas ficticias de los tres roles en el contenedor local, prueba duplicados, CRUD, permisos, stock, Swagger, imágenes y CORS. La segunda dibuja la aplicación React real en Edge, registra una cuenta, inicia sesión, remonta React para restaurar el perfil, compra y verifica historial y stock contra Spring/PostgreSQL. El transporte no está simulado: usa el proxy de Karma. Es una prueba integrada de componentes, no una grabación manual del sitio ni un ensayo de diseño responsive. Cada ejecución consume una unidad del producto ficticio. No repetirla cuando no quede stock; no apuntar ninguna de estas pruebas a Neon.

Para inspeccionar persistencia local:

```powershell
& $env:DOCKER_EXE exec chilegol-eft-audit-20261211 psql -U postgres -d chilegol_eft -c 'SELECT id_venta,total FROM venta; SELECT id_producto,stock FROM producto;'
```

El preparador crea las cuentas admin.eft.local@gmail.com, vendedor.eft.local@gmail.com y cliente.eft.local@gmail.com. Genera claves aleatorias y las guarda exclusivamente en `tmp/cuentas-chilegol-eft-audit-20261211.json`, fuera de Git y del ZIP. Repetirlo conserva las cuentas y claves existentes; no reinicia stock ni crea ventas. Si una cuenta ya existía y su clave no está en ese archivo, usar la clave original: no se restablece. En esta máquina las credenciales anteriores están en `tmp/CUENTAS_DEMO_LOCAL.md`. No mostrarlas al grabar. El registro público siempre crea CLIENTE; solo este preparador local asigna roles de demostración mediante SQL.

## 4. Configuración y alcance de la base local

**El destino definitivo de la demostración EFT es PostgreSQL local.** El esquema se crea desde las entidades JPA en una base nueva y luego se valida en reinicios. El catálogo y los datos mínimos se distribuyen en `scripts/eft/`. No se necesitan archivos privados ni temporales previos. Las migraciones de Neon quedan fuera de este arranque y no se ejecutaron. La clave JWT cambia al reiniciar el script local: volver a iniciar sesión.

Variables privadas del backend:

| Variable | Uso |
| --- | --- |
| `DB_URL` | JDBC local: `jdbc:postgresql://127.0.0.1:55439/chilegol_eft` |
| `DB_USER`, `DB_PASSWORD` | Usuario y contraseña autorizados para esa base |
| `JWT_SECRET` | Secreto privado de al menos 32 bytes para HMAC; estable entre reinicios del entorno definitivo |
| `JWT_EXPIRATION` | Milisegundos de vigencia; valor predeterminado del código: 86400000 |

Para despliegues externos, Compose requiere un `.env` privado. **No usar Compose para esta demostración**: el procedimiento verificado es el script local del apartado 3. No copiarlo al frontend, informes, capturas o ZIP. Maven/Java no cargan ese `.env` automáticamente: para ejecución directa exportar esas variables en la sesión de PowerShell. Solo como referencia para un futuro despliegue externo autorizado, desde backend:

```powershell
Set-Location C:\Users\vicen\chilegol-backend
$docker='C:\Users\vicen\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe'
& $docker compose up --build backend
```

Alternativa con variables privadas ya exportadas:

```powershell
$env:JAVA_HOME='C:\Users\vicen\.jdks\temurin-21.0.12'
.\mvnw.cmd spring-boot:run
```

Frontend admite `.env.local` privado a Git con solo `VITE_MODO=api` y `VITE_API_URL=http://localhost:8081/api/v1`. `.env.example` conserva `demo` por compatibilidad; **copiarlo sin cambiar el modo no activa integración**. Reiniciar Vite después de cambiar variables. Ningún secreto debe llevar prefijo `VITE_` porque se incluye en el navegador.

## 5. Uso por rol

### Visitante y cliente

1. Abrir Productos o Categorías. Los productos del modo API provienen del backend; entrar al detalle y usar **Agregar al carrito**.
2. Entrar a Inicio de sesión → Registrarme. Completar RUN sin puntos/guion (7–9 caracteres, módulo 11), nombre, apellidos, correo académico permitido, clave 4–10 caracteres y dirección. Elegir región y luego comuna. El cambio de región reinicia comuna.
3. Un RUN o correo duplicado se indica junto al campo; la contraseña se limpia y se conservan otros datos para corregir.
4. Iniciar sesión y continuar a la tienda. En una recarga el JWT de `sessionStorage` se verifica consultando el perfil del backend. Una sesión caducada requiere iniciar sesión de nuevo.
5. Abrir Carrito, revisar cantidades, stock y total. El checkout exige dirección propia, estado PENDIENTE y métodos disponibles. Elegir dirección, envío y pago, y pulsar **Registrar venta** una sola vez.
6. La confirmación muestra el ID y total del servidor. **Mis compras** muestra el historial propio y detalle. La aplicación no cobra una tarjeta ni acredita transferencias: registra una venta pendiente.
7. Si se pierde conexión al confirmar, revisar historial antes de reintentar. No existe clave de idempotencia; la interfaz conserva el carrito cuando no puede confirmar el resultado.

### Administrador

Ingresar con una cuenta ADMIN existente y autorizada. Panel → Productos permite listar, crear, editar y eliminar. Usar categorías/equipos reales del catálogo; imágenes por URL o `/img/archivo.webp`. No se suben archivos desde el formulario. Precio y stock son enteros no negativos. El panel permite consultar usuarios y órdenes; edición/eliminación de usuarios existe únicamente en modo demo, no en la API.

No intentar eliminar un producto con ventas para preparar la defensa: puede existir una restricción referencial. Para mostrar CRUD usar un producto de prueba no comprado.

### Vendedor

Ingresar con una cuenta VENDEDOR autorizada. Accede a listados y detalles de productos y órdenes. No tiene botones de crear/editar/eliminar, gestión de usuarios ni checkout. El servidor también deniega POST de ventas y consulta de perfiles ajenos; puede consultar su perfil para restaurar sesión.

## 6. Swagger

- UI: **http://localhost:8081/swagger-ui/index.html**.
- OpenAPI JSON: **http://localhost:8081/v3/api-docs**.
- Hay 18 rutas y 22 operaciones REST del negocio.

Para una operación protegida, hacer login mediante `POST /api/v1/usuarios/login` con `correo` y `password`, copiar el token de esa respuesta y usar **Authorize** → `bearerAuth`. No poner la contraseña en Authorize ni incluir tokens en capturas. El catálogo GET es público; las operaciones privadas exigen el rol correcto. Probar escrituras únicamente en la base local o con autorización expresa para el destino.

## 7. Diagnóstico rápido

| Síntoma | Comprobación |
| --- | --- |
| Aparece el catálogo demo | Revisar `VITE_MODO=api`, reiniciar Vite y comprobar la URL del backend |
| Backend no inicia por columna run | Migración `scripts/registro_run.sql` pendiente; no cambiar `validate` por `update` para ocultarlo |
| Checkout bloqueado | Revisar dirección propia, PENDIENTE, métodos y stock; el mensaje indica qué falta |
| 401 | Token ausente/inválido/caducado: volver a iniciar sesión |
| 403 | Rol o titularidad no autorizados; no cambiar roles en producción para evadirlo |
| Imágenes ausentes en despliegue | El origen de la API debe servir también `/img/`; ajustar proxy para ambas rutas |
| Java 8 o error de release 21 | Definir `JAVA_HOME` como arriba |
| Maven no puede renombrar JAR | Detener solo la instancia que ejecuta ese JAR o usar la copia del script local |
| Karma no inicia navegador en sandbox | Necesita permiso para ejecutar Edge/Chrome; en terminal normal usar `npm.cmd run test:ci` |

## 8. Cierre y entrega

Detener Vite con Ctrl+C. Para detener el backend local, identificar el PID devuelto por `iniciar-local.ps1` y confirmar que corresponde a esa instancia Java antes de detenerlo. `docker stop chilegol-eft-audit-20261211` detiene únicamente la base de auditoría y conserva sus datos. No ejecutar comandos de borrado ni limpieza global de Docker.

Preparar ERS, manual con capturas, testing, APIs y APIs/Integración conforme a [DOCUMENTOS_EFT.md](DOCUMENTOS_EFT.md). Los ZIP finales deben excluir `.env*` privados, credenciales, tokens, `.git`, `node_modules`, `target`, `tmp`, `dist` y logs; incluir `.env.example`, fuentes, pruebas, lockfile y Maven Wrapper. Los commits locales se preparan para esta entrega. El push queda pendiente y debe dirigirse exclusivamente a las ramas de cierre.
