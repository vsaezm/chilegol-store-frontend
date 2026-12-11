import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from '../../src/pages/Home';
import Products from '../../src/pages/Products';
import Categories from '../../src/pages/Categories';
import { crearServiciosRest } from '../../src/services/rest';
import css from '../../src/index.css';
import bootstrap from 'bootstrap/dist/css/bootstrap.min.css';

const servicios = crearServiciosRest({ urlBase: `${location.origin}/eft-real/api/v1` });
const esperarTarjetas = n => waitFor(() => {
  if (document.querySelectorAll('.caluga').length !== n) throw new Error(`Esperando ${n} tarjetas`);
});
describe('Catálogo real en Edge con CSS original', () => {
  let estilo;
  beforeEach(() => { estilo = document.createElement('style'); estilo.textContent = bootstrap + '\n' + css; document.head.append(estilo); });
  afterEach(() => { cleanup(); estilo.remove(); });
  function comprobarGrilla() {
    const grilla = document.querySelector('.calugas');
    const columnas = getComputedStyle(grilla).gridTemplateColumns.split(' ').length;
    if (window.innerWidth <= 600) {
      expect(columnas).toBe(1);
      expect(grilla.getBoundingClientRect().width).toBeLessThanOrEqual(window.innerWidth);
    } else {
      expect(columnas).toBeGreaterThan(1);
      expect(grilla.firstElementChild.getBoundingClientRect().width).toBeLessThan(grilla.getBoundingClientRect().width / 2);
    }
  }
  it('Inicio muestra cuatro destacados en columnas', async () => {
    render(<MemoryRouter><Home servicios={servicios} /></MemoryRouter>);
    await esperarTarjetas(4);
    comprobarGrilla();
  });
  it('Productos muestra los once registros y todas las imágenes cargan', async () => {
    render(<MemoryRouter><Products servicios={servicios} /></MemoryRouter>);
    await esperarTarjetas(11);
    comprobarGrilla();
    await waitFor(() => {
      for (const imagen of document.querySelectorAll('.caluga img')) {
        if (!imagen.complete || !imagen.naturalWidth) throw new Error('Imagen pendiente');
        expect(imagen.src).toContain('/img/');
      }
    });
  });
  it('Categorías filtra ocho camisetas y dos shorts con sus equipos', async () => {
    render(<MemoryRouter><Categories servicios={servicios} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Camisetas', exact: true }));
    await esperarTarjetas(8);
    comprobarGrilla();
    fireEvent.click(screen.getByRole('button', { name: 'Shorts' }));
    await esperarTarjetas(2);
    expect(screen.getByRole('heading', { name: 'Short Goten Negro Dragon Ball' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Short Trunks Blanco Dragon Ball' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Edición Especial Z' })).toBeTruthy();
  });
});
