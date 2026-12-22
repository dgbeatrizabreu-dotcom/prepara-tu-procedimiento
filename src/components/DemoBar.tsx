import { RotateCcw, SlidersHorizontal } from 'lucide-react';

interface DemoBarProps {
  onRestartFromWhatsApp: () => void;
  onOpenDemo: () => void;
}

/**
 * Accesos de la demo de portafolio. Están fuera del producto (no son parte de la
 * solución) y usan solo negro, blanco y grises para diferenciarse de la interfaz.
 * El texto va en px: el tamaño de letra del producto no cambia esta barra.
 */
export function DemoBar({ onRestartFromWhatsApp, onOpenDemo }: DemoBarProps) {
  return (
    <div
      role="region"
      aria-label="Accesos de la demo (no forman parte del producto)"
      className="no-print sticky top-0 z-40 border-b border-[#3a3a3a] bg-[#111111] text-white"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:justify-end sm:px-6">
        <button
          type="button"
          onClick={onOpenDemo}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-[#111111] transition-colors hover:bg-[#e5e5e5] focus-visible:outline-white"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Panel de demo</span>
        </button>
        <button
          type="button"
          onClick={onRestartFromWhatsApp}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#8a8a8a] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-white"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Reiniciar</span>
        </button>
      </div>
    </div>
  );
}
