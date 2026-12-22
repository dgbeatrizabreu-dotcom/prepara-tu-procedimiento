import { Check, CheckCheck, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { ESTABLECIMIENTO } from '../data/seed';
import { PacienteDemo } from '../types';
import { formatDiaFecha, formatHora } from '../utils/dateTime';
import { getArrivalIso, getProcedimiento } from '../utils/engine';
import { useTerminos } from '../utils/terminos';

interface WhatsAppEntryScreenProps {
  paciente: PacienteDemo;
  onOpenGuide: () => void;
}

export function WhatsAppEntryScreen({
  paciente,
  onOpenGuide,
}: WhatsAppEntryScreenProps) {
  const tx = useTerminos();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');

  // Copia con la API moderna y, si el navegador la bloquea, con el método clásico.
  const copyLegacy = (text: string): boolean => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };

  const handleCopyCode = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(paciente.codigo_cirugia);
      ok = true;
    } catch {
      ok = copyLegacy(paciente.codigo_cirugia);
    }
    setCopyState(ok ? 'copied' : 'manual');
  };

  const proc = getProcedimiento(paciente.procedimiento_id);
  const firstName = paciente.nombre_display.split(' ')[0];

  return (
    <div className="max-w-xl mx-auto space-y-5">
      {/* Simulated WhatsApp phone frame */}
      <section
        aria-label="Mensaje de WhatsApp recibido"
        className="rounded-3xl overflow-hidden border border-[#d6d3e5] bg-[#efeae2] shadow-[0_12px_36px_rgba(23,20,41,0.12)]"
      >
        {/* WhatsApp header bar */}
        <div className="bg-[#075e54] px-4 py-3.5 text-white flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20"
            aria-hidden="true"
          >
            <MessageCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-tight break-words">
              {ESTABLECIMIENTO.nombre}
            </h1>
            <p className="text-base text-white/85">Cuenta oficial · Demo simulada</p>
          </div>
        </div>

        {/* Message thread */}
        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex justify-center">
            <span className="rounded-lg bg-white/85 px-3 py-1 text-base font-medium text-[#4e4a66]">
              Mensaje de tu centro médico
            </span>
          </div>

          <article className="max-w-[94%] rounded-2xl rounded-tl-sm bg-white p-4 sm:p-5 shadow-sm space-y-3 text-[#111b21]">
            <p className="text-base leading-relaxed">
              Hola <strong>{firstName}</strong>, ya está lista la guía para preparar tu{' '}
              <strong>{proc.nombre.charAt(0).toLowerCase() + proc.nombre.slice(1)}</strong>. Será el{' '}
              <strong>{formatDiaFecha(paciente.inicio, true)}</strong>.
            </p>
            <p className="text-base leading-relaxed tabular-nums">
              <strong>Llega a las {formatHora(getArrivalIso(paciente, proc))}.</strong> {tx('Tu cirugía es')}{' '}
              a las {formatHora(paciente.inicio)}.
            </p>

            <div className="rounded-xl bg-[#f5f3fc] border border-[#e2dbf9] p-3.5 space-y-2">
              <p className="text-base font-semibold text-[#171429]">
                Copia este código. Lo necesitas para entrar a tu guía.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="select-all font-mono text-2xl font-bold tracking-wider text-[#5b46d6] tabular-nums">
                  {paciente.codigo_cirugia}
                </p>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label={`${copyState === 'copied' ? 'Código copiado' : 'Copiar código'} ${paciente.codigo_cirugia}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8bfe8] bg-white px-4 text-base font-semibold text-[#5b46d6] hover:bg-[#efebfc] transition-colors"
                >
                  {copyState === 'copied' ? (
                    <Check className="h-4 w-4 shrink-0 text-[#166534]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{copyState === 'copied' ? 'Código copiado' : 'Copiar código'}</span>
                </button>
              </div>
              {copyState === 'manual' && (
                <p role="status" className="text-base text-[#4e4a66]">
                  No pudimos copiarlo. Mantén el dedo sobre el código y elige «Copiar», o anótalo en un papel.
                </p>
              )}
            </div>

            <p className="text-base leading-relaxed text-[#4e4a66]">
              Después abre tu guía y pega el código. Ahí verás qué hacer, a qué hora y qué traer.
            </p>

            <button
              type="button"
              onClick={onOpenGuide}
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-5 py-3 text-base font-semibold text-white shadow-[0_6px_16px_rgba(91,70,214,0.24)] hover:bg-[#4a37ba] transition-colors"
            >
              <span>Abrir mi guía</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-between text-base text-[#667781] pt-1">
              <span>{ESTABLECIMIENTO.telefono_centro}</span>
              <span className="inline-flex items-center gap-1">
                <span>09:00</span>
                <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" aria-hidden="true" />
              </span>
            </div>
          </article>

          <p className="text-base text-center text-[#5f5b6b]">
            Este mensaje es una simulación para mostrar cómo inicia el recorrido del paciente
            desde WhatsApp. No se envía ningún mensaje real.
          </p>
        </div>
      </section>
    </div>
  );
}
