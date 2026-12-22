// Formato de RUN chileno — Norma Técnica N°231 tipo 1.
// Es una demo con datos ficticios: se acepta cualquier RUN de 9 números,
// sin comprobar el dígito verificador.

const LARGO = 9;

/** Deja solo los números y la K final, sin puntos ni guion. */
export function cleanRun(raw: string): string {
  const limpio = raw.replace(/[^0-9kK]/g, '').toUpperCase();
  return limpio.replace(/K(?!$)/g, '').slice(0, LARGO);
}

/** «123456785» → «12.345.678-5». Sirve también mientras la persona escribe. */
export function formatRun(raw: string): string {
  const cleaned = cleanRun(raw);
  if (cleaned.length < 2) return cleaned;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formattedBody}-${dv}`;
}

/** Qué falta para completar el RUN, o null si está completo. */
export function avisoRun(raw: string): string | null {
  const falta = LARGO - cleanRun(raw).length;
  if (falta === 0) return null;
  if (falta === LARGO) return 'Falta el RUN. Escríbelo para continuar.';
  return `${falta === 1 ? 'Falta 1 número' : `Faltan ${falta} números`}. El RUN lleva 9, contando el que va después del guion.`;
}
