import { useEffect, useRef, useState } from 'react';
import { BellRing, Check, MessageCircle, X } from 'lucide-react';
import { nombreVisible } from '../data/seed';
import { ActiveRole, AppState } from '../types';
import { formatFechaHoraCorta } from '../utils/dateTime';

/** A dónde se puede ir desde el panel: un mensaje o una vista. */
export type DestinoDemo = 'whatsapp-entry' | 'whatsapp-reminder' | ActiveRole;

interface DemoControlDrawerProps {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onApply: (destino: DestinoDemo, pacienteId: string) => void;
}

const ROLES: Array<{ id: ActiveRole; label: string; hint: string }> = [
  { id: 'paciente', label: 'Paciente', hint: 'Guía completa' },
  { id: 'acompanante', label: 'Acompañante', hint: 'Solo lectura' },
  { id: 'enfermeria', label: 'Enfermería', hint: 'Seguimiento' },
];

const NOMBRE_DESTINO: Partial<Record<DestinoDemo, string>> = {
  'whatsapp-entry': 'Mensaje inicial',
  'whatsapp-reminder': 'Recordatorio automático',
  paciente: 'Vista Paciente',
  acompanante: 'Vista Acompañante',
  enfermeria: 'Vista Enfermería',
};

function destinoActual(state: AppState): DestinoDemo {
  if (state.route === 'whatsapp-entry' || state.route === 'whatsapp-reminder') return state.route;
  return NOMBRE_DESTINO[state.activeRole] ? state.activeRole : 'paciente';
}

export function DemoControlDrawer({ open, ...props }: DemoControlDrawerProps) {
  // Al abrirse parte siempre de lo que está en pantalla; cerrar descarta lo elegido.
  return open ? <PanelDemo {...props} /> : null;
}

// Panel de la demo: fuera del producto, por eso usa solo negro, blanco y grises.
// Elegir no cambia nada todavía: se aplica con el botón fijo de abajo.
function PanelDemo({ state, onClose, onApply }: Omit<DemoControlDrawerProps, 'open'>) {
  const [destino, setDestino] = useState<DestinoDemo>(() => destinoActual(state));
  const [pacienteId, setPacienteId] = useState(state.activePacienteId);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => panelRef.current?.focus(), []);

  const paciente = state.pacientes.find((p) => p.paciente_id === pacienteId);
  // Enfermería muestra a todos sus pacientes: no hace falta elegir uno.
  const eligePaciente = destino !== 'enfermeria';
  const resumen =
    !eligePaciente || !paciente
      ? NOMBRE_DESTINO[destino]
      : `${NOMBRE_DESTINO[destino]} · ${nombreVisible(paciente.nombre_display)}`;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-drawer-title"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="flex w-full max-w-xl max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[#d4d4d4] bg-white shadow-xl text-[#111111] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#e5e5e5] pb-4">
          <div>
            <h2 id="demo-drawer-title" className="text-xl font-bold">
              Panel de demo
            </h2>
            <p className="mt-2 text-sm text-[#404040]">
              Acá encontrarás todos los posibles casos de uso del producto digital con las vistas
              de:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#404040]">
              <li>Cómo llega el mensaje inicial</li>
              <li>Cómo llega una notificación de recordatorio automático</li>
              <li>Vista Paciente - Acompañante - Enfermería</li>
            </ul>
            <p className="mt-2 text-sm text-[#404040]">
              Y los 3 tipos de pacientes planteados en el desafío.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de demo"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#525252] hover:bg-[#f5f5f5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          <section>
            <h3 className="text-sm font-semibold">Mensajes de WhatsApp</h3>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDestino('whatsapp-entry')}
                aria-pressed={destino === 'whatsapp-entry'}
                className={`min-h-[52px] flex items-start gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                  destino === 'whatsapp-entry'
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#d4d4d4] bg-white hover:bg-[#f5f5f5]'
                }`}
              >
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">Mensaje inicial</span>
                  <span className={`block text-xs ${destino === 'whatsapp-entry' ? 'text-[#d4d4d4]' : 'text-[#737373]'}`}>
                    Código y enlace a la guía
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDestino('whatsapp-reminder')}
                aria-pressed={destino === 'whatsapp-reminder'}
                className={`min-h-[52px] flex items-start gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                  destino === 'whatsapp-reminder'
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#d4d4d4] bg-white hover:bg-[#f5f5f5]'
                }`}
              >
                <BellRing className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">Recordatorio automático</span>
                  <span className={`block text-xs ${destino === 'whatsapp-reminder' ? 'text-[#d4d4d4]' : 'text-[#737373]'}`}>
                    Aviso antes de la cirugía, sin acciones
                  </span>
                </span>
              </button>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold">Vistas</h3>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ROLES.map((r) => {
                const active = destino === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setDestino(r.id)}
                    aria-pressed={active}
                    className={`min-h-[52px] rounded-2xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#d4d4d4] bg-white hover:bg-[#f5f5f5]'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{r.label}</span>
                    <span className={`block text-xs ${active ? 'text-[#d4d4d4]' : 'text-[#737373]'}`}>
                      {r.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold">Pacientes del desafío</h3>
            {eligePaciente ? (
            <div className="mt-2 grid grid-cols-1 gap-2">
              {state.pacientes.map((p) => {
                const selected = p.paciente_id === pacienteId;
                return (
                  <button
                    key={p.paciente_id}
                    type="button"
                    onClick={() => setPacienteId(p.paciente_id)}
                    aria-pressed={selected}
                    className={`min-h-[48px] flex items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left transition-colors ${
                      selected
                        ? 'border-[#111111] bg-[#f5f5f5]'
                        : 'border-[#e5e5e5] bg-white hover:bg-[#fafafa]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold break-words">
                        {p.paciente_id} · {p.nombre_display}
                      </span>
                      <span className="block text-xs text-[#525252] font-mono tabular-nums">
                        {p.codigo_cirugia} · {formatFechaHoraCorta(p.inicio)}
                      </span>
                    </span>
                    {selected && (
                      <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
            ) : (
              <p className="mt-2 text-sm text-[#404040]">
                No necesitas elegir uno: Enfermería ve a todos sus pacientes.
              </p>
            )}
          </section>
        </div>
        </div>

        <div className="shrink-0 border-t border-[#d4d4d4] bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <p className="text-sm text-[#404040]" role="status">
            Vas a ver: <strong className="font-semibold text-[#111111]">{resumen}</strong>
          </p>
          <button
            type="button"
            onClick={() => onApply(destino, eligePaciente ? pacienteId : state.activePacienteId)}
            className="mt-2 min-h-[52px] w-full rounded-full bg-[#111111] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#333333] focus-visible:outline-[#111111]"
          >
            Aplicar
          </button>
        </div>
      </div>
    </div>
  );
}
