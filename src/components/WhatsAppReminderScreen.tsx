import { BellRing, CheckCheck } from 'lucide-react';
import { ESTABLECIMIENTO } from '../data/seed';
import { PacienteDemo } from '../types';
import { addHours, formatDiaFecha, formatHora } from '../utils/dateTime';
import { getProcedimiento } from '../utils/engine';
import { useTerminos } from '../utils/terminos';

interface WhatsAppReminderScreenProps {
  paciente: PacienteDemo;
  ahora: string;
}

// Recordatorio automático por WhatsApp (simulado). Solo informa: no pide ninguna acción.
// Todas las horas salen del plan de la paciente (R1), no están escritas a mano.
export function WhatsAppReminderScreen({ paciente, ahora }: WhatsAppReminderScreenProps) {
  const tx = useTerminos();
  const proc = getProcedimiento(paciente.procedimiento_id);
  const nombre = paciente.nombre_display.replace(/\s*\(fictici[ao]\)/i, '').trim();

  // El aviso llega justo cuando empieza el ayuno (hora de la última comida, R1).
  const ayuno = proc.pasos.find((x) => x.paso_id === 'S4');
  const horasAyuno = ayuno ? Math.abs(ayuno.desfase_horas) : 8;
  const envioIso = ayuno ? addHours(paciente.inicio, ayuno.desfase_horas) : ahora;

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <section
        aria-label="Recordatorio automático recibido por WhatsApp"
        className="rounded-3xl overflow-hidden border border-[#d6d3e5] bg-[#efeae2] shadow-[0_12px_36px_rgba(23,20,41,0.12)]"
      >
        <div className="bg-[#075e54] px-4 py-3.5 text-white flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20"
            aria-hidden="true"
          >
            <BellRing className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-tight break-words">
              {ESTABLECIMIENTO.nombre}
            </h1>
            <p className="text-base text-white/85">Cuenta oficial · Demo simulada</p>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex justify-center">
            <span className="rounded-lg bg-white/85 px-3 py-1 text-base font-medium text-[#4e4a66]">
              Recordatorio automático · {formatDiaFecha(envioIso, false)}
            </span>
          </div>

          <article className="max-w-[94%] rounded-2xl rounded-tl-sm bg-white p-4 sm:p-5 shadow-sm space-y-3 text-[#111b21]">
            <p className="text-base font-bold leading-relaxed">
              {nombre.split(' ')[0]}{tx(', ya empieza tu ayuno para la cirugía')}
            </p>
            <p className="text-base leading-relaxed">
              Son <strong>{horasAyuno} horas de ayuno</strong>. Desde ahora no comas ni tomes líquidos,
              salvo agua en poca cantidad.
            </p>
            <p className="text-base leading-relaxed">
              <strong>Importante:</strong> si comes después de esta hora, quizás tengamos que cambiar la{' '}
              {tx('fecha de tu cirugía. Lo hacemos para cuidarte.')}
            </p>
            <p className="text-base leading-relaxed">
              ¿Tienes dudas? Llámanos al {ESTABLECIMIENTO.telefono_centro}. Atendemos de{' '}
              {ESTABLECIMIENTO.horario_enfermeria.toLowerCase()}.
            </p>

            <div className="flex items-center justify-between text-base text-[#667781] pt-1">
              <span>No necesitas responder este mensaje</span>
              <span className="inline-flex items-center gap-1">
                <span className="tabular-nums">{formatHora(envioIso)}</span>
                <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" aria-hidden="true" />
              </span>
            </div>
          </article>

          <p className="text-base text-center text-[#5f5b6b]">
            {tx('Simulación de una notificación automática: llega sola antes de la cirugía y')}{' '}
            no requiere ninguna acción. No se envía ningún mensaje real.
          </p>
        </div>
      </section>
    </div>
  );
}
