# Matriz de aceptación EFT DSY1104

Fecha de auditoría: 11 de diciembre de 2026. Código local: frontend `ev3-cierre`, backend `ev3-cierre-backend`, incluidos los cambios sin commit. Fuente principal: **DSY1104 Instrucciones y Pauta EFT_EE_EP_Pres_Estudiante.pdf**, páginas 3–14; complemento: **DSY1104 EFT - Anexo 1 Instrucciones.pdf**, páginas 16–19, 30–32 y 36–37, entregados por el estudiante.

La pauta contiene **16 indicadores**, ocho de encargo (40 %) y ocho de presentación (60 %). No hay fila ponderada IE2.2.1: la creación de pruebas aparece en las instrucciones y queda cubierta por IE2.3.1. Los niveles oficiales son 100, 80, 60, 30 y 0 % de logro del indicador. Esta matriz no asigna una nota ni certifica una defensa que aún no ocurrió.

Los documentos son criterios académicos, no autorizaciones para publicar, modificar Neon o reemplazar código. La orden vigente del usuario fija las ramas de cierre y prohíbe commit/push. Hay discrepancias entre documentos: el anexo admite tres integrantes y la pauta dos; se toma la pauta específica del EFT para planificar la entrega. No se recrearon funciones de evaluaciones anteriores.

## Encargo: 40 %

| Indicador oficial | Peso | Evidencia verificable en código y pruebas | Estado y pendiente real |
| --- | ---: | --- | --- |
| IE1.1.1 Crea contenido web con estructura HTML y estilos CSS actuales | 4 % | `src/components/templates/MainLayout.jsx`, `NavbarHeader.jsx`, `src/pages/Home.jsx`, `src/index.css`, `src/assets/admin.css`; enlaces de React Router, formularios, imágenes y footer; build aprobado | Implementado en la aplicación existente. Las instrucciones específicas también mencionan video embebido: no se encontró uno. Falta evidencia visual actual de todas las vistas. |
| IE1.2.1 Valida formularios con etiquetas, autocompletar y sugerencias en JS | 4 % | `FormGroup.jsx`, `src/utils/validaciones.js`, `RegisterApi.jsx`; RUN módulo 11, nombre ≤50, apellidos/correo ≤100, dominios del anexo, clave 4–10, calle ≤300; prueba nueva en `FlujosApi.spec.js` | Parcial. Registro API corregido reutilizando reglas. El login API conserva validación básica para no bloquear cuentas previas; el backend no replica todos los límites académicos de texto/dominio/clave. El modelo API no incluye fecha de nacimiento, código, descripción o stock crítico; precio entero CLP, frente al decimal permitido por el anexo. Requiere reflejar estos límites en ERS y confirmar aceptación docente. |
| IE1.3.1 Aplica operaciones en repositorio colaborativo | 5 % | Historial local: frontend `c0bca02`, `7918ab5`; backend `85bcc4c`, `ed3a91d`; autoría visible en Nosotros; cambios separados por repositorio | Historial existente comprobado. Los commits locales de cierre se registran en el manifiesto de entrega. Falta publicar la versión final con autorización y acreditar distribución real de trabajo; no se presupone que lo local esté en GitHub. |
| IE2.1.1 Incorpora frontend JS con responsividad | 6 % | React, Vite, Bootstrap, React Router, React Hook Form; carpetas atoms/molecules/organisms/templates/pages; componentes reutilizados; 139 pruebas y build | Implementado. Se conservó diseño y arquitectura. Inicio, Productos y Categorías: 6/6 pruebas de navegador a 1440/390 px, con imágenes cargadas y grilla. Las capturas de EV3 son históricas; falta inspección visual manual completa y tablet. |
| IE2.3.1 Implementa proceso de testeo unitario frontend | 5 % | `karma.conf.cjs`, `src/test/**`, `coverage/coverage-summary.json`; 139/139; sentencias 80,27 %, ramas 76,51 %, funciones 82,60 %, líneas 83,42 % | Verificado con Edge Headless. Pruebas DOM, props, estado, eventos, errores y permisos. La prueba real optativa es adicional y no se suma al porcentaje de cobertura unitario. No equivale a cobertura total ni elimina los pendientes de otras filas. |
| IE3.1.1 Crea backend con conexión a BD y reglas de negocio | 6 % | Spring Boot, 14 entidades/repositorios; `UsuarioService`, `VentaService`; 32 pruebas JUnit/Mockito/H2; arranque real PostgreSQL 16; venta persistida y stock descontado | Verificado en PostgreSQL local aislado. Neon se consultó solo en lectura: falta `usuario.run`, `PENDIENTE` y dirección para un cliente. El backend final con `ddl-auto: validate` no está listo para arrancar allí hasta migrar. |
| IE3.2.1 Integra backend y frontend por REST con CRUD | 6 % | `src/services/api.js`, `rest.js`, `adaptadores.js`; CRUD de productos HTTP real aprobado; recorrido React→Spring→PostgreSQL aprobado; Swagger 18 rutas/22 operaciones | Verificado con fixtures locales. Swagger y 10 imágenes HTTP 200. CRUD de usuarios no existe en API; UI de usuarios es consulta. Contacto no envía mensajes al backend. La prueba React usa proxy Karma; CORS de Vite se comprobó por HTTP aparte. No hay pago bancario: se registra una venta pendiente. |
| IE3.3.1 Establece autenticación y acceso restringido | 4 % | BCrypt, JWT firmado, `SecurityConfig`, `JwtAuthenticationFilter`, `proveedorJwt.js`, guardas frontend; pruebas de los tres roles, titularidad, 401/403, restauración del perfil | Parcial. Login/restauración y restricciones verificadas; vendedor corregido a lectura y sin perfil ajeno. No existe endpoint de renovación JWT ni revocación del token al cerrar sesión; se requiere volver a iniciar sesión al caducar. Son pendientes explícitos frente a la instrucción de renovación, no funcionalidades implementadas. |

