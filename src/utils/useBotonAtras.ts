import { useEffect, useRef } from 'react';

interface Entrada<T> {
  clave: string;
  anterior: string | null;
  lugar: T;
}

function leerEntrada<T>(): Entrada<T> | null {
  return (window.history.state?.guia as Entrada<T> | undefined) ?? null;
}

/**
 * Conecta las pantallas con el botón Atrás del teléfono y del navegador.
 * `clave` identifica la pantalla; `lugar` es lo necesario para volver a mostrarla.
 * Con `reemplaza`, la pantalla ocupa el lugar de la anterior en vez de sumarse.
 */
export function useBotonAtras<T>(
  clave: string,
  lugar: T,
  onVolver: (lugar: T) => void,
  reemplaza: (claveAnterior: string) => boolean
) {
  const primera = useRef(true);
  const volver = useRef(onVolver);
  volver.current = onVolver;

  useEffect(() => {
    try {
      const actual = leerEntrada<T>();
      const esPrimera = primera.current;
      primera.current = false;
      if (actual?.clave === clave) return;
      if (!actual || esPrimera) {
        window.history.replaceState({ guia: { clave, anterior: null, lugar } }, '');
      } else if (actual.anterior === clave) {
        // «Volver» dentro de la guía equivale al botón Atrás: no suma otra pantalla.
        window.history.back();
      } else if (reemplaza(actual.clave)) {
        window.history.replaceState({ guia: { clave, anterior: actual.anterior, lugar } }, '');
      } else {
        window.history.pushState({ guia: { clave, anterior: actual.clave, lugar } }, '');
      }
    } catch {
      // Sin historial disponible, la guía sigue funcionando con sus propios botones.
    }
  }, [clave]);

  useEffect(() => {
    const alVolver = () => {
      const entrada = leerEntrada<T>();
      if (entrada) volver.current(entrada.lugar);
    };
    window.addEventListener('popstate', alVolver);
    return () => window.removeEventListener('popstate', alVolver);
  }, []);
}
