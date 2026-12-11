import { useCallback, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import FormGroup from '../components/molecules/FormGroup';
import EstadoConsulta from '../components/molecules/EstadoConsulta';
import useConsulta from '../services/useConsulta';
import { validarRun, validarNombreUsuario, validarApellidos, validarCorreo, validarClave, validarDireccion } from '../utils/validaciones';

const campos = [
  ['nombre', 'Nombre', 'text'], ['apellidos', 'Apellidos', 'text'], ['correo', 'Correo', 'email'],
  ['calle', 'Calle', 'text'], ['numero', 'Número', 'text'], ['detalle', 'Detalle de dirección', 'text'],
];
const reglas = { nombre: validarNombreUsuario, apellidos: validarApellidos, correo: validarCorreo, calle: validarDireccion };
const autocompletar = { nombre: 'given-name', apellidos: 'family-name', correo: 'email', calle: 'address-line1', detalle: 'address-line2' };

export default function RegisterApi({ catalogos, registrar }) {
  const { register, control, setValue, setError, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { region: '', comuna: '' },
  });
  const region = useWatch({ control, name: 'region' });
  const [respuesta, setRespuesta] = useState(null);
  const enviando = useRef(false);
  const cargarRegiones = useCallback((signal) => catalogos.regiones({ signal }), [catalogos]);
  const cargarComunas = useCallback(async (signal) => {
    const comunas = await catalogos.comunas(region, { signal });
    return comunas.filter((comuna) => String(comuna.region.id) === region);
  }, [catalogos, region]);
  const regiones = useConsulta(cargarRegiones);
  const comunas = useConsulta(region ? cargarComunas : null);

  async function enviar(datos) {
    if (!registrar || enviando.current) return;
    if (!comunas.datos?.some(({ id }) => String(id) === datos.comuna) ||
        ![datos.nombre, datos.apellidos, datos.calle, datos.numero, datos.clave].every((valor) => valor?.trim())) {
      setRespuesta({ error: 'Completa los campos y selecciona una comuna de la región.' });
      return;
    }
    enviando.current = true;
    setRespuesta(null);
    try {
      await registrar({
        run: datos.run,
        nombre: datos.nombre, apellidos: datos.apellidos, correo: datos.correo, clave: datos.clave,
        direcciones: [{ calle: datos.calle, numero: datos.numero, detalle: datos.detalle, idComuna: datos.comuna }],
      });
      reset();
      setRespuesta({ mensaje: 'Registro confirmado.' });
    } catch (error) {
      setValue('clave', '');
      if (error.status === 409 && error.detalle?.codigo === 'RUN_DUPLICADO') {
        setError('run', { message: 'Ya existe una cuenta con ese RUN.' }, { shouldFocus: true });
      } else if (error.status === 409 && error.detalle?.codigo === 'CORREO_DUPLICADO') {
        setError('correo', { message: 'Ya existe una cuenta con ese correo.' }, { shouldFocus: true });
      } else {
        setRespuesta({ error: 'No se pudo completar el registro.' });
      }
    } finally {
      enviando.current = false;
    }
  }

  return (
    <main className="seccion"><div className="contenedor">
      <form className="formulario formulario--ancho" onSubmit={(evento) => handleSubmit(enviar)(evento)} aria-label="Registro de usuario">
        <div className="formulario__cabecera"><h1>Registro de usuario</h1></div>
        <div className="formulario__cuerpo">
          {!registrar && <p className="aviso mb-3">El registro API está pendiente de seguridad. Puedes consultar regiones y comunas.</p>}
          {registrar && (
            <>
              <FormGroup id="registro-run" label="RUN" error={errors.run?.message}
                ayuda="Escribe entre 7 y 9 caracteres, sin puntos ni guion e incluyendo el dígito verificador.">
                <Input type="text" autoComplete="off" aria-required="true" {...register('run', { validate: validarRun })} />
              </FormGroup>
              {campos.map(([id, label, type]) => <FormGroup key={id} id={`registro-${id}`} label={label} opcional={id === 'detalle'} error={errors[id]?.message}>
                <Input type={type} required={id !== 'detalle'} autoComplete={autocompletar[id]} {...register(id, { validate: reglas[id] })} />
              </FormGroup>)}
              <FormGroup id="registro-clave" label="Contraseña" error={errors.clave?.message}><Input type="password" autoComplete="new-password" required {...register('clave', { validate: validarClave })} /></FormGroup>
            </>
          )}
          <div className="campos-par">
            <div><EstadoConsulta consulta={regiones} recurso="regiones" vacio={regiones.datos?.length === 0 && 'No hay regiones disponibles.'}>
              <FormGroup id="registro-region" label="Región">
                <Input as="select" required disabled={!regiones.datos} {...register('region', { onChange: () => setValue('comuna', '') })}>
                  <option value="">Selecciona una región</option>
                  {regiones.datos?.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                </Input>
              </FormGroup>
            </EstadoConsulta></div>
            <div><EstadoConsulta consulta={comunas} recurso="comunas" vacio={comunas.datos?.length === 0 && 'No hay comunas disponibles.'}>
              <FormGroup id="registro-comuna" label="Comuna">
                <Input as="select" required disabled={!comunas.datos} {...register('comuna')}>
                  <option value="">Selecciona una comuna</option>
                  {comunas.datos?.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
                </Input>
              </FormGroup>
            </EstadoConsulta></div>
          </div>
          {respuesta?.error && <p role="alert" className="aviso aviso--alerta">{respuesta.error}</p>}
          {respuesta?.mensaje && <p role="status" className="aviso">{respuesta.mensaje}</p>}
        </div>
        <div className="formulario__pie"><Button type="submit" disabled={!registrar || !comunas.datos?.length || isSubmitting}>Registrar</Button></div>
      </form>
    </div></main>
  );
}
