import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { PlanStep, TipoRecordatorio } from '../types';

const RECORDATORIO_LABEL: Record<TipoRecordatorio, string> = {
  recomendacion: 'Recomendación',
  obligatorio: 'Obligatorio',
  recepcion: 'Se confirma al llegar',
};

export function StepStateLabel({
  estado,
  recordatorio,
}: {
  estado: PlanStep['estado'];
  recordatorio?: TipoRecordatorio;
}) {
  switch (estado) {
    case 'recordatorio':
      return (
        <span
          className={`inline-flex items-center gap-1.5 text-base font-semibold ${
            recordatorio === 'obligatorio' ? 'text-[#991b1b]' : 'text-[#4e4a66]'
          }`}
        >
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{recordatorio ? RECORDATORIO_LABEL[recordatorio] : 'Recordatorio'}</span>
        </span>
      );
    case 'hecho':
      return (
        <span className="inline-flex items-center gap-1.5 text-base font-semibold text-[#166534]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Hecho</span>
        </span>
      );
    case 'vencido':
      return (
        <span className="inline-flex items-center gap-1.5 text-base font-semibold text-[#991b1b]">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Atrasado</span>
        </span>
      );
    case 'en_curso':
      return (
        <span className="inline-flex items-center gap-1.5 text-base font-semibold text-[#5b46d6]">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>En curso</span>
        </span>
      );
    case 'informativo':
      return (
        <span className="inline-flex items-center gap-1.5 text-base font-medium text-[#4e4a66]">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Para después</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-base font-medium text-[#4e4a66]">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Pendiente</span>
        </span>
      );
  }
}

export function CriticalLabel() {
  return (
    <span className="inline-flex items-center gap-1 text-base font-semibold text-[#991b1b]">
      <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Importante</span>
    </span>
  );
}

export function ChangedLabel() {
  return (
    <span className="inline-flex items-center gap-1 text-base font-semibold text-[#9a3412]">
      <ArrowRightLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Cambió</span>
    </span>
  );
}