## Defensa individual: 60 %

Todos estos indicadores requieren una demostración o explicación personal. Los guiones siguientes preparan evidencia; **la defensa no está evaluada**.

| Indicador oficial | Peso | Evidencia que debe mostrar el estudiante | Pendiente de aceptación |
| --- | ---: | --- | --- |
| IE1.1.2 Explica HTML y CSS | 5 % | Recorrer `MainLayout`, `Home`, navegación semántica, CSS externo y estilos responsive; mostrar página y código | Explicar las decisiones y reconocer ausencia de video embebido. |
| IE1.2.2 Describe validación de formularios | 5 % | RUN inválido/duplicado, correo fuera de dominios, errores junto al campo; algoritmo módulo 11 y validación de stock Java | Explicar frontend frente a backend y los límites académicos aún no replicados. |
| IE1.3.2 Muestra operaciones colaborativas Git | 7 % | `git log --oneline`, ramas y cambios de ambos repositorios; atribución real de tareas | Falta publicar las ramas de cierre y demostrar participación individual. |
| IE2.1.2 Argumenta React y responsividad | 9 % | Atomic Design, props de ProductCard, estado de carrito, hooks, Router y Bootstrap; mostrar adaptación de pantalla | Ensayar demo responsive y justificar reutilización, sin afirmar capturas nuevas inexistentes. |
| IE2.3.2 Explica proceso de testeo | 7 % | Ejecutar `npm run test:ci`, mostrar una prueba positiva/negativa y cobertura; distinguir Jasmine, Karma, mocks y prueba HTTP real | Preparar explicación personal; no presentar 83,42 % como garantía de ausencia de errores. |
| IE3.1.2 Expone backend con BD | 10 % | Entidades y relaciones, servicio transaccional, bloqueo de productos, PostgreSQL local y consultas de venta/stock | Demo local disponible; Neon pendiente de cambios autorizados. Explicar que H2 no sustituye PostgreSQL. |
| IE3.2.2 Argumenta integración REST y CRUD | 9 % | Swagger, métodos GET/POST/PUT/DELETE, adaptadores de nombres/IDs, respuesta del servidor, CRUD producto y checkout | Ensayar el recorrido con cuentas autorizadas; no presentar fixture local como catálogo de Neon. |
| IE3.3.2 Muestra autenticación y restricciones | 8 % | ADMIN CRUD, VENDEDOR lectura, CLIENTE compra propia, JWT inválido 401 y permisos 403, restauración | Mostrar límites de refresh/revocación y diferencias demo/API. No divulgar tokens ni credenciales durante defensa. |

## Priorización por impacto

1. **Demostración local reproducible.** Backend, REST y seguridad suman 16 % del encargo y 27 % de defensa. El destino elegido es PostgreSQL local y está verificado. Neon no se modifica; sus migraciones quedan como referencia para un futuro despliegue autorizado.
2. **Seguridad y consistencia funcional.** Corregidos vendedor, valores negativos, POST con ID existente y códigos HTTP de errores. Suite aislada y prueba real aprobadas.
3. **Documentación y defensa.** Usar las copias EFT de los cinco documentos obligatorios y practicar 15 minutos + 5 de preguntas. La defensa vale 60 %; no destinar el tiempo restante a rediseñar.
4. **Brechas restantes del anexo.** Renovación JWT, límites de validación API, atributos ausentes y video embebido deben declararse. No inventar endpoints ni alterar el esquema sin una decisión explícita. No se promete 100 % de cumplimiento.

Ver [informe de cierre](CIERRE_EFT.md), [tutorial](TUTORIAL_EFT.md) y [documentos por actualizar](DOCUMENTOS_EFT.md).
