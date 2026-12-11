# ChileGol Store · Frontend EV3

## Cierre EFT vigente — 11/12/2026

Ramas actuales: `ev3-cierre` y `ev3-cierre-backend`. Ver [informe](docs/CIERRE_EFT.md), [matriz oficial](docs/MATRIZ_EFT.md), [tutorial](docs/TUTORIAL_EFT.md) y [documentos pendientes](docs/DOCUMENTOS_EFT.md).

Resultado: 139 pruebas frontend, 32 backend aisladas y una prueba React/Spring/PostgreSQL real aprobadas; ESLint y build aprobados. Neon sigue pendiente de migración RUN y preparación del checkout autorizadas. En modo API están conectados registro, JWT, catálogo, compra e historial, verificados localmente. Sin commits ni push. El resto del README conserva la guía histórica de EV3; sus referencias a pendientes y a `ev3-frontend` no sustituyen este cierre.

Tienda de camisetas del fútbol chileno desarrollada con React, Vite, Atomic Design y React Hook Form. EV3 continúa el frontend de EP2. El modo demostración usa datos locales. El modo API consulta el catálogo y las ubicaciones mediante REST.

Proyecto de la asignatura Desarrollo Fullstack II, Duoc UC.

## Autoría académica

1. Vicente Saez
2. Benjamín Pizarro

## Cómo ejecutarlo

Entorno comprobado con Node.js 24.22.0. Las pruebas necesitan Chrome o, en Windows, Microsoft Edge. Para instalar las versiones de `package-lock.json` en una copia nueva del repositorio, ejecuta lo siguiente en la rama `ev3-frontend`.

```bash
npm ci
npm run dev
```

Abre la dirección que imprime Vite. La aplicación se sirve bajo `/chilegol-store-frontend/` y usa `HashRouter`. El catálogo se abre en `/chilegol-store-frontend/#/productos`.

| Comando | Qué hace |
| --- | --- |
| `npm run build` | Genera la versión final en `dist/` |
| `npm run preview` | Sirve localmente la última compilación de `dist/` |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Abre el navegador de pruebas y vuelve a ejecutar Jasmine al cambiar un archivo |
| `npm run test:ci` | Ejecuta las pruebas una vez, sin ventana, y deja la cobertura en `coverage/index.html` |

## Cuentas de demostración local

| Correo | Contraseña | Rol | Puede |
| --- | --- | --- | --- |
| admin@duoc.cl | 1234 | Administrador | Resumen, gestión de productos y usuarios, listado y detalle de órdenes y acceso a la tienda |
| vendedor@duoc.cl | 1234 | Vendedor | Consulta de listados y detalles de productos y órdenes |
| cliente@gmail.com | 1234 | Cliente | Tienda, compra simulada e historial propio |

El inicio de sesión demo dirige al administrador al resumen, al vendedor al listado de productos y al cliente a la tienda o a la compra que motivó el acceso. **Cerrar sesión** está disponible en la navegación de la tienda y en el panel.

## Rutas

| Ruta | Página |
| --- | --- |
| `/` | Inicio |
| `/productos`, `/products/:id` | Catálogo y detalle |
| `/categorias` | Productos por categoría |
| `/carrito`, `/checkout`, `/pago-exitoso` | Carrito, revisión y confirmación de compra. La confirmación de venta está disponible en demostración. |
| `/mis-compras/:id?` | Historial y detalle propios en demostración |
| `/nosotros`, `/contacto` | Información y formulario de contacto |
| `/login`, `/registro` | Cuenta de usuario |
| `/admin` | Resumen y stock crítico para el administrador en demostración |
| `/admin/productos`, `/admin/productos/:id` | Listado y detalle para administrador y vendedor en demostración. El formulario `?nuevo` o `?editar=ID` requiere rol administrador. |
| `/admin/usuarios` | Gestión de usuarios para el administrador en demostración |
| `/admin/ordenes/:id?` | Listado y detalle de órdenes para administrador y vendedor en demostración |

## Estructura

