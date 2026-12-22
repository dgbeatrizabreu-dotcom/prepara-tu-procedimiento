import {
  AlertTriangle,
  BellRing,
  ArrowLeft,
  BedDouble,
  BriefcaseMedical,
  Building2,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileSignature,
  FileText,
  HeartPulse,
  Home as HomeIcon,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useState } from 'react';
import {
  CHECKLIST_INGRESO,
  ESTABLECIMIENTO,
  ETAPAS_DIA_CIRUGIA,
  TARJETAS_ADMIN_ALTA,
} from '../data/seed';
import { PacienteDemo, PlanStep, Procedimiento } from '../types';
import {
    aclararMadrugada,
  capitalize,
  formatDesdeLas,
  formatDiaFecha,
  formatFechaHoraCompleta,
  formatHora,
  getDateKey,
  parseLocal,
} from '../utils/dateTime';
import {
  instruccionConHora,
  esMarcable,
  isStepMarkableOnDate,
} from '../utils/engine';
import { abrirEnCalendario, eventoDePaso } from '../utils/ics';
import { ChangedLabel, StepStateLabel } from './StatusText';
import { CorreoEnfermeria, SymptomsCard } from './SymptomsCard';
import { esCirugia, useTerminos } from '../utils/terminos';

const QUE_TRAER_IDS = ['aseo', 'zapatillas', 'medicamentos'];

// Screen 2: Mi plan — guardar en calendario, día actual y fechas con pendientes por realizar
interface PlanScreenProps {
  paciente: PacienteDemo;
  procedimiento: Procedimiento;
  plan: PlanStep[];
  ahora: string;
  onToggleStep: (pasoId: string) => void;
  onOpenStep: (pasoId: string) => void;
  onDownloadAllIcs: () => void;
}


