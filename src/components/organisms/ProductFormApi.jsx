import { useForm } from 'react-hook-form';
import FormGroup from '../molecules/FormGroup';
import Button from '../atoms/Button';
import Input from '../atoms/Input';
import { urlImagen } from '../../services/adaptadores';

export default function ProductFormApi({ producto, categorias, equipos, onGuardar, onCancelar, baseImagenes }) {
  const urlsOriginales = producto?.imagenes?.map(({ url }) => url).join('\n') ?? '';
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: producto ? { ...producto, urls: urlsOriginales } : { urls: '' },
  });

  async function submit({ nombre, precio, stock, idCategoria, idEquipo, urls }) {
    const datos = { nombre: nombre.trim(), precio, stock, idCategoria, idEquipo };
    if (!datos.nombre) {
      setError('nombre', { message: 'Ingresa un nombre.' });
      return;
    }
    if (urls !== urlsOriginales) {
      const enlaces = urls.split('\n').map((url) => url.trim()).filter(Boolean);
      if (enlaces.some((url) => !urlImagen(url, baseImagenes))) {
        setError('urls', { message: 'Usa una URL HTTP(S) o una ruta de imagen válida.' });
        return;
      }
      datos.imagenes = enlaces.map((url) => ({ url }));
    }
    await onGuardar(datos);
  }

  return (
    <form className="formulario formulario--ancho" aria-label={producto ? 'Editar producto API' : 'Nuevo producto API'} onSubmit={handleSubmit(submit)}>
      <div className="formulario__cabecera"><h2>{producto ? `Editar ${producto.nombre}` : 'Nuevo producto'}</h2></div>
      <div className="formulario__cuerpo">
        <FormGroup id="api-nombre" label="Nombre" error={errors.nombre?.message}><Input required {...register('nombre')} /></FormGroup>
        <div className="campos-par">
          <FormGroup id="api-precio" label="Precio"><Input type="number" required min="0" max="2147483647" step="1" {...register('precio')} /></FormGroup>
          <FormGroup id="api-stock" label="Stock"><Input type="number" required min="0" max="2147483647" step="1" {...register('stock')} /></FormGroup>
          <FormGroup id="api-categoria" label="Categoría"><Input as="select" required {...register('idCategoria')}>
            <option value="">Selecciona una categoría</option>{categorias.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
          </Input></FormGroup>
          <FormGroup id="api-equipo" label="Equipo"><Input as="select" required {...register('idEquipo')}>
            <option value="">Selecciona un equipo</option>{equipos.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
          </Input></FormGroup>
        </div>
        <FormGroup id="api-imagenes" label="Imágenes" opcional ayuda="Ingresa una URL por línea. Para imágenes del backend, usa /img/nombre.webp." error={errors.urls?.message}>
          <Input as="textarea" {...register('urls')} />
        </FormGroup>
      </div>
      <div className="formulario__pie">
        <Button type="submit" disabled={isSubmitting}>Guardar producto</Button>
        <Button variant="secundario" disabled={isSubmitting} onClick={onCancelar}>Cancelar</Button>
      </div>
    </form>
  );
}
