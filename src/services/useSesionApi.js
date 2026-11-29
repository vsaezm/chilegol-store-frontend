import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { crearSesionApi } from './sesionApi';

export default function useSesionApi(servicio) {
  const sesion = useMemo(() => crearSesionApi(servicio), [servicio]);
  const estado = useSyncExternalStore(sesion.suscribir, sesion.leer);

  useEffect(() => {
    sesion.restaurar();
    return () => sesion.cancelar();
  }, [sesion]);

  return { ...estado, restaurar: sesion.restaurar, iniciar: sesion.iniciar, cerrar: sesion.cerrar, proteger: sesion.proteger };
}
