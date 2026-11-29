import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../../App';

describe('Permisos del panel y la tienda', () => {
  let urlInicial;
  let estadoInicial;

  beforeEach(() => {
    urlInicial = window.location.href;
    estadoInicial = window.history.state;
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState(estadoInicial, '', urlInicial);
  });

  function abrir(ruta) {
    window.history.replaceState(null, '', `#${ruta}`);
    return render(<App />);
  }

  function sesion(rol) {
    localStorage.setItem('cgs_sesion', JSON.stringify({ id: 1, nombre: 'Cuenta de prueba', rol }));
  }

  function menu() {
    return within(screen.getByRole('navigation', { name: 'Módulos de administración' }));
  }

  function iniciarSesion(correo) {
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: correo } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  }

  it('permite al administrador navegar por resumen, productos, usuarios, órdenes y tienda', async () => {
    sesion({ nombre: 'ADMIN' });
    abrir('/admin');
    expect(screen.getByRole('heading', { name: 'Hola, Cuenta' })).toBeTruthy();
    expect(menu().getAllByRole('link').map((link) => link.textContent)).toEqual(['Resumen', 'Productos', 'Órdenes', 'Usuarios']);
    expect(screen.getByRole('link', { name: 'Ver la tienda' })).toBeTruthy();
    fireEvent.click(menu().getByRole('link', { name: 'Productos' }));
    expect(await screen.findByRole('button', { name: 'Nuevo producto' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Editar/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Eliminar/ }).length).toBeGreaterThan(0);
    fireEvent.click(menu().getByRole('link', { name: 'Usuarios' }));
    expect(await screen.findByRole('button', { name: 'Nuevo usuario' })).toBeTruthy();
    fireEvent.click(menu().getByRole('link', { name: 'Órdenes' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Ver orden #501' }));
    expect(await screen.findByRole('heading', { name: 'Orden #501' })).toBeTruthy();
  });

  it('lleva al vendedor desde el login al catálogo administrativo y cierra la sesión', async () => {
    abrir('/login');
    iniciarSesion('vendedor@duoc.cl');
    expect(await screen.findByRole('heading', { name: 'Productos' })).toBeTruthy();
    expect(window.location.hash).toBe('#/admin/productos');
    expect(menu().getAllByRole('link').map((link) => link.textContent)).toEqual(['Productos', 'Órdenes']);
    expect(screen.queryByText('Tu rol no tiene acceso a esa sección.')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Ver la tienda' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByRole('link', { name: 'Iniciar sesión' })).toBeTruthy();
    expect(localStorage.getItem('cgs_sesion')).toBeNull();
    expect(window.location.hash).toBe('#/');
  });

  for (const ruta of ['/admin', '/admin/usuarios?nuevo', '/carrito', '/products/1']) {
    it(`redirige VENDEDOR al intentar abrir ${ruta} directamente`, async () => {
      sesion('VENDEDOR');
      abrir(ruta);
      expect(await screen.findByText('Tu rol no tiene acceso a esa sección.')).toBeTruthy();
      expect(window.location.hash).toBe('#/admin/productos');
      expect(screen.queryByRole('heading', { name: 'Usuarios' })).toBeNull();
      expect(screen.queryByRole('region', { name: 'Resumen de la tienda' })).toBeNull();
      expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).toBeNull();
    });
  }

  it('ignora los parámetros de edición para vendedor y abre un detalle de producto sin compra', async () => {
    sesion('Vendedor');
    abrir('/admin/productos?nuevo&editar=1');
    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.queryByRole('button', { name: /Nuevo producto|Editar|Eliminar/ })).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Ver Camiseta Colo-Colo 2026' }));
    expect(await screen.findByRole('heading', { name: 'Camiseta Colo-Colo 2026' })).toBeTruthy();
    expect(window.location.hash).toBe('#/admin/productos/1');
    expect(screen.queryByRole('button', { name: /Agregar al carrito/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Carrito/i })).toBeNull();
  });

  it('muestra al vendedor las órdenes y conserva el detalle al volver a montar la aplicación', async () => {
    sesion('Vendedor');
    const inicial = abrir('/admin/ordenes');
    fireEvent.click(await screen.findByRole('link', { name: 'Ver orden #501' }));
    expect(await screen.findByRole('heading', { name: 'Orden #501' })).toBeTruthy();
    expect(screen.getByText('$44.990')).toBeTruthy();
    expect(screen.getByText('$89.980')).toBeTruthy();
    expect(screen.getByText('$92.970')).toBeTruthy();
    expect(screen.getByText(/Dirección ficticia/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Editar|Modificar|Eliminar/ })).toBeNull();
    inicial.unmount();

    abrir('/admin/ordenes/501');
    expect(await screen.findByRole('heading', { name: 'Orden #501' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Volver a órdenes' }));
    expect(await screen.findByRole('link', { name: 'Ver orden #502' })).toBeTruthy();
  });

  it('lleva al cliente a la tienda al iniciar sesión y conserva la navegación de compra', async () => {
    abrir('/login');
    iniciarSesion('cliente@gmail.com');
    expect(await screen.findByRole('button', { name: /Cerrar sesión/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Panel' })).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: /Carrito/ }));
    expect(await screen.findByRole('heading', { name: 'Tu carrito está vacío' })).toBeTruthy();
  });

  for (const [rol, ruta] of [
    ['CLIENTE', '/admin'], ['CLIENTE', '/admin/productos/1'], ['CLIENTE', '/admin/usuarios'],
    ['CLIENTE', '/admin/ordenes'], ['CLIENTE', '/admin/ordenes/501'], ['SUPERVISOR', '/admin/ordenes/501'],
  ]) {
    it(`mantiene a ${rol} fuera de ${ruta}`, async () => {
      sesion(rol);
      abrir(ruta);
      expect(await screen.findByRole('navigation', { name: 'Navegación principal' })).toBeTruthy();
      expect(window.location.hash).toBe('#/');
      expect(screen.queryByRole('link', { name: 'Panel' })).toBeNull();
      expect(screen.queryByRole('navigation', { name: 'Módulos de administración' })).toBeNull();
    });
  }

  it('pide autenticación al visitante que intenta abrir un detalle de orden', async () => {
    abrir('/admin/ordenes/501');
    expect(await screen.findByRole('heading', { name: 'Inicio de sesión' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Inicia sesión');
    expect(screen.queryByRole('heading', { name: 'Orden #501' })).toBeNull();
  });
});
