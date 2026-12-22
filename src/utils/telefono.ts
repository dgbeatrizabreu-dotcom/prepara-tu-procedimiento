// Teléfono chileno: +56 y 9 números (en un celular, el 9 y 8 más).

const LARGO = 9;

function numeros(raw: string): string {
  const digitos = raw.replace(/\D/g, '');
  const conCodigo = raw.trim().startsWith('+56') || digitos.length > LARGO;
  return conCodigo ? digitos.replace(/^56/, '') : digitos;
}

/** «+56 9 12345678» → «+56 9 1234 5678». */
export function formatTelefono(raw: string): string {
  const n = numeros(raw);
  return n.length === LARGO ? `+56 ${n[0]} ${n.slice(1, 5)} ${n.slice(5)}` : raw.trim();
}

/** Qué falta para completar el teléfono, o null si está completo. */
export function avisoTelefono(raw: string): string | null {
  const texto = raw.trim();
  // Teléfono de otro país: no conocemos su largo exacto.
  if (/^\+(?!5?6?$|56)/.test(texto) && texto.replace(/\D/g, '').length >= 8) return null;
  const n = numeros(raw);
  if (n.length === 0 || n === '9') return 'Falta el teléfono. Escríbelo para continuar.';
  const falta = LARGO - n.length;
  if (falta === 0) return null;
  const cantidad = Math.abs(falta);
  const verbo = falta > 0 ? 'Falta' : 'Sobra';
  return `${verbo}${cantidad === 1 ? '' : 'n'} ${cantidad} ${cantidad === 1 ? 'número' : 'números'}. Después del +56 9 van 8 números.`;
}
