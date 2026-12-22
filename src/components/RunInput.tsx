import { useLayoutEffect, useRef } from 'react';
import { formatRun } from '../utils/run';

interface RunInputProps {
  id: string;
  value: string;
  onChange: (run: string) => void;
  className: string;
  describedBy: string;
  invalid: boolean;
  onBlur: () => void;
}

const contar = (texto: string) => texto.replace(/[^0-9kK]/g, '').length;

/** Campo de RUN que pone los puntos y el guion mientras la persona escribe. */
export function RunInput({ id, value, onChange, className, describedBy, invalid, onBlur }: RunInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  // Cuántos números quedan antes del cursor: así no salta al corregir uno del medio.
  const antesDelCursor = useRef<number | null>(null);

  useLayoutEffect(() => {
    const input = ref.current;
    const objetivo = antesDelCursor.current;
    antesDelCursor.current = null;
    if (!input || objetivo === null || document.activeElement !== input) return;
    let pos = 0;
    while (pos < input.value.length && contar(input.value.slice(0, pos)) < objetivo) pos++;
    input.setSelectionRange(pos, pos);
  });

  return (
    <input
      ref={ref}
      id={id}
      type="text"
      autoComplete="off"
      placeholder="12.345.678-5"
      aria-describedby={describedBy}
      aria-invalid={invalid}
      onBlur={onBlur}
      value={value}
      onChange={(e) => {
        const escrito = e.target.value;
        antesDelCursor.current = contar(escrito.slice(0, e.target.selectionStart ?? escrito.length));
        onChange(formatRun(escrito));
      }}
      className={className}
    />
  );
}