export function PlanScreen({
  paciente,
  procedimiento,
  plan,
  ahora,
  onToggleStep,
  onOpenStep,
  onDownloadAllIcs,
}: PlanScreenProps) {
  const tx = useTerminos();
  const todayKey = getDateKey(ahora);

  // Contar pasos pendientes (no informativos y aún sin marcar) por fecha
  const pendingCountByDate = new Map<string, number>();
  for (const step of plan) {
    if (esMarcable(step) && !step.marca) {
      const dk = getDateKey(step.programado);
      pendingCountByDate.set(dk, (pendingCountByDate.get(dk) ?? 0) + 1);
    }
  }

  // Solo mostrar el día actual y las fechas con pendientes por realizar (sin "Ver todos")
  const visibleDateKeys = Array.from(
    new Set([todayKey, ...Array.from(pendingCountByDate.keys())])
  ).sort();

  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const activeDay = visibleDateKeys.includes(selectedDay) ? selectedDay : todayKey;

  // 1. Pendientes: solo pasos que se marcan, con fecha y hora.
  const filteredPlan = plan.filter(
    (step) => esMarcable(step) && getDateKey(step.programado) === activeDay
  );
  // 2. Recomendaciones: sin fecha ni hora. 3. Importante: llegada (con hora) y acompañante.
  const recomendaciones = plan.filter((s) => s.recordatorio === 'recomendacion');
  // Solo en cirugías: qué traer además de los documentos, que van en Importante.
  const queTraer = esCirugia(procedimiento)
    ? CHECKLIST_INGRESO.filter((item) => QUE_TRAER_IDS.includes(item.id))
    : [];
  const importantes = plan.filter(
    (s) => s.recordatorio === 'recepcion' || s.recordatorio === 'obligatorio'
  );

  const nextPendingDate = Array.from(pendingCountByDate.keys())
    .sort()
    .find((dk) => dk !== activeDay);

  const groups = new Map<string, PlanStep[]>();
  for (const step of filteredPlan) {
    const key = getDateKey(step.programado);
    const list = groups.get(key) ?? [];
    list.push(step);
    groups.set(key, list);
  }
  const dayEntries = Array.from(groups.entries());

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">Mi Guía</h1>
          <p className="text-base text-[#4e4a66]">
            {procedimiento.nombre} · Elige un día para ver qué debes hacer
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadAllIcs}
          className="min-h-[44px] self-start sm:self-auto inline-flex items-center gap-2 rounded-full bg-[#5b46d6] px-5 py-2 text-base font-semibold text-white shadow-[0_6px_16px_rgba(91,70,214,0.22)] hover:bg-[#4a37ba]"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          <span>{tx('Guardar mi cirugía en el calendario')}</span>
        </button>
      </div>

      <h2 className="text-xl font-bold leading-snug text-[#171429] px-1">Pendientes</h2>

      {/* Horizontal Date Scroller — only today and dates with pending actions */}
      <div
        className="flex flex-wrap gap-2 pb-1"
        role="group"
        aria-label="Seleccionar día"
      >
        {visibleDateKeys.map((dk) => {
          const p = parseLocal(`${dk}T00:00`);
          const isToday = dk === todayKey;
          const pendingCount = pendingCountByDate.get(dk) ?? 0;
          const active = activeDay === dk;
          return (
            <button
              key={dk}
              type="button"
              onClick={() => setSelectedDay(dk)}
              aria-pressed={active}
              className={`min-h-[72px] min-w-[72px] shrink-0 rounded-2xl px-3 py-2 flex flex-col items-center justify-center transition-all border tabular-nums ${
                active
                  ? 'bg-[#5b46d6] border-[#5b46d6] text-white shadow-[0_8px_18px_rgba(91,70,214,0.24)]'
                  : 'bg-white border-[#e7e3f4] text-[#171429] hover:bg-[#f1effa]'
              }`}
            >
              <span
                className={`text-base font-semibold ${
                  active ? 'text-white/90' : isToday ? 'text-[#5b46d6]' : 'text-[#6c6885]'
                }`}
              >
                {isToday ? 'Hoy' : capitalize(formatDiaFecha(`${dk}T00:00`, false).split(' ')[0])}
              </span>
              <span className="text-lg font-bold leading-tight">{p.day}</span>
              <span className="sr-only">
                {' '}
                {formatDiaFecha(`${dk}T00:00`, false).split(' ').slice(2).join(' ')}
                {isToday ? `, ${formatDiaFecha(`${dk}T00:00`, false).split(' ')[0]}` : ''}
                {pendingCount > 0 ? ', ' : ', sin pendientes'}
              </span>
              {pendingCount > 0 && (
                <span
                  className={`text-base font-semibold leading-none mt-1 ${
                    active ? 'text-[#c8f36b]' : 'text-[#5b46d6]'
                  }`}
                >
                  {pendingCount} {pendingCount === 1 ? 'pendiente' : 'pendientes'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Day Groups */}
      {dayEntries.length === 0 ? (
        <div className="soft-card rounded-3xl p-6 text-center space-y-3">
          <p className="text-base font-semibold text-[#171429]">
            {activeDay === todayKey
              ? 'Hoy no tienes nada pendiente.'
              : 'Este día no tienes nada pendiente.'}
          </p>
          {nextPendingDate && (
            <button
              type="button"
              onClick={() => setSelectedDay(nextPendingDate)}
              className="min-h-[44px] rounded-full bg-[#efebfc] px-4 py-2 text-base font-semibold text-[#5b46d6] hover:bg-[#e5defa]"
            >
              Ver qué me toca el {formatDiaFecha(`${nextPendingDate}T00:00`, false)}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {dayEntries.map(([dateKey, steps]) => (
            <section key={dateKey} className="space-y-3">
              <h3 className="text-lg font-bold leading-snug text-[#171429] px-1">
                {dateKey === todayKey ? 'Hoy · ' : ''}
                {capitalize(formatDiaFecha(steps[0].programado, true))}
              </h3>
              <div className="soft-card rounded-3xl divide-y divide-[#f1effa] overflow-hidden">
                {steps.map((step) => {
                  const canMark = isStepMarkableOnDate(step, ahora);
                  const marcable = esMarcable(step);
                  const markDisabled = marcable && (Boolean(step.marca) || !canMark);
                  return (
                    <div
                      key={step.paso_id}
                      className="p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {marcable ? (
                          <button
                            type="button"
                            disabled={markDisabled}
                            aria-disabled={markDisabled}
                            onClick={() => {
                              if (!markDisabled) onToggleStep(step.paso_id);
                            }}
                            aria-label={
                              step.marca
                                ? `"${step.titulo}" ya está hecho`
                                : markDisabled
                                ? `"${step.titulo}" disponible para marcar el ${formatDiaFecha(
                                    step.programado,
                                    false
                                  )}`
                                : `Marcar "${step.titulo}" como hecho`
                            }
                            aria-pressed={Boolean(step.marca)}
                            className={`-ml-2 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                              step.marca
                                ? 'cursor-default'
                                : markDisabled
                                ? 'cursor-not-allowed'
                                : 'hover:bg-[#f5f3fc]'
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-md border-[1.75px] transition-colors ${
                                step.marca
                                  ? 'border-[#166534] bg-[#166534] text-white'
                                  : markDisabled
                                  ? 'border-[#ddd6f2] bg-[#f7f6fc] text-transparent'
                                  : 'border-[#b9afe0] bg-white text-transparent'
                              }`}
                              aria-hidden="true"
                            >
                              <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                            </span>
                          </button>
                        ) : (
                          <div
                            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f1effa] text-[#5b46d6]"
                            aria-hidden="true"
                          >
                            {step.recordatorio ? <BellRing className="h-4 w-4" /> : <CalendarPlus className="h-4 w-4" />}
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenStep(step.paso_id)}
                            className="text-left block group"
                          >
                            <h4 className="text-xl font-bold leading-snug text-[#171429] group-hover:text-[#5b46d6] group-hover:underline">
                              {step.titulo}
                            </h4>
                          </button>

                          {instruccionConHora(step) === step.texto_simple && (
                            <p className="text-lg font-semibold leading-snug text-[#4a37ba] tabular-nums">
                              {step.fin
                                ? `${formatDesdeLas(step.programado)} ${formatDesdeLas(step.fin).replace('Desde', 'hasta')}`
                                : step.tipo === 'no hacer'
                                ? formatDesdeLas(step.programado)
                                : `A las ${formatHora(step.programado)}`}
                            </p>
                          )}
                          <p className="text-lg text-[#171429] leading-relaxed tabular-nums">
                            {instruccionConHora(step)}
                          </p>
                          {!step.fin && aclararMadrugada(step.programado) && (
                            <p className="text-base text-[#4e4a66] leading-relaxed">
                              {aclararMadrugada(step.programado)}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1">
                            <StepStateLabel estado={step.estado} recordatorio={step.recordatorio} />
                            {step.cambio && <ChangedLabel />}
                          </div>
                          {step.marca && (
                            <p className="text-base text-[#4e4a66]">
                              {step.marca.marcado_por_rol === 'paciente'
                                ? 'Lo marcaste tú'
                                : `Lo marcó ${step.marca.marcado_por}`}
                            </p>
                          )}

                          {markDisabled && !step.marca && (
                            <p className="text-base font-medium text-[#6c6885]">
                              Podrás marcarlo como hecho el {formatDiaFecha(step.programado, false)}
                            </p>
                          )}

                          {step.cambio && (
                            <p className="text-base text-[#9a3412] tabular-nums">
                              Antes: {formatFechaHoraCompleta(step.cambio.antes_inicio, false)} → Ahora:{' '}
                              {formatFechaHoraCompleta(step.programado, false)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-start">
                        <button
                          type="button"
                          onClick={() => {
                            abrirEnCalendario(eventoDePaso(step, procedimiento));
                          }}
                          aria-label={`Agregar "${step.titulo}" al calendario`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#f5f3fc] text-[#5b46d6] hover:bg-[#efebfc]"
                        >
                          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenStep(step.paso_id)}
                          className="min-h-[44px] inline-flex items-center gap-1 rounded-full bg-[#f5f3fc] px-3.5 text-base font-semibold text-[#5b46d6] hover:bg-[#efebfc]"
                        >
                          <span>Ver más</span>
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {(recomendaciones.length > 0 || queTraer.length > 0) && (
        <section aria-labelledby="recomendaciones-heading" className="space-y-3">
          <div className="px-1 space-y-0.5">
            <h2 id="recomendaciones-heading" className="text-xl font-bold leading-snug text-[#171429]">
              Recomendaciones
            </h2>
            <p className="text-base text-[#4e4a66]">{tx('Te ayudan a llegar bien a tu cirugía. No necesitas marcarlas.')}</p>
          </div>
          <ul className="soft-card rounded-3xl divide-y divide-[#f1effa] overflow-hidden">
            {recomendaciones.map((step) => (
              <li key={step.paso_id} className="p-4 sm:p-5 flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f1effa] text-[#5b46d6]"
                  aria-hidden="true"
                >
                  <BellRing className="h-4 w-4" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-lg font-semibold leading-snug text-[#171429]">{step.titulo}</h3>
                  <p className="text-lg text-[#4e4a66] leading-relaxed">{step.texto_simple}</p>
                </div>
              </li>
            ))}
            {queTraer.length > 0 && (
              <li className="p-4 sm:p-5 flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f1effa] text-[#5b46d6]"
                  aria-hidden="true"
                >
                  <BriefcaseMedical className="h-4 w-4" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-lg font-semibold leading-snug text-[#171429]">Qué traer</h3>
                  <ul className="list-disc space-y-1 pl-5 text-lg text-[#4e4a66] leading-relaxed marker:text-[#5b46d6]">
                    {queTraer.map((item) => (
                      <li key={item.id}>{item.titulo}</li>
                    ))}
                  </ul>
                </div>
              </li>
            )}
          </ul>
        </section>
      )}

      {importantes.length > 0 && (
        <section aria-labelledby="importante-heading" className="space-y-3">
          <div className="px-1 space-y-0.5">
            <h2 id="importante-heading" className="text-xl font-bold leading-snug text-[#171429]">
              Importante
            </h2>
            <p className="text-base text-[#4e4a66]">{tx('Es obligatorio para tu cirugía. No necesitas marcarlo.')}</p>
          </div>
          <ul className="rounded-3xl border border-[#fecaca] bg-[#fff7f7] divide-y divide-[#fde2e2] overflow-hidden">
            {importantes.map((step) => (
              <li key={step.paso_id} className="p-4 sm:p-5 flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fee2e2] text-[#991b1b]"
                  aria-hidden="true"
                >
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-lg font-semibold leading-snug text-[#171429]">{step.titulo}</h3>
                  {step.recordatorio === 'recepcion' && (
                    <p className="text-base font-bold text-[#991b1b] tabular-nums">
                      {capitalize(formatFechaHoraCompleta(step.programado, false))}
                    </p>
                  )}
                  {step.recordatorio === 'obligatorio' && (
                    <p className="text-base font-bold text-[#991b1b]">Obligatorio</p>
                  )}
                  <p className="text-lg text-[#4e4a66] leading-relaxed">{step.texto_simple}</p>
                </div>
                {step.recordatorio === 'recepcion' && (
                  <button
                    type="button"
                    onClick={() => abrirEnCalendario(eventoDePaso(step, procedimiento))}
                    aria-label={`Agregar "${step.titulo}" al calendario`}
                    className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full bg-white text-[#5b46d6] hover:bg-[#efebfc]"
                  >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// Screen 2.3: A su ingreso, usted debe traer + Signos de infección + Contacto enfermera
interface ChecklistScreenProps {
  paciente: PacienteDemo;
  onToggleItem: (itemId: string) => void;
  onBack: () => void;
  onOpenSurgeryDay?: () => void;
}

export function ChecklistScreen({
  paciente,
  onToggleItem,
  onBack,
  onOpenSurgeryDay,
}: ChecklistScreenProps) {
  const tx = useTerminos();
  const checkedSet = new Set(paciente.checklist_ingreso);
  const doneCount = CHECKLIST_INGRESO.filter((i) => checkedSet.has(i.id)).length;
  const allDone = doneCount === CHECKLIST_INGRESO.length;

  return (
    <div className="max-w-3xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white border border-[#e7e3f4] px-4 text-base font-semibold text-[#5b46d6] hover:bg-[#f1effa]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver</span>
      </button>

      <div className="space-y-2">
        <p className="text-base font-semibold text-[#5b46d6]">
          {tx('Para el día de tu cirugía')}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
          Qué debes traer
        </h1>
        <p className="text-base text-[#4e4a66]">
          Marca cada cosa cuando ya esté en tu bolso.
        </p>
      </div>

      {allDone && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-3xl border border-[#a7f3d0] bg-[#ecfdf5] p-4 flex items-center gap-3 text-[#166534]"
        >
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          <p className="text-lg font-semibold leading-snug">¡Muy bien! Ya tienes todo listo.</p>
        </div>
      )}

      <div className="soft-card rounded-3xl divide-y divide-[#f1effa] overflow-hidden">
        {CHECKLIST_INGRESO.map((item) => {
          const checked = checkedSet.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => onToggleItem(item.id)}
              className="w-full p-4 sm:p-5 text-left flex items-start gap-4 hover:bg-[#faf9fe] transition-colors min-h-[64px]"
            >
              <span
                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-[1.75px] transition-colors ${
                  checked
                    ? 'border-[#166534] bg-[#166534] text-white'
                    : 'border-[#b9afe0] bg-white text-transparent'
                }`}
                aria-hidden="true"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
              </span>
              <span className="min-w-0 flex-1 space-y-1">
                <span
                  className={`block text-lg font-semibold ${
                    checked ? 'text-[#166534]' : 'text-[#171429]'
                  }`}
                >
                  {item.titulo}
                </span>
                <span className="block text-base text-[#4e4a66]">
                  {tx(item.detalle)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-base font-medium text-[#4e4a66] tabular-nums px-1">
        {doneCount} de {CHECKLIST_INGRESO.length} elementos listos.
      </p>

      {/* Signos de infección + contacto enfermera exacto */}
      <SymptomsCard />

      {onOpenSurgeryDay && (
        <button
          type="button"
          onClick={onOpenSurgeryDay}
          className="w-full soft-violet-hero rounded-3xl p-5 text-left text-white flex items-center justify-between gap-4 hover:brightness-105 transition-all"
        >
          <div>
            <p className="text-base font-medium text-white/85">También puedes ver</p>
            <p className="text-lg font-semibold leading-snug">
              {tx('Qué pasará el día de tu cirugía')}
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}

// Screen 4: Ayuda
export function HelpScreen() {
  const tx = useTerminos();
  return (
    <div className="max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">Información</h1>
        <p className="text-base text-[#4e4a66]">
          A quién llamar, dónde llegar y cuándo avisarnos.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="soft-card rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2">
            <Phone className="h-5 w-5 text-[#5b46d6]" aria-hidden="true" />
            <span>Habla con enfermería</span>
          </h2>
          <p className="text-base text-[#4e4a66]">
            ¿Tienes alguna duda? Llámanos, estamos para ayudarte.
          </p>
          <p className="font-mono text-2xl font-bold text-[#5b46d6] tabular-nums">
                        {ESTABLECIMIENTO.telefono_centro}
          </p>
          <p className="text-base text-[#4e4a66]">{ESTABLECIMIENTO.horario_enfermeria}</p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href={ESTABLECIMIENTO.telefono_href}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#4a37ba]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Llamar</span>
            </a>
            <a
              href={ESTABLECIMIENTO.correo_enfermeria_href}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#c8bfe8] bg-white px-4 py-2.5 text-base font-semibold text-[#171429] hover:bg-[#f7f6fc]"
            >
              <Mail className="h-4 w-4 text-[#5b46d6]" aria-hidden="true" />
              <CorreoEnfermeria />
            </a>
          </div>
        </section>

        <section className="soft-card rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#5b46d6]" aria-hidden="true" />
            <span>Dónde llegar</span>
          </h2>
          <p className="text-base font-bold text-[#171429]">{ESTABLECIMIENTO.nombre}</p>
          <p className="text-base text-[#4e4a66]">
            {ESTABLECIMIENTO.recepcion}{tx('. La sala de cirugía está en el ')}{ESTABLECIMIENTO.piso_pabellon}.
          </p>
          <p className="text-base text-[#4e4a66]">{tx(ESTABLECIMIENTO.como_llegar)}</p>
          <div className="pt-1">
            <a
              href={ESTABLECIMIENTO.telefono_control_href}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#efebfc] px-4 text-base font-semibold text-[#5b46d6] hover:bg-[#e2dbf9]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">
                Pedir hora para tu control: {ESTABLECIMIENTO.telefono_control}
              </span>
            </a>
          </div>
        </section>
      </div>

      <SymptomsCard />


    </div>
  );
}

// Screen 4.4: Pantalla visual "A modo de información adicional"
const ETAPA_ICONS = {
  llegada: Building2,
  consentimiento: FileSignature,
  pabellon: Stethoscope,
  recuperacion: HeartPulse,
  pieza: BedDouble,
  alta: HomeIcon,
};

const ADMIN_ICONS: Record<string, typeof FileText> = {
  licencia: FileText,
  seguro: ShieldCheck,
  cobros: CreditCard,
};

export function SurgeryDayScreen({ onBack }: { onBack: () => void }) {
  const tx = useTerminos();
  return (
    <div className="max-w-4xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white border border-[#e7e3f4] px-4 text-base font-semibold text-[#5b46d6] hover:bg-[#f1effa]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver</span>
      </button>

      {/* Hero banner */}
      <section className="soft-violet-hero rounded-3xl p-6 sm:p-8 text-white space-y-2">
        <p className="text-base font-medium text-white/85">
          Para tu tranquilidad</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
          {tx('Qué pasará el día de tu cirugía y al alta')}
        </h1>
        <p className="text-base leading-relaxed text-white/90 max-w-2xl">
          Paso a paso desde tu llegada a {ESTABLECIMIENTO.nombre} para que tú y tu acompañante lleguen tranquilos e informados.
        </p>
      </section>

      {/* Visual Step-by-Step Vertical Timeline */}
      <ol className="relative space-y-4">
        {ETAPAS_DIA_CIRUGIA.map((etapa, index) => {
          const Icon = ETAPA_ICONS[etapa.icono];
          const isLast = index === ETAPAS_DIA_CIRUGIA.length - 1;
          return (
            <li key={etapa.orden} className="relative flex gap-4 sm:gap-5">
              {/* Timeline node & hairline connector */}
              <div className="flex flex-col items-center shrink-0">
                <div
                  className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl shadow-sm ${
                    etapa.orden === 3
                      ? 'bg-[#5b46d6] text-white'
                      : 'bg-white border border-[#ddd4f7] text-[#5b46d6]'
                  }`}
                  aria-hidden="true"
                >
                  <Icon className="h-6 w-6" />
                </div>
                {!isLast && (
                  <div
                    className="mt-2 w-0.5 flex-1 bg-gradient-to-b from-[#cfc6f5] to-[#e7e3f4] min-h-[20px]"
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* Card content */}
              <div className="soft-card rounded-3xl p-5 flex-1 min-w-0 space-y-2 mb-1">
                <p className="text-base font-semibold text-[#5b46d6] tabular-nums">
                  Paso {etapa.orden} de {ETAPAS_DIA_CIRUGIA.length}
                </p>
                <h2 className="text-xl font-bold leading-snug text-[#171429]">{etapa.titulo}</h2>
                <p className="text-lg leading-relaxed text-[#4e4a66]">
                  {tx(etapa.descripcion)}
                </p>

                {etapa.orden === 6 && (
                  <div className="pt-2">
                    <a
                      href={ESTABLECIMIENTO.telefono_control_href}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#4a37ba]"
                    >
                      <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">
                        Agendar control al {ESTABLECIMIENTO.telefono_control}
                      </span>
                    </a>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* 3 Visual Cards: Licencia médica, Documentos de seguro, Cobros y honorarios */}
      <section className="space-y-3 pt-2">
        <h2 className="text-xl font-bold leading-snug text-[#171429] px-1">
          {tx('Trámites después de tu cirugía')}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {TARJETAS_ADMIN_ALTA.map((card) => {
            const Icon = ADMIN_ICONS[card.id] ?? FileText;
            return (
              <div
                key={card.id}
                className="soft-card rounded-3xl p-5 flex flex-col gap-3"
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#efebfc] text-[#5b46d6]"
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold leading-snug text-[#171429]">{card.titulo}</h3>
                <p className="text-base leading-relaxed text-[#4e4a66]">
                  {tx(card.detalle)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Direct nurse contact strip */}
      <section className="soft-lavender-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold leading-snug text-[#171429]">
            ¿Tienes alguna duda?
          </h2>
          <p className="text-base text-[#4e4a66]">
            Llama o escribe a enfermería. Estamos para ayudarte.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <a
            href={ESTABLECIMIENTO.telefono_href}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-4 py-2 text-base font-semibold text-[#5b46d6] shadow-sm hover:bg-[#f7f6fc]"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{ESTABLECIMIENTO.telefono_centro}</span>
          </a>
          <a
            href={ESTABLECIMIENTO.correo_enfermeria_href}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-4 py-2 text-base font-semibold text-[#171429] shadow-sm hover:bg-[#f7f6fc]"
          >
            <Mail className="h-4 w-4 shrink-0 text-[#5b46d6]" aria-hidden="true" />
            <CorreoEnfermeria />
          </a>
        </div>
      </section>
    </div>
  );
}
