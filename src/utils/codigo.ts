/**
 * Lee el código de cirugía aunque venga escrito de otra forma: «4821», «cir4821»,
 * «CIR 4821», con otro guion o dentro del mensaje de WhatsApp pegado completo.
 * Devuelve «CIR-4821», o null si no hay un código reconocible.
 */
export function normalizarCodigo(texto: string): string | null {
  const conLetras = texto.toUpperCase().match(/CIR[^A-Z0-9]*(\d{4})(?!\d)/);
  if (conLetras) return `CIR-${conLetras[1]}`;
  const soloNumeros = texto.replace(/[^A-Za-z0-9]/g, '');
  return /^\d{4}$/.test(soloNumeros) ? `CIR-${soloNumeros}` : null;
}
