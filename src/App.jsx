import { useState, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { getProductos } from './data/products';
import { leerCarrito, guardarCarrito } from './data/carrito';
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
import { ventasDemo } from './services/ventasDemo';

export default function App() {
  const [productos, setProductos] = useState(getProductos);
  const [usuario, setUsuario] = useState(getSesion);
  const [carrito, setCarrito] = useState(leerCarrito);
  const carritoAnterior = useRef(carrito);

  useEffect(() => {
    // Abrir la tienda conserva los datos originales, incluso si hubo que recuperar líneas.
    if (carrito !== carritoAnterior.current) {
      guardarCarrito(carrito);
      carritoAnterior.current = carrito;
    }
  }, [carrito]);

  const agregarAlCarrito = (prod) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === prod.id);
      if (existe) {
        return prev.map((item) =>
          item.id === prod.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [...prev, { ...prod, cantidad: 1 }];
    });
  };

  const cambiarCantidad = (id, cant) => {
    if (cant <= 0) {
      eliminarDelCarrito(id);
      return;
    }
    setCarrito((prev) => prev.map((item) => item.id === id ? { ...item, cantidad: cant } : item));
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

  return (
    <HashRouter>
      <Routes>
        {/* Tienda: páginas con barra superior */}
        <Route element={<MainLayout totalItems={totalItems} usuario={usuario} onLogout={salir} />}>
          <Route path="/" element={<Home productos={productos} onAgregar={agregarAlCarrito} />} />
          <Route path="/productos" element={<Products productos={productos} onAgregar={agregarAlCarrito} />} />
          <Route path="/products/:id" element={<ProductDetail productos={productos} onAgregar={agregarAlCarrito} />} />
          <Route path="/categorias" element={<Categories productos={productos} onAgregar={agregarAlCarrito} />} />
          <Route path="/nosotros" element={<About />} />
          <Route path="/contacto" element={<Contact />} />
          <Route path="/carrito" element={
            <Cart
              carrito={carrito}
              onCambiarCantidad={cambiarCantidad}
              onEliminar={eliminarDelCarrito}
              onVaciar={vaciarCarrito}
            />
          } />
          <Route path="/checkout" element={<Checkout carrito={carrito} onVaciarCarrito={vaciarCarrito} />} />
          <Route path="/pago-exitoso" element={<PaymentSuccess />} />
          <Route path="/login" element={<Login onLogin={setUsuario} />} />
          <Route path="/registro" element={<Register />} />
        </Route>

        {/* Panel de administración */}
        <Route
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
        </Route>
      </Routes>
    </HashRouter>
  );
}

