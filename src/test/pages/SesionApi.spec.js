import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AccesoApi from '../../components/templates/AccesoApi';
import LoginApi from '../../pages/LoginApi';
import useSesionApi from '../../services/useSesionApi';
import { ErrorHttp } from '../../services/api';
import { ErrorSesion } from '../../services/sesionApi';
import { useEffect } from 'react';

const identidad = { id: 9, nombre: 'Cuenta ficticia', rol: 'ADMIN' };
const datos = { correo: 'sesion@example.invalid', clave: 'solo-pruebas' };

function pruebaServicio(cambios = {}) {
  return { restaurar: async () => null, iniciar: async () => identidad, cerrar: async () => {}, ...cambios };
}

function Flujo({ servicio, alMontar }) {
  const sesion = useSesionApi(servicio);
  return <Routes>
    <Route path="/login" element={<LoginApi sesion={sesion} />} />
    <Route path="/admin/usuarios" element={<AccesoApi permiso="usuarios" sesion={sesion}><Recurso alMontar={alMontar} /></AccesoApi>} />
    <Route path="/admin/productos" element={<AccesoApi permiso="productos" sesion={sesion}><Recurso alMontar={alMontar} /></AccesoApi>} />
  </Routes>;
}

function Recurso({ alMontar }) {
  useEffect(() => { alMontar(); }, [alMontar]);
  return <h1>Recurso privado de prueba</h1>;
}

function abrir(servicio, ruta = '/login', alMontar = jasmine.createSpy('recurso')) {
  return render(<MemoryRouter initialEntries={[ruta]}><Flujo servicio={servicio} alMontar={alMontar} /></MemoryRouter>);
}

function completarLogin() {
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: datos.correo } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: datos.clave } });
  const formulario = screen.getByRole('form', { name: 'Inicio de sesión API' });
  fireEvent.submit(formulario);
  return formulario;
}

describe('Sesión API en componentes con proveedor simulado', () => {
  it('no monta una vista protegida hasta que se confirma la sesión', async () => {
    let resolver;
    const montar = jasmine.createSpy('recurso privado');
    const servicio = pruebaServicio({ restaurar: () => new Promise((resolve) => { resolver = resolve; }) });
    abrir(servicio, '/admin/usuarios', montar);
    expect(screen.getByRole('status').textContent).toContain('Comprobando sesión');
    expect(montar).not.toHaveBeenCalled();
    resolver(identidad);
    expect(await screen.findByRole('heading', { name: 'Recurso privado de prueba' })).toBeTruthy();
    expect(montar).toHaveBeenCalledTimes(1);
  });

  it('inicia una sola vez y restaura identidad al volver a montar, sin almacenar la clave', async () => {
    let cuenta = null;
    let confirmar;
    const iniciar = jasmine.createSpy('iniciar').and.callFake(() => new Promise((resolve) => {
      confirmar = () => { cuenta = identidad; resolve(cuenta); };
    }));
    const servicio = pruebaServicio({ restaurar: async () => cuenta, iniciar });
    abrir(servicio);
    await screen.findByRole('button', { name: 'Iniciar sesión' });
    const formulario = completarLogin();
    fireEvent.submit(formulario);
    expect(iniciar).toHaveBeenCalledOnceWith(datos, jasmine.objectContaining({ signal: jasmine.any(AbortSignal) }));
    expect(screen.queryByLabelText('Contraseña')).toBeNull();
    confirmar();
    expect(await screen.findByText('Sesión verificada para Cuenta ficticia.')).toBeTruthy();
    expect(localStorage.length).toBe(0);
    cleanup();
    abrir(servicio);
    expect(await screen.findByText('Sesión verificada para Cuenta ficticia.')).toBeTruthy();
    expect(iniciar).toHaveBeenCalledTimes(1);
  });

  it('informa de credenciales inválidas al recibir 401 en el login', async () => {
    abrir(pruebaServicio({ iniciar: async () => { throw new ErrorHttp(401, 'detalle de prueba'); } }));
    await screen.findByRole('button', { name: 'Iniciar sesión' });
    completarLogin();
    expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeTruthy();
    expect(screen.getByLabelText('Contraseña').value).toBe('');
  });

  it('un visitante con rol demo guardado no obtiene acceso al restaurar en API', async () => {
    localStorage.setItem('cgs_sesion', JSON.stringify({ id: 9, nombre: 'Admin demo', rol: 'Administrador' }));
    const montar = jasmine.createSpy('montar');
    abrir(pruebaServicio(), '/admin/usuarios', montar);
    expect(await screen.findByRole('link', { name: 'Ir al inicio de sesión' })).toBeTruthy();
    expect(montar).not.toHaveBeenCalled();
  });

  for (const [rol, ruta, permitido] of [
    ['VENDEDOR', '/admin/productos', true], ['VENDEDOR', '/admin/usuarios', false],
    ['CLIENTE', '/admin/productos', false], ['SUPERVISOR', '/admin/usuarios', false],
  ]) {
    it(`aplica el permiso verificado de ${rol} para ${ruta}`, async () => {
      const montar = jasmine.createSpy('montar');
      abrir(pruebaServicio({ restaurar: async () => ({ ...identidad, rol }) }), ruta, montar);
      if (permitido) {
        expect(await screen.findByRole('heading', { name: 'Recurso privado de prueba' })).toBeTruthy();
      } else {
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(montar).not.toHaveBeenCalled();
      }
    });
  }

  it('distingue la expiración confirmada de una identidad inválida', async () => {
    abrir(pruebaServicio({ restaurar: async () => { throw new ErrorSesion('expirada'); } }));
    expect(await screen.findByText(/La sesión expiró/)).toBeTruthy();
    cleanup();
    abrir(pruebaServicio({ restaurar: async () => ({ ...identidad, id: 'no-válido' }) }));
    expect(await screen.findByText(/La sesión ya no es válida/)).toBeTruthy();
  });

  it('muestra el fallo de restauración y solo reintenta al solicitarlo', async () => {
    const restaurar = jasmine.createSpy('restaurar').and.rejectWith(new TypeError('Sin conexión'));
    abrir(pruebaServicio({ restaurar }), '/admin/usuarios');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(restaurar).toHaveBeenCalledTimes(1);
    restaurar.and.resolveTo(identidad);
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar comprobación' }));
    expect(await screen.findByRole('heading', { name: 'Recurso privado de prueba' })).toBeTruthy();
  });

  it('oculta la identidad al cerrar y confirma el logout al volver a montar', async () => {
    let cuenta = identidad;
    let resolver;
    const cerrar = jasmine.createSpy('cerrar').and.callFake(() => new Promise((resolve) => { resolver = resolve; }));
    const servicio = pruebaServicio({ restaurar: async () => cuenta, cerrar });
    abrir(servicio);
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión API' }));
    expect(screen.getByRole('status').textContent).toBe('Cerrando sesión…');
    expect(screen.queryByText(/Sesión verificada para/)).toBeNull();
    cuenta = null;
    resolver();
    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeTruthy();
    expect(cerrar).toHaveBeenCalledTimes(1);
    cleanup();
    abrir(servicio);
    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeTruthy();
  });
});
