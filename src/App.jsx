import { useState, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { getProductos } from './data/products';
import { combinarCarrito, leerCarrito, guardarCarrito } from './data/carrito';
import { getSesion, cerrarSesion, refrescarSesion } from './data/users';
import MainLayout from './components/templates/MainLayout';
import AdminLayout from './components/templates/AdminLayout';
import AccesoPanel from './components/templates/AccesoPanel';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Categories from './pages/Categories';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import PaymentSuccess from './pages/PaymentSuccess';
import About from './pages/About';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import AdminProducts from './pages/AdminProducts';
import AdminUsers from './pages/AdminUsers';
import AdminOrders from './pages/AdminOrders';
import { compradorDemo, serviciosCompraDemo, ventasDemo } from './services/ventasDemo';
import { crearServiciosRest } from './services/rest';
import CarritoApi from './pages/CarritoApi';
import RegisterApi from './pages/RegisterApi';
import AdminProductsApi from './pages/AdminProductsApi';
import UsuariosApi from './pages/UsuariosApi';
import MisCompras from './pages/MisCompras';
import LoginApi from './pages/LoginApi';
import AccesoApi from './components/templates/AccesoApi';
import useSesionApi from './services/useSesionApi';

const serviciosPublicos = crearServiciosRest({});

export default function App({ modo = import.meta.env.VITE_MODO, servicios = serviciosPublicos } = {}) {
  const modoApi = modo === 'api';
  return <Tienda key={modoApi ? 'api' : 'demo'} modoApi={modoApi} servicios={servicios} />;
}

function Tienda({ modoApi, servicios }) {
  // El backend actual carece de un proveedor de autenticación verificado.
  const sesionApi = useSesionApi();
  const [productos, setProductos] = useState(() => modoApi ? [] : getProductos());
  const [usuario, setUsuario] = useState(() => modoApi ? null : getSesion());
  const [carrito, setCarrito] = useState(() => leerCarrito(modoApi));
  const carritoAnterior = useRef(carrito);

  useEffect(() => {
    // Abrir la tienda conserva los datos originales, incluso si hubo que recuperar líneas.
    if (carrito !== carritoAnterior.current) {
      guardarCarrito(carrito, modoApi);
      carritoAnterior.current = carrito;
    }
  }, [carrito, modoApi]);

  const agregarAlCarrito = (prod) => {
    if (!Number.isSafeInteger(prod.stock) || prod.stock <= 0) return;
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === prod.id);
      if (existe) {
        if (existe.cantidad >= prod.stock) return prev;
        return prev.map((item) =>
          item.id === prod.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [...prev, { ...(modoApi ? { id: prod.id } : prod), cantidad: 1 }];
    });
  };

  const cambiarCantidad = (id, cant, disponible) => {
    if (!Number.isSafeInteger(cant) || cant < 0) return;
    if (cant === 0) {
      eliminarDelCarrito(id);
      return;
    }
    const stock = modoApi ? disponible : productos.find((p) => p.id === id)?.stock;
    if (!Number.isSafeInteger(stock) || stock <= 0) return;
    setCarrito((prev) => prev.map((item) => {
      if (item.id !== id || (cant >= item.cantidad && cant > stock)) return item;
      return { ...item, cantidad: Math.min(cant, stock) };
    }));
  };

  const eliminarDelCarrito = (id) => {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  };

  const vaciarCarrito = () => {
    setCarrito([]);
  };

  const totalItems = carrito.reduce((acc, p) => acc + p.cantidad, 0);

  const salir = () => {
    cerrarSesion();
    setUsuario(null);
  };

  const recargarProductos = () => setProductos(getProductos());
  const recargarSesion = () => setUsuario(refrescarSesion());
  const fuente = modoApi ? servicios : undefined;
  const comprador = modoApi ? null : compradorDemo(usuario);
  const carritoDemo = modoApi ? [] : combinarCarrito(carrito, productos);
  const accionesCarrito = { onCambiarCantidad: cambiarCantidad, onEliminar: eliminarDelCarrito, onVaciar: vaciarCarrito };

  return (
    <HashRouter>
      <Routes>
        {/* Tienda: páginas con barra superior */}
        <Route element={<MainLayout totalItems={totalItems} usuario={modoApi ? null : usuario} onLogout={salir} modoApi={modoApi} />}>
          <Route path="/" element={<Home productos={productos} servicios={fuente} onAgregar={agregarAlCarrito} />} />
          <Route path="/productos" element={<Products productos={productos} servicios={fuente} onAgregar={agregarAlCarrito} />} />
          <Route path="/products/:id" element={<ProductDetail productos={productos} servicios={fuente} onAgregar={agregarAlCarrito} />} />
          <Route path="/categorias" element={<Categories productos={productos} servicios={fuente} onAgregar={agregarAlCarrito} />} />
          <Route path="/nosotros" element={<About />} />
          <Route path="/contacto" element={<Contact />} />
          <Route path="/carrito" element={
            modoApi ? <CarritoApi carrito={carrito} servicios={servicios} {...accionesCarrito} /> :
              <Cart carrito={carritoDemo} {...accionesCarrito} />
          } />
          <Route path="/checkout" element={modoApi ? (
            <CarritoApi carrito={carrito} servicios={servicios}>{(lineas) => <Checkout carrito={lineas} />}</CarritoApi>
          ) : <Checkout carrito={carritoDemo} usuario={comprador} demo servicios={serviciosCompraDemo}
            onVaciarCarrito={vaciarCarrito} verificarCarrito={(lineas) => combinarCarrito(lineas, getProductos())} />} />
          <Route path="/pago-exitoso" element={<PaymentSuccess demo={!modoApi} />} />
          <Route path="/mis-compras/:id?" element={<MisCompras usuario={comprador} ventas={modoApi ? null : serviciosCompraDemo.ventas} demo={!modoApi} />} />
          <Route path="/login" element={modoApi ? <LoginApi sesion={sesionApi} /> : <Login onLogin={setUsuario} />} />
          <Route path="/registro" element={modoApi ? <RegisterApi catalogos={servicios.catalogos} /> : <Register />} />
          {modoApi && <>
            <Route path="/admin/productos" element={<main className="trabajo">
              <AccesoApi sesion={sesionApi} permiso="productos" bloqueado={<AdminProductsApi />} />
            </main>} />
            <Route path="/admin/usuarios" element={<main className="trabajo">
              <AccesoApi sesion={sesionApi} permiso="usuarios" bloqueado={<UsuariosApi />} />
            </main>} />
            <Route path="/admin/*" element={<main className="trabajo"><AccesoApi sesion={sesionApi} permiso="panel" /></main>} />
          </>}
        </Route>

        {/* Panel de administración */}
        {!modoApi && <Route
          path="/admin"
          element={
            <AdminLayout
              usuario={usuario}
              onLogout={salir}
              onProductosCambiados={recargarProductos}
              onSesionCambiada={recargarSesion}
            />
          }
        >
          <Route index element={<AccesoPanel permiso="resumen"><AdminDashboard /></AccesoPanel>} />
          <Route path="productos" element={<AccesoPanel permiso="productos"><AdminProducts /></AccesoPanel>} />
          <Route path="productos/:id" element={
            <AccesoPanel permiso="productos"><ProductDetail productos={productos} administrativo /></AccesoPanel>
          } />
          <Route path="usuarios" element={<AccesoPanel permiso="usuarios"><AdminUsers /></AccesoPanel>} />
          <Route path="ordenes/:id?" element={
            <AccesoPanel permiso="ordenes"><AdminOrders servicio={ventasDemo} /></AccesoPanel>
          } />
          <Route path="*" element={<AccesoPanel permiso="" />} />
        </Route>}
      </Routes>
    </HashRouter>
  );
}