```
src/
├── assets/            Logo y estilos del panel (admin.css). Los estilos generales están en index.css
├── components/
│   ├── atoms/         Button, Input, Text, Image
│   ├── molecules/     ProductCard, FormGroup (etiqueta + campo + ayuda + error)
│   ├── organisms/     NavbarHeader, AdminSidebar, ProductForm, UserForm
│   └── templates/     MainLayout (tienda) y AdminLayout (panel protegido por rol)
├── data/              Catálogos, usuarios, regiones y persistencia local del carrito
├── pages/             Una página por ruta
├── services/          api.js contiene el cliente HTTP compartido
├── test/              Configuración, datos de prueba y casos de componentes, páginas y servicios
└── utils/             validaciones.js (reglas de la v1 para react-hook-form) y formato.js
```

## Datos y persistencia

Los productos y usuarios parten de `src/data/products.js` y `src/data/users.js`. La tienda utiliza `cgs_productos`, `cgs_usuarios`, `cgs_sesion` y `cgs_carrito` en `localStorage`. Las imágenes guardadas con rutas de EP2 se resuelven al mostrarlas. El carrito recupera las líneas válidas y, cuando el almacenamiento está bloqueado, permite seguir agregando artículos durante la sesión.

## Conexión con el backend

`src/services/api.js` exporta `solicitarApi`, `crearClienteApi` y `ErrorHttp`. Las ocho pruebas HTTP interceptan `fetch` y se pueden ejecutar sin servidor.

La tienda inicia en modo demostración y conserva las ocho camisetas originales, las cuentas de prueba y la administración local. El checkout de demostración registra una orden simulada que aparece en **Mis compras** mientras la aplicación permanece abierta. Para el registro local usa datos ficticios. La aplicación asigna la clave pública de demostración.

Para consultar una instancia de prueba autorizada, copia `.env.example` a `.env.local`, fija `VITE_MODO=api` y configura `VITE_API_URL` con la base REST, incluido `/api/v1`. El ejemplo local usa `http://localhost:8081/api/v1`. Reinicia Vite o vuelve a compilar. Con `VITE_MODO=demo` la tienda funciona con datos locales. Las variables `VITE_` se incorporan al código público.

El modo API consulta destacados, catálogo, filtros, detalle de producto, precio y stock del carrito, regiones y comunas. Guarda los IDs y cantidades de su carrito en una clave separada. Si falla una consulta, verás el error y la opción de reintentar. La revisión local del backend no encontró JWT ni autorización por rol. La sesión, las escrituras, los datos privados, el registro API y la confirmación de ventas permanecen bloqueados en la aplicación conectada. Los contratos y las pruebas se detallan en [Contrato REST de EV3](docs/CONTRATO_BACKEND_EV3.md).

## Sesión y permisos

En API, `useSesionApi` mantiene la identidad comprobada en memoria. `AccesoApi` espera la verificación de sesión antes de montar una ruta privada y aplica el mapa de `src/data/permisos.js`. Las operaciones REST privadas pasan por un guard de identidad, rol y titularidad que se probó con dobles. La compilación de la tienda carece de un proveedor real de sesión. Una cuenta demo solo controla las vistas locales de demostración.

Al conectar el proveedor, la recarga deberá recuperar la identidad desde el servidor. El frontend distingue falta de sesión, expiración confirmada, acceso denegado y fallos de comunicación. Los requisitos que debe confirmar el backend y los puntos de conexión están en [Contrato REST de EV3](docs/CONTRATO_BACKEND_EV3.md).

## Validaciones de los formularios

Son las mismas de la versión 1 (`src/utils/validaciones.js`), aplicadas con react-hook-form:

- Correo: obligatorio, máximo 100 caracteres, solo `@duoc.cl`, `@profesor.duoc.cl` y `@gmail.com`.
- Contraseña: entre 4 y 10 caracteres.
- RUN: sin puntos ni guion, 7 a 9 caracteres, con dígito verificador (módulo 11).
- Nombre 50, apellidos 100, dirección 300 y mensaje de contacto 500 caracteres como máximo.
- Producto: código de 3 o más caracteres sin repetir, precio y stock mayores o iguales a 0, stock entero, categoría obligatoria.

## Documentos

- [Estado de EV3, verificaciones y tareas pendientes](docs/ESTADO_EV3.md)
- [Contrato REST, alcance de seguridad y verificación pendiente](docs/CONTRATO_BACKEND_EV3.md)
- [Informe histórico de las 10 pruebas de EP2](docs/Cobertura_Testing.md)
