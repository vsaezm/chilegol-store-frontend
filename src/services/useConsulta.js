import { useEffect, useState } from 'react';

export default function useConsulta(consultar) {
  const [intento, setIntento] = useState(0);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!consultar) return;
    const controlador = new AbortController();
    const { signal } = controlador;

    async function cargar() {
      try {
        const datos = await consultar(signal);
        if (!signal.aborted) setResultado({ consultar, intento, datos });
      } catch (error) {
        if (!signal.aborted) setResultado({ consultar, intento, error });
      }
    }

    cargar();
    return () => controlador.abort();
  }, [consultar, intento]);

  const actual = resultado?.consultar === consultar && resultado?.intento === intento ? resultado : null;
  return { ...actual, cargando: Boolean(consultar && !actual), reintentar: () => setIntento((n) => n + 1) };
}
