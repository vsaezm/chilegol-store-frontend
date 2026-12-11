import { useCallback, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import FormGroup from '../components/molecules/FormGroup';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import { combinarCarrito, lineasComprables } from '../data/carrito';
import { productosDelCarrito } from '../services/carritoApi';
import useConsulta from '../services/useConsulta';
import { formatearPrecio } from '../utils/formato';

export default function Checkout({ carrito, usuario, servicios, onVaciarCarrito, verificarCarrito, demo = false }) {
  const navigate = useNavigate();
  const enCurso = useRef(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, control } = useForm({
    defaultValues: { direccion: '', envio: '', pago: '' },
  });
  const envioId = useWatch({ control, name: 'envio' });
  const cargar = useCallback((signal) => Promise.all([
    servicios.catalogos.estados({ signal }), servicios.catalogos.metodosEnvio({ signal }),
    servicios.catalogos.metodosPago({ signal }),
  ]), [servicios]);
  const consulta = useConsulta(servicios && usuario && carrito.length ? cargar : null);
  const [estados, envios, pagos] = consulta.datos ?? [[], [], []];
  const estado = estados.find(({ nombre }) => nombre.trim().toLowerCase() === 'pendiente');
  const envio = envios.find(({ id }) => String(id) === envioId);
  const direcciones = usuario?.direcciones ?? [];
  const faltantes = [
    !direcciones.length && 'Tu cuenta no tiene una dirección de envío registrada.',
    !estado && 'Falta el estado inicial PENDIENTE en el catálogo de ventas.',
    !envios.length && 'No hay métodos de envío disponibles.',
    !pagos.length && 'No hay métodos de pago disponibles.',
  ].filter(Boolean);
  const subtotal = carrito.reduce((suma, p) => suma + (p.noDisponible ? 0 : p.precio * p.cantidad), 0);
  const comprable = lineasComprables(carrito);

  const submit = async ({ direccion, envio, pago }) => {
    if (enCurso.current || !comprable || !estado || !usuario || !servicios) return;
    if (!direcciones.some((d) => String(d.id) === direccion) || !envios.some((e) => String(e.id) === envio) ||
      !pagos.some((p) => String(p.id) === pago)) {
      setError('Selecciona una dirección propia y métodos de envío y pago disponibles.');
      return;
    }
    enCurso.current = true;
    setProcesando(true);
    setError('');
    try {
      const vigentes = verificarCarrito ? await verificarCarrito(carrito) : combinarCarrito(
        carrito, await productosDelCarrito(carrito.map(({ id }) => id), servicios.productos),
      );
      if (!lineasComprables(vigentes) || carrito.some((p, i) => p.precio !== vigentes[i]?.precio || p.id !== vigentes[i]?.id)) {
        setError('El precio o el stock cambió. Vuelve al carrito para revisar el pedido.');
        return;
      }
      const venta = await servicios.ventas.registrar({
        idUsuario: usuario.id, idDireccion: direccion, idEstado: estado.id, idMetodoEnvio: envio, idMetodoPago: pago,
        detalles: vigentes.map(({ id, cantidad }) => ({ idProducto: id, cantidad })),
      });
      onVaciarCarrito();
      navigate('/pago-exitoso', { state: { venta, demo, idUsuario: usuario.id }, replace: true });
    } catch {
      setError('No se pudo confirmar la venta. Tu carrito se conservó. Revisa el historial antes de reintentar.');
    } finally {
      enCurso.current = false;
      setProcesando(false);
    }
  };

  return (
    <main className="seccion"><div className="contenedor">
      <h1 className="seccion__titulo">Finalizar compra</h1>
      {demo && <p className="aviso mb-3">Modo demostración. La compra se simula.</p>}
      {carrito.length > 0 && <section className="resumen mb-4" aria-label="Resumen del pedido">
        <ul>{carrito.map((p) => <li key={p.id}>{p.cantidad} × {p.nombre} · {p.noDisponible ? 'No disponible' : formatearPrecio(p.precio * p.cantidad)}</li>)}</ul>
        <p>Subtotal informativo: {formatearPrecio(subtotal)}</p>
      </section>}
      {!servicios ? <p className="aviso">El checkout API requiere una sesión segura. Tu carrito se conserva.</p>
        : !usuario ? <p className="aviso"><Link to="/login" state={{ desde: '/checkout' }}>Inicia sesión para continuar</Link>.</p>
          : !comprable ? <p className="aviso">Revisa la disponibilidad de tu pedido en el carrito.</p> : (
            <EstadoConsulta consulta={consulta} recurso="las opciones de compra">
              {faltantes.length > 0 ? (
                <div className="aviso" role="status">
                  <p>Para finalizar la compra, queda por resolver lo siguiente.</p>
                  <ul>{faltantes.map((motivo) => <li key={motivo}>{motivo}</li>)}</ul>
                </div>
              ) : (
                <form className="formulario formulario--ancho" onSubmit={(evento) => handleSubmit(submit)(evento)} aria-label="Confirmar compra">
                  <div className="formulario__cuerpo">
                    <p>Cliente: {usuario.nombre}</p>
                    <FormGroup id="compra-direccion" label="Dirección de envío">
                      <Input as="select" required disabled={procesando} {...register('direccion')}><option value="">Selecciona una dirección</option>
                        {direcciones.map((d) => <option key={d.id} value={d.id}>{d.calle} {d.numero}</option>)}
                      </Input>
                    </FormGroup>
                    <FormGroup id="compra-envio" label="Método de envío">
                      <Input as="select" required disabled={procesando} {...register('envio')}><option value="">Selecciona un envío</option>
                        {envios.map((e) => <option key={e.id} value={e.id}>{e.nombre} · {formatearPrecio(e.costo)}</option>)}
                      </Input>
                    </FormGroup>
                    <FormGroup id="compra-pago" label="Método de pago">
                      <Input as="select" required disabled={procesando} {...register('pago')}><option value="">Selecciona un método de pago</option>
                        {pagos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                      </Input>
                    </FormGroup>
                    <p>Envío: {envio ? formatearPrecio(envio.costo) : 'Por seleccionar'}</p>
                    {envio && <p>Total informativo: {formatearPrecio(subtotal + envio.costo)}</p>}
                    {error && <p className="aviso aviso--alerta" role="alert">{error}</p>}
                  </div>
                  <div className="formulario__pie">
                    <Button type="submit" variant="principal" disabled={procesando}>
                      {procesando ? 'Registrando…' : 'Registrar venta'}
                    </Button>
                  </div>
                </form>
              )}
            </EstadoConsulta>
          )}
      <Link className="boton boton--secundario mt-3" to="/carrito">Volver al carrito</Link>
    </div></main>
  );
}
