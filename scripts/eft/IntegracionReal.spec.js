import { act, fireEvent, render, screen, waitFor, cleanup, within } from '@testing-library/react';
import App from '../../src/App';

const base = `${window.location.origin}/eft-real/api/v1`;
const cambiar = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
function runDePrueba() {
  const cuerpo = String(10000000 + Date.now() % 80000000);
  const suma = [...cuerpo].reverse().reduce((total, n, i) => total + Number(n) * (2 + i % 6), 0);
  return cuerpo + '0123456789K'[(11 - suma % 11) % 11];
}
const opcion = (label) => {
  const select = screen.getByLabelText(label);
  fireEvent.change(select, { target: { value: select.options[1].value } });
};

describe('React + Spring Boot + PostgreSQL local (sin mocks HTTP)', () => {
  it('registra, autentica, restaura sesión, compra y confirma stock e historial persistidos', async () => {
    const catalogo = await (await fetch(`${base}/productos`)).json();
    // Impide enviar altas o ventas a un catálogo distinto al ficticio de auditoría.
    const productoPrueba = catalogo.find(p => p.nombre === 'Camiseta auditoria EFT');
    if (!productoPrueba) throw new Error('No es el catálogo local de auditoría');
    const stockInicial = productoPrueba.stock;
    const correo = `eft.${Date.now()}@gmail.com`;
    const clave = crypto.randomUUID().slice(0, 8);
    window.location.hash = '#/registro';
    let vista = render(<App modo="api" urlBase={base} />);
    await screen.findByRole('option', { name: 'Region de auditoria' });
    opcion('Región');
    await screen.findByRole('option', { name: 'Comuna de auditoria' });
    opcion('Comuna');
    cambiar('RUN', runDePrueba()); cambiar('Nombre', 'Auditoria'); cambiar('Apellidos', 'EFT');
    cambiar('Correo', correo); cambiar('Contraseña', clave); cambiar('Calle', 'Calle ficticia'); cambiar('Número', '42');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await screen.findByText('Registro confirmado.');
    fireEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }));
    await screen.findByRole('button', { name: 'Iniciar sesión' });
    cambiar('Correo', correo); cambiar('Contraseña', clave);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    await screen.findByText('Sesión verificada para Auditoria.');
    // Remontar descarta memoria React: el proveedor recupera el JWT y consulta el perfil real.
    vista.unmount();
    vista = render(<App modo="api" urlBase={base} />);
    await screen.findByText('Sesión verificada para Auditoria.');
    fireEvent.click(screen.getByRole('link', { name: 'Productos' }));
    const tarjeta = (await screen.findByRole('heading', { name: 'Camiseta auditoria EFT' })).closest('article');
    fireEvent.click(within(tarjeta).getByRole('button', { name: 'Agregar al carrito' }));
    await act(async () => { window.location.hash = '#/checkout'; });
    await screen.findByRole('form', { name: 'Confirmar compra' });
    opcion('Dirección de envío'); opcion('Método de envío'); opcion('Método de pago');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));
    await screen.findByRole('heading', { name: 'Venta registrada' });
    expect(screen.getByText(/Total registrado/).textContent).toContain('12.000');
    const producto = await (await fetch(`${base}/productos/${productoPrueba.idProducto}`)).json();
    expect(producto.stock).toBe(stockInicial - 1);
    fireEvent.click(screen.getByRole('link', { name: 'Mis compras' }));
    await waitFor(() => expect(screen.getByText(/PENDIENTE/)).toBeTruthy());
    vista.unmount(); cleanup();
  });
});
