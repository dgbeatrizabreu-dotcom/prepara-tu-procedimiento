import { ArrowRight, Check } from 'lucide-react';

/** Posición dentro del recorrido de pendientes que se abre desde el módulo morado de Inicio. */
export interface FlujoInfo {
  actual: number; // desde 1
  total: number;
  /** Título del pendiente que viene después; null si este es el último. */
  siguiente: string | null;
  onSiguiente: () => void;
}

export function FlujoHeader({ flujo }: { flujo: FlujoInfo }) {
  return (
    <div className="space-y-2">
      <p className="text-base font-semibold text-[#5b46d6] tabular-nums">
        Pendiente {flujo.actual} de {flujo.total}
      </p>
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: flujo.total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i < flujo.actual ? 'bg-[#5b46d6]' : 'bg-[#ddd6f2]'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function FlujoSiguiente({ flujo }: { flujo: FlujoInfo }) {
  return (
    <button
      type="button"
      onClick={flujo.onSiguiente}
      className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-6 py-3 text-base font-semibold text-white hover:bg-[#4a37ba] transition-colors"
    >
      <span>{flujo.siguiente ? `Siguiente: ${flujo.siguiente}` : 'Terminar'}</span>
      {flujo.siguiente ? (
        <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      ) : (
        <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}
