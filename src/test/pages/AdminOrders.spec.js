import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminOrders from '../../pages/AdminOrders';
import { crearClienteApi } from '../../services/api';
import { crearServiciosRest } from '../../services/rest';

describe('Estados de las órdenes del panel', () => {
  const urlBase = 'https://ordenes.example.invalid/api/v1';
  const { ventas } = crearServiciosRest({ solicitarRestringido: crearClienteApi(urlBase) });
  let peticion;

  beforeEach(() => {
    peticion = spyOn(window, 'fetch');
  });

  function abrir(ruta) {
    return render(
      <MemoryRouter initialEntries={[ruta]}>
        <Routes><Route path="/admin/ordenes/:id?" element={<AdminOrders servicio={ventas} />} /></Routes>
      </MemoryRouter>
    );
  }

  it('muestra carga y luego el estado vacío de una respuesta sin órdenes', async () => {
    peticion.and.resolveTo(new Response('[]'));
    abrir('/admin/ordenes');
    expect(screen.getByRole('status').textContent).toBe('Cargando órdenes…');
    expect(await screen.findByText('No hay órdenes registradas.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('muestra un error de red sin cargar datos demo y permite reintentar', async () => {
    peticion.and.rejectWith(new TypeError('Sin conexión'));
    abrir('/admin/ordenes');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Ver orden #501' })).toBeNull();

    peticion.and.resolveTo(new Response('[]'));
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('No hay órdenes registradas.')).toBeTruthy();
    expect(peticion).toHaveBeenCalledTimes(2);
  });

  it('consulta solo el listado al abrir directamente una orden inexistente', async () => {
    peticion.and.resolveTo(new Response('[]'));
    abrir('/admin/ordenes/999');
    expect(await screen.findByText('Orden no encontrada.')).toBeTruthy();
    expect(peticion).toHaveBeenCalledOnceWith(`${urlBase}/ventas`, jasmine.objectContaining({ method: 'GET' }));
  });

  it('cancela la consulta al salir de la vista', () => {
    peticion.and.returnValue(new Promise(() => {}));
    const vista = abrir('/admin/ordenes');
    const { signal } = peticion.calls.mostRecent().args[1];
    vista.unmount();
    expect(signal.aborted).toBeTrue();
  });
});
