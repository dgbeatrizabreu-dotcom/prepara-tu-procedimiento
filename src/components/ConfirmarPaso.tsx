import { Check } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface ConfirmarPasoProps {
    titulo: string;
  instruccion: string;

  onConfirmar: () => void;
  onCancelar: () => void;
}

/** Pregunta antes de guardar un paso, porque después no se puede desmarcar. */
export function ConfirmarPaso({ titulo, instruccion, onConfirmar, onCancelar }: ConfirmarPasoProps) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = dialogo.current;
    el?.showModal();
    cancelar.current?.focus();
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="confirmar-paso-titulo"
      aria-describedby="confirmar-paso-detalle"
      onCancel={(e) => {
        e.preventDefault();
        onCancelar();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 text-[#171429] shadow-2xl backdrop:bg-[#171429]/60"
    >
      <h2 id="confirmar-paso-titulo" className="text-2xl font-bold leading-tight">
        ¿Ya lo hiciste?
      </h2>
      <div id="confirmar-paso-detalle" className="mt-3 space-y-2">
        <p className="text-lg font-semibold leading-snug">{titulo}</p>
        <p className="text-lg leading-relaxed tabular-nums">{instruccion}</p>
        <p className="text-base leading-relaxed text-[#4e4a66]">
          Después de marcarlo como hecho, no podrás cambiarlo.
        </p>
      </div>
      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onConfirmar}
          className="inline-flex w-full min-h-[56px] items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-6 py-3 text-lg font-semibold text-white hover:bg-[#4a37ba]"
        >
          <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>Sí, ya lo hice</span>
        </button>
        <button
          ref={cancelar}
          type="button"
          onClick={onCancelar}
          className="inline-flex w-full min-h-[56px] items-center justify-center rounded-full border border-[#c8bfe8] bg-white px-6 py-3 text-lg font-semibold text-[#171429] hover:bg-[#f7f6fc]"
        >
          Todavía no
        </button>
      </div>
    </dialog>
  );
}
