import { createContext, useContext } from 'react';
import { Procedimiento } from '../types';

/** Una colonoscopía o una biopsia no son una cirugía: en esos casos se dice «procedimiento». */
export function esCirugia(procedimiento: Procedimiento): boolean {
  return /^cirugía/i.test(procedimiento.nombre);
}

const CAMBIOS: [RegExp, string][] = [
  [/sala de cirugía(?!s)/g, 'sala de procedimientos'],
  [/\bde la cirugía(?!s)/g, 'del procedimiento'],
  [/\ba la cirugía(?!s)/g, 'al procedimiento'],
  [/\bla cirugía(?!s)/g, 'el procedimiento'],
  [/\bLa cirugía(?!s)/g, 'El procedimiento'],
  [/\buna cirugía(?!s)/g, 'un procedimiento'],
  [/\bEsta cirugía(?!s)/g, 'Este procedimiento'],
  [/cirugía(?!s)/g, 'procedimiento'],
  [/Cirugía(?!s)/g, 'Procedimiento'],
  [/cirujano/g, 'médico'],
  [/la persona que se opera/g, 'la persona que acompañas'],
  [/, programada para/g, ', programado para'],
];

/** Adapta un texto escrito para cirugías al procedimiento de la persona. */
export function adaptarTexto(texto: string, procedimiento: Procedimiento): string {
  if (esCirugia(procedimiento)) return texto;
  return CAMBIOS.reduce((t, [de, a]) => t.replace(de, a), texto);
}

const TerminosContext = createContext<Procedimiento | null>(null);
export const TerminosProvider = TerminosContext.Provider;

/** Devuelve la función que adapta los textos al procedimiento de quien usa la guía. */
export function useTerminos(): (texto: string) => string {
  const procedimiento = useContext(TerminosContext);
  return (texto) => (procedimiento ? adaptarTexto(texto, procedimiento) : texto);
}
