import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  Info,
  MapPin,
  Phone,
  Share2,
  Stethoscope,
  Undo2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { ESTABLECIMIENTO, GLOSARIO } from '../data/seed';
import { ActiveRole, FontScale, PacienteDemo, PlanStep, Procedimiento, ScreenRoute } from '../types';
import {
    aclararMadrugada,
  capitalize,
  diffCalendarDays,
  formatCountdownText,
  formatDiaFecha,
  formatDesdeLas,
  formatFechaHoraCompleta,
  formatFechaHoraCorta,
  formatHora,
  getDateKey,
  getDatePartsLabel,
} from '../utils/dateTime';
import {
  formatDesfaseTexto,
  getArrivalIso,
  getPendientes,
  instruccionConHora,
  esMarcable,
  isStepMarkableOnDate,
} from '../utils/engine';
import { abrirEnCalendario, eventoDePaso } from '../utils/ics';
import { FlujoHeader, FlujoInfo, FlujoSiguiente } from './FlujoPendientes';
import { ChangedLabel, CriticalLabel, StepStateLabel } from './StatusText';
import { esCirugia, useTerminos } from '../utils/terminos';

interface HomeScreenProps {
  paciente: PacienteDemo;
  procedimiento: Procedimiento;
  plan: PlanStep[];
  ahora: string;
  activeRole: ActiveRole;
  fontScale: FontScale;
  /** Abre el recorrido con todos los pendientes, uno tras otro. */
  onAbrirPendientes: () => void;
  onNavigate: (route: ScreenRoute) => void;
}

export function HomeScreen({
  paciente,
  procedimiento,
  plan,
  ahora,
  activeRole,
  fontScale,
  onAbrirPendientes,
  onNavigate,
}: HomeScreenProps) {
  const tx = useTerminos();
  const [linkCopied, setLinkCopied] = useState(false);

  const shareLink = `https://prepara-tu-procedimiento.cl/inv/${
    paciente.invitacion_pendiente?.token ?? paciente.codigo_cirugia
  }`;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
    } catch {
      // Clipboard fallback ignored cleanly in restricted iframes
    }
    setLinkCopied(true);
    
  };

  const countdown = formatCountdownText(ahora, paciente.inicio);
  const diasParaCirugia = diffCalendarDays(ahora, paciente.inicio);
  const esDiaCirugia = diasParaCirugia === 0;

  const pendientes = getPendientes(paciente, plan);
  const [siguiente, ...despues] = pendientes;
  const arrivalIso = getArrivalIso(paciente, procedimiento);
  const changedCount = plan.filter((s) => s.cambio && !s.informativo).length;
  const pasosAccionables = plan.filter(esMarcable);
  // Los datos del acompañante (RUN y teléfono) son un pendiente más hasta que se completan.
  const faltaAcompanante = !paciente.familiar_que_ayuda;
  const totalPasos = pasosAccionables.length + 1;
  const pasosListos =
    pasosAccionables.filter((s) => s.marca).length + (faltaAcompanante ? 0 : 1);
  const avancePct = totalPasos ? Math.round((pasosListos / totalPasos) * 100) : 0;

  const fullNameClean = paciente.nombre_display
    .replace(/\s*\(fictici[ao]\)/i, '')
    .trim();
  const initial = fullNameClean.charAt(0).toUpperCase();

  const surgeryParts = getDatePartsLabel(paciente.inicio);
  const todayParts = getDatePartsLabel(ahora);
  const isTimeOnlyChange = Boolean(
    paciente.cambio_fecha &&
      getDateKey(paciente.cambio_fecha.inicio_anterior) ===
        getDateKey(paciente.cambio_fecha.inicio_nuevo)
  );

  // Dynamic countdown ring geometry (fills as surgery day approaches)
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const clampedDays = Math.max(0, Math.min(45, countdown.dias));
  const arcRatio =
    countdown.dias <= 0 ? 1 : Math.max(0.28, 1 - (clampedDays / 45) * 0.62);
  const arcLength = ringCircumference * arcRatio;

  const ringTopText =
    countdown.dias > 1
      ? 'Faltan'
      : countdown.dias === 1
      ? 'Falta'
      : countdown.dias === 0
      ? 'Es'
      : 'Pasó';
  const ringMainText = countdown.dias === 0 ? 'Hoy' : String(Math.abs(countdown.dias));
  const ringBottomText =
    countdown.dias === 0
      ? esCirugia(procedimiento)
        ? 'tu cirugía'
        : ''
      : Math.abs(countdown.dias) === 1
      ? 'día'
      : 'días';

  const isEnlarged = fontScale >= 125;

  return (
    <div className="bg-white">
      {/* Top Soft Lavender Hero Band — matches attached mockup colors & spacing */}
      <div className="relative overflow-x-clip">
        {/* Soft lavender backdrop ending behind cards so lower edges drop cleanly into pure white */}
        <div
          className={`absolute inset-x-0 top-0 bg-[#ece6ff] rounded-b-[28px] ${
            isEnlarged ? 'bottom-[72px]' : 'bottom-[52px]'
          }`}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-2xl px-4 sm:px-6 pt-6 sm:pt-8 space-y-5 sm:space-y-6">
          {/* Header: Violet circular avatar + Greeting + Full Name + Subtitle */}
          <section className="flex flex-wrap items-center gap-3.5 text-[#171429]">
            <div
              className="flex h-12 w-12 sm:h-[52px] sm:w-[52px] shrink-0 items-center justify-center rounded-full bg-[#6147e1] text-xl font-bold text-white shadow-sm"
              aria-hidden="true"
            >
              {initial}
            </div>
            <div className="min-w-0 flex-1 basis-[12rem]">
              <p className="text-base font-medium text-[#2d2942] leading-snug">
                {activeRole === 'familiar' && paciente.familiar_que_ayuda
                  ? `Hola, ${paciente.familiar_que_ayuda.nombre}. Esta es la guía de`
                  : 'Buenos días'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
                {fullNameClean}
              </h1>
              <p className="text-base font-normal text-[#2d2942] leading-snug">
                Te ayudamos a prepararte, paso a paso
              </p>
            </div>
          </section>

          {isEnlarged ? (
            /* Enlarged 125% layout: Full-width surgery date card + 2-column Hoy & Days Remaining below */
            <section
              aria-label={tx('Fecha de cirugía y días restantes')}
              className="space-y-3.5"
            >
              {/* Elongated Full-Width Main Surgery Date Card */}
              <div className="relative z-10 w-full rounded-[24px] border border-[#dfd4fa] bg-white p-5 sm:p-6 shadow-[0_6px_20px_rgba(97,71,225,0.05)] space-y-3">
                <h2 className="text-base sm:text-lg font-semibold leading-snug text-[#171429]">
                  {procedimiento.nombre}
                </h2>

                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 tabular-nums">
                  <div>
                    <p className="text-[32px] sm:text-[40px] font-bold leading-none tracking-tight text-[#6047df]">
                      {surgeryParts.diaSemana} {surgeryParts.dia}
                    </p>
                    <p className="mt-1 text-base font-medium text-[#4e4a66] leading-snug">
                      {surgeryParts.mes} {surgeryParts.anio}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#171429]">
                      <span className="block text-base font-semibold leading-snug">Llega a las</span>
                      <span className="block text-[32px] sm:text-[40px] font-bold leading-none tracking-tight">
                        {formatHora(arrivalIso)}
                      </span>
                    </p>
                    <p className="mt-1.5 text-base font-medium text-[#4e4a66] leading-snug">
                      {tx('Cirugía a las ')}{surgeryParts.hora}
                    </p>
                    {paciente.cambio_fecha && (
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#fdba74] bg-[#fff7ed] px-2.5 py-0.5 text-base font-semibold text-[#9a3412]">
                        <ArrowRightLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{isTimeOnlyChange ? 'Cambió de hora' : 'Cambió de fecha'}</span>
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-base font-medium text-[#4e4a66] leading-snug tabular-nums">
                  {tx('Código de cirugía: ')}<span className="font-mono whitespace-nowrap">{paciente.codigo_cirugia}</span>
                </p>
              </div>

              {/* Two Equal Columns Below: Hoy + Días restantes */}
              <div className={`relative z-10 grid gap-3.5 items-stretch ${fontScale >= 150 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {/* Column 1: Hoy */}
                <div className="rounded-[24px] border border-[#dfd4fa] bg-white p-4 flex flex-col items-center justify-center text-center gap-1 shadow-[0_6px_20px_rgba(97,71,225,0.05)] tabular-nums">
                  <span className="text-base font-semibold text-[#6147e1] leading-none">Hoy</span>
                  <p className="mt-1.5 text-lg font-bold text-[#171429] leading-tight">
                    {todayParts.diaSemana} {todayParts.dia}
                  </p>
                  <p className="text-base font-medium text-[#4e4a66] leading-snug">
                    {todayParts.mes} {todayParts.anio}
                  </p>
                </div>

                {/* Column 2: Countdown Ring */}
                <div className="rounded-[24px] border border-[#dfd4fa] bg-white p-3.5 flex items-center justify-center shadow-[0_6px_20px_rgba(97,71,225,0.05)]">
                  <div className="relative flex h-[7.25rem] w-[7.25rem] shrink-0 items-center justify-center">
                    <svg
                      viewBox="0 0 120 120"
                      shapeRendering="geometricPrecision"
                      className="block absolute inset-0 h-full w-full"
                      aria-hidden="true"
                    >
                      <circle cx="60" cy="60" r="48" fill="#6147e1" stroke="none" />
                      <circle
                        cx="60"
                        cy="60"
                        r={ringRadius}
                        fill="none"
                        stroke="#b7f03d"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={`${arcLength} ${ringCircumference}`}
                        transform="rotate(52 60 60)"
                      />
                    </svg>
                    <div className="relative z-10 text-center leading-tight px-2 tabular-nums">
                      <p className="text-base font-medium text-white leading-none">
                        {ringTopText}
                      </p>
                      <p className="text-2xl font-bold text-[#c8f36b] leading-none my-1">
                        {ringMainText}
                      </p>
                      <p className="text-base font-bold text-[#c8f36b] leading-none">
                        {ringBottomText}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            /* Normal 100% Bento Grid matching attached mockup */
            <section
              aria-label={tx('Fecha de cirugía y días restantes')}
              className="grid grid-cols-1 min-[340px]:grid-cols-[1.52fr_1fr] gap-3.5 sm:gap-5 items-stretch"
            >
              {/* Left White Bordered Surgery Card */}
              <div className="relative z-10 rounded-[24px] border border-[#dfd4fa] bg-white p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-5 min-w-0 shadow-[0_6px_20px_rgba(97,71,225,0.05)]">
                <h2 className="text-base sm:text-lg font-semibold leading-snug text-[#171429]">
                  {procedimiento.nombre}
                </h2>

                <div className="space-y-1 tabular-nums">
                  <p className="text-[32px] sm:text-[40px] font-bold leading-none tracking-tight text-[#6047df]">
                    {surgeryParts.diaSemana} {surgeryParts.dia}
                  </p>
                  <p className="text-base font-medium text-[#4e4a66] leading-snug">
                    {surgeryParts.mes} {surgeryParts.anio}
                  </p>
                  <p className="pt-2 text-[#171429]">
                    <span className="block text-base font-semibold leading-snug">Llega a las</span>
                    <span className="block text-[32px] sm:text-[40px] font-bold leading-none tracking-tight">
                      {formatHora(arrivalIso)}
                    </span>
                  </p>
                  <p className="pt-1 text-base font-medium text-[#4e4a66] leading-snug">
                    {tx('Cirugía a las ')}{surgeryParts.hora}
                  </p>
                  {paciente.cambio_fecha && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#fdba74] bg-[#fff7ed] px-2.5 py-0.5 text-base font-semibold text-[#9a3412]">
                      <ArrowRightLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{isTimeOnlyChange ? 'Cambió de hora' : 'Cambió de fecha'}</span>
                    </p>
                  )}
                </div>

                <p className="text-base font-medium text-[#4e4a66] leading-snug tabular-nums">
                  {tx('Código de cirugía: ')}<span className="font-mono whitespace-nowrap">{paciente.codigo_cirugia}</span>
                </p>
              </div>

              {/* Right Column: Notched White "Hoy" Card + Calibrated White Cutout Countdown Circle */}
              <div className="flex flex-col justify-between gap-5 min-w-0">
                {/* Hoy: etiqueta dentro de la misma tarjeta, justo sobre la fecha */}
                <div className="relative z-10 w-full rounded-[24px] border border-[#dfd4fa] bg-white px-3 py-4 flex flex-col items-center justify-center text-center shadow-[0_6px_20px_rgba(97,71,225,0.05)] tabular-nums">
                  <span className="text-base font-semibold text-[#6147e1] leading-none">Hoy</span>
                  <p className="mt-1.5 text-lg font-bold text-[#171429] leading-tight">
                    {todayParts.diaSemana} {todayParts.dia}
                  </p>
                  <p className="text-base font-medium text-[#4e4a66] leading-snug">
                    {todayParts.mes} {todayParts.anio}
                  </p>
                </div>

                {/* Calibrated White Concave Arch Cutout + Violet Countdown Disc + Lime Arc */}
                <div className="relative flex items-end justify-center pt-2">
                  {/* Countdown circle precisely centered at bottom=60px with seamless 1:1 white arch behind it */}
                  <div className="relative flex h-[120px] w-[120px] shrink-0 items-center justify-center">
                    {/* Exact 1:1 concentric arch (y=68 matches lavender bottom-[52px], white skirt extends cleanly to bottom-0) */}
                    <svg
                      viewBox="0 -16 200 136"
                      shapeRendering="geometricPrecision"
                      className="pointer-events-none block absolute bottom-0 left-1/2 -translate-x-1/2 w-[200px] h-[136px]"
                      aria-hidden="true"
                    >
                      <path
                        d="M -4 120 L -4 68 L 7.74 68 A 26 26 0 0 0 33.26 46.98 A 68 68 0 0 1 166.74 46.98 A 26 26 0 0 0 192.26 68 L 204 68 L 204 120 Z"
                        fill="#ffffff"
                        stroke="none"
                      />
                    </svg>

                    <svg
                      viewBox="0 0 120 120"
                      shapeRendering="geometricPrecision"
                      className="block absolute inset-0 z-10 h-full w-full"
                      aria-hidden="true"
                    >
                      <circle cx="60" cy="60" r="48" fill="#6147e1" stroke="none" />
                      <circle
                        cx="60"
                        cy="60"
                        r={ringRadius}
                        fill="none"
                        stroke="#b7f03d"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={`${arcLength} ${ringCircumference}`}
                        transform="rotate(52 60 60)"
                      />
                    </svg>
                    <div className="relative z-20 text-center leading-tight px-2 tabular-nums">
                      <p className="text-base font-medium text-white leading-none">
                        {ringTopText}
                      </p>
                      <p className="text-2xl sm:text-[28px] font-bold text-[#c8f36b] leading-none my-1">
                        {ringMainText}
                      </p>
                      <p className="text-base font-bold text-[#c8f36b] leading-none">
                        {ringBottomText}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Lower White Surface Cards — exact spacing & colors from mockup */}
      <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-7 space-y-5 sm:space-y-6">
        {/* Screen 1.1: Aviso de cambio de hora o fecha — prioridad alta arriba de Siguiente paso */}
        {paciente.cambio_fecha && (
          <section
            aria-live="polite"
            className="rounded-[26px] border border-[#fdba74] bg-[#fff7ed] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3 min-w-0">
              <ArrowRightLeft className="mt-0.5 h-5 w-5 shrink-0 text-[#9a3412]" aria-hidden="true" />
              <div className="min-w-0 space-y-1">
                <p className="text-base font-bold text-[#9a3412]">
                  {paciente.cambio_fecha.visto
                    ? isTimeOnlyChange
                      ? tx('Tu cirugía cambió de hora')
                      : tx('Tu cirugía cambió de fecha y hora')
                    : isTimeOnlyChange
                    ? tx('Aviso nuevo: tu cirugía cambió de hora')
                    : tx('Aviso nuevo: tu cirugía cambió de fecha y hora')}
                </p>
                <p className="text-base text-[#171429] tabular-nums">
                  <span className="text-[#4e4a66]">
                    Antes:{' '}
                    {isTimeOnlyChange
                      ? formatHora(paciente.cambio_fecha.inicio_anterior)
                      : formatFechaHoraCompleta(paciente.cambio_fecha.inicio_anterior, true)}
                  </span>{' '}
                  →{' '}
                  <strong className="text-[#171429]">
                    Ahora:{' '}
                    {isTimeOnlyChange
                      ? formatHora(paciente.cambio_fecha.inicio_nuevo)
                      : formatFechaHoraCompleta(paciente.cambio_fecha.inicio_nuevo, true)}
                  </strong>
                </p>
                <p className="text-base text-[#4e4a66]">
                  {changedCount} {changedCount === 1 ? 'paso cambió' : 'pasos cambiaron'} de hora. Motivo:{' '}
                  {paciente.cambio_fecha.motivo}.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('change-notice')}
              className="min-h-[48px] shrink-0 rounded-full bg-[#9a3412] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#7c2d12] transition-colors"
            >
              Ver qué cambió
            </button>
          </section>
        )}

        {/* Standalone Full-Width Violet Card: Siguiente paso pendiente (R2) */}
        <section className="rounded-[26px] bg-[#6349e3] p-5 sm:p-6 text-white space-y-4 shadow-[0_10px_28px_rgba(99,73,227,0.20)]">
          {siguiente ? (
            <>
              <div className="space-y-1.5">
                <p className="text-base font-semibold uppercase tracking-wide text-white/90 leading-snug">
                  Tu siguiente paso</p>
                <h2 className="text-xl font-bold leading-snug text-white">{siguiente.titulo}</h2>
                {siguiente.paso ? (
                  <>
                    {instruccionConHora(siguiente.paso) === siguiente.paso.texto_simple && (
                      <p className="text-base text-white leading-relaxed tabular-nums">
                        {siguiente.paso.tipo === 'no hacer'
                          ? formatDesdeLas(siguiente.paso.programado)
                                                    : capitalize(formatFechaHoraCompleta(siguiente.paso.programado, false))}
                        {siguiente.paso.fin &&
                          ` ${formatDesdeLas(siguiente.paso.fin).replace('Desde', 'hasta')}`}

                      </p>
                    )}
                    <p className="text-lg font-semibold text-white leading-relaxed tabular-nums">
                      {instruccionConHora(siguiente.paso)}
                    </p>
                  </>
                ) : (
                  <p className="text-base text-white leading-relaxed">
                    {tx('Necesitamos su RUN y su teléfono para avisarle si cambia la fecha de tu cirugía.')}
                  </p>
                )}
                {siguiente.paso && aclararMadrugada(siguiente.paso.programado) && (
                  <p className="text-base text-white leading-relaxed">
                    {aclararMadrugada(siguiente.paso.programado)}
                  </p>
                )}
              </div>

              {despues.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-base font-semibold text-white">Después te queda:</p>
                  <ul className="space-y-1">
                    {despues.map((p) => (
                      <li key={p.id} className="flex items-start gap-2 text-base text-white">
                        <Circle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{p.titulo}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={onAbrirPendientes}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-base font-semibold text-[#6047df] shadow-sm hover:bg-[#f5f3fc] transition-colors"
                >
                  <span>
                    {despues.length > 0
                      ? `Revisar mis ${pendientes.length} pendientes`
                      : siguiente.paso
                      ? 'Ver paso'
                      : 'Completar sus datos'}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 text-white py-1">
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              <p className="text-base sm:text-lg font-semibold leading-snug">
                ¡Muy bien! No te queda nada pendiente.
              </p>
            </div>
          )}

          {/* Avance total (R2) */}
          <div className="border-t border-white/25 pt-4 space-y-2">
            <p id="avance-total" className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-base font-semibold text-white">
              <span>Tu avance</span>
              <span className="tabular-nums">
                {pasosListos} de {totalPasos} pasos listos
              </span>
            </p>
            <div
              role="progressbar"
              aria-labelledby="avance-total"
              aria-valuemin={0}
              aria-valuemax={totalPasos}
              aria-valuenow={pasosListos}
              aria-valuetext={`${pasosListos} de ${totalPasos} pasos listos`}
              className="h-3 w-full overflow-hidden rounded-full bg-white/25"
            >
              <div className="h-full rounded-full bg-white transition-[width] duration-300" style={{ width: `${avancePct}%` }} />
            </div>
          </div>
        </section>

        {/* Ayuda por teléfono, a la vista desde el inicio */}
        <section
          aria-labelledby="llamar-enfermeria"
          className="rounded-[26px] border border-[#dfd4fa] bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 id="llamar-enfermeria" className="text-xl font-bold leading-snug text-[#171429]">
              ¿Tienes dudas?
            </h2>
            <p className="text-base text-[#4e4a66] leading-relaxed">
              Enfermería atiende de {ESTABLECIMIENTO.horario_enfermeria.toLowerCase()}.
            </p>
          </div>
          <a
            href={ESTABLECIMIENTO.telefono_href}
            className="flex w-full min-h-[56px] items-center justify-center gap-3 rounded-[28px] border-2 border-[#6047df] bg-white px-5 py-2.5 text-center text-[#4a37ba] hover:bg-[#f5f3fc] transition-colors sm:inline-flex sm:w-auto sm:px-8"
          >
            <Phone className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-lg font-bold leading-snug">Llamar a enfermería</span>
              <span className="block text-base font-semibold leading-snug tabular-nums">
                {ESTABLECIMIENTO.telefono_centro}
              </span>
            </span>
          </a>
        </section>

        {/* Qué pasará el día de tu cirugía y al alta */}
        <button
          type="button"
          onClick={() => onNavigate('surgery-day')}
          className="w-full soft-lavender-card rounded-[26px] p-5 sm:p-6 text-left hover:brightness-[0.98] transition-all flex items-center justify-between gap-4"
        >
          <span className="flex items-start gap-4 min-w-0">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#6047df] shadow-sm"
              aria-hidden="true"
            >
              <Stethoscope className="h-6 w-6" />
            </span>
            <span className="min-w-0 space-y-1.5">
              <span className="block text-xl font-bold leading-snug text-[#171429]">
                {tx('Qué pasará el día de tu cirugía y al alta')}
              </span>
              <span className="block text-base text-[#4e4a66] leading-relaxed">
                Paso a paso desde tu llegada a {ESTABLECIMIENTO.nombre} para que tú y tu
                acompañante lleguen tranquilos e informados.
              </span>
            </span>
          </span>
          <ChevronRight className="h-6 w-6 shrink-0 text-[#6047df]" aria-hidden="true" />
        </button>

        {/* Soft Lavender Card: Envía este enlace a un familiar */}
        <section className="rounded-[26px] border border-[#dfd4fa] bg-[#efe9ff] p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-4 min-w-0">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#6047df] shadow-sm"
              aria-hidden="true"
            >
              <Users className="h-6 w-6" />
            </span>
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-xl font-bold leading-snug text-[#171429]">
                Envía este enlace a la persona que te acompañará
              </h2>
              <p className="text-base text-[#4e4a66] leading-relaxed">
                Así sabrá a qué hora llegar, dónde y qué deben traer.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full border border-[#d6cef5] bg-white px-6 py-2.5 text-base font-semibold text-[#171429] hover:bg-[#f5f3fc] transition-colors"
            >
              {linkCopied ? (
                <>
                  <Check className="h-4 w-4 text-[#166534]" aria-hidden="true" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#6047df]" aria-hidden="true" />
                  <span>Copiar enlace</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  paciente.invitacion_pendiente ? 'family-share' : 'family'
                )
              }
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#6047df] px-6 py-2.5 text-base font-semibold text-white shadow-[0_6px_16px_rgba(96,71,223,0.22)] hover:bg-[#4e38c4] transition-colors"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Enviar enlace</span>
            </button>
          </div>
        </section>

      {/* Priority arrival card on surgery day */}
      {esDiaCirugia && (
        <section className="soft-violet-hero rounded-3xl p-5 sm:p-6 text-white space-y-2">
          <div className="flex items-center gap-2 text-white/90 font-semibold text-base">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tx('Hoy es el día de tu cirugía')}</span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold tabular-nums">
            Llega a las {formatHora(arrivalIso)}
          </p>
          <p className="text-base text-white/90">
            {ESTABLECIMIENTO.recepcion} · {ESTABLECIMIENTO.nombre}
          </p>
        </section>
      )}
      </div>
    </div>
  );
}

// Screen 1.1: Aviso de cambio
interface ChangeNoticeScreenProps {
  paciente: PacienteDemo;
  plan: PlanStep[];
  onBack: () => void;
  onMarkSeen: () => void;
  onDownloadAllIcs: () => void;
}

export function ChangeNoticeScreen({
  paciente,
  plan,
  onBack,
  onMarkSeen,
  onDownloadAllIcs,
}: ChangeNoticeScreenProps) {
  const tx = useTerminos();
  const cambio = paciente.cambio_fecha;
  const changedSteps = plan.filter((s) => s.cambio);

  if (!cambio) {
    return (
      <div className="space-y-4 max-w-2xl">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white border border-[#e7e3f4] px-4 text-base font-semibold text-[#5b46d6] hover:bg-[#f1effa]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a Inicio</span>
        </button>
        <p className="text-base text-[#4e4a66]">{tx('La fecha de tu cirugía no ha cambiado.')}</p>
      </div>
    );
  }

  const timeOnly =
    getDateKey(cambio.inicio_anterior) === getDateKey(cambio.inicio_nuevo);

  return (
    <div className="max-w-3xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white border border-[#e7e3f4] px-4 text-base font-semibold text-[#5b46d6] hover:bg-[#f1effa]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver a Inicio</span>
      </button>

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
          {timeOnly ? tx('Cambió la hora de tu cirugía') : tx('Qué cambió en tu cirugía')}
        </h1>
        <p className="text-base text-[#4e4a66]">
          Motivo: <strong className="text-[#171429]">{cambio.motivo}</strong>.
        </p>
      </div>

      <div className="rounded-3xl border border-[#fdba74] bg-[#fff7ed] p-5 sm:p-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="text-base font-semibold text-[#9a3412]">Antes</p>
          <p className="mt-1 text-base font-medium text-[#4e4a66] tabular-nums">
            {capitalize(formatFechaHoraCompleta(cambio.inicio_anterior, true))}
          </p>
        </div>
        <div>
          <p className="text-base font-semibold text-[#5b46d6]">Ahora</p>
          <p className="mt-1 text-lg font-bold text-[#171429] tabular-nums">
            {capitalize(formatFechaHoraCompleta(cambio.inicio_nuevo, true))}
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-bold leading-snug text-[#171429]">
          Pasos que cambiaron ({changedSteps.length})
        </h2>
        <div className="soft-card rounded-3xl divide-y divide-[#f1effa]">
          {changedSteps.map((step) => (
            <div key={step.paso_id} className="p-5 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <ChangedLabel />
                {step.critico && (
                  <>
                    <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                    <CriticalLabel />
                  </>
                )}
                {step.marca && (
                  <>
                    <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                    <span className="text-base font-semibold text-[#166534]">
                      Ya lo habías marcado. Revisa la nueva hora
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-lg font-semibold leading-snug text-[#171429]">{step.titulo}</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-base tabular-nums">
                <p className="text-[#4e4a66]">
                  <strong className="text-[#9a3412]">Antes:</strong>{' '}
                  {capitalize(formatFechaHoraCompleta(step.cambio!.antes_inicio, false))}
                </p>
                <p className="text-[#171429] font-semibold">
                  <strong className="text-[#5b46d6]">Ahora:</strong>{' '}
                  {capitalize(formatFechaHoraCompleta(step.programado, false))}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onMarkSeen}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-6 py-2.5 text-base font-semibold text-white hover:bg-[#4a37ba]"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          <span>Entendido</span>
        </button>
        <button
          type="button"
          onClick={onDownloadAllIcs}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full border border-[#c8bfe8] bg-white px-5 py-2.5 text-base font-medium text-[#171429] hover:bg-[#f7f6fc]"
        >
          <CalendarPlus className="h-5 w-5 text-[#5b46d6]" aria-hidden="true" />
          <span>Guardar la nueva fecha en mi calendario</span>
        </button>
      </div>
    </div>
  );
}

// Screen 1.2: Detalle del paso
interface StepDetailScreenProps {
  paciente: PacienteDemo;
  procedimiento: Procedimiento;
  step: PlanStep;
  ahora: string;
  onBack: () => void;
  onToggleStep: (pasoId: string) => void;
  flujo?: FlujoInfo;
}

export function StepDetailScreen({
  paciente,
  procedimiento,
  step,
  ahora,
  onBack,
  onToggleStep,
  flujo,
}: StepDetailScreenProps) {
  const tx = useTerminos();
  const glossaryEntries = GLOSARIO.filter((g) => step.glosario_terminos.includes(g.id));
  const canMark = isStepMarkableOnDate(step, ahora);
  const marcable = esMarcable(step);
  const markDisabled = marcable && !step.marca && !canMark;
  // Recomendaciones y «venir con acompañante» no tienen fecha ni hora.
  const conFecha = step.recordatorio !== 'recomendacion' && step.recordatorio !== 'obligatorio';
  const scheduledDayText = formatDiaFecha(step.programado, false);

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

      {flujo && <FlujoHeader flujo={flujo} />}

      <article className="soft-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StepStateLabel estado={step.estado} recordatorio={step.recordatorio} />
          {step.critico && (
            <>
              <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
              <CriticalLabel />
            </>
          )}
          {step.cambio && (
            <>
              <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
              <ChangedLabel />
            </>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">{step.titulo}</h1>

        {conFecha && (
        <div className="rounded-2xl bg-[#f5f3fc] border border-[#e2dbf9] p-4 space-y-1 tabular-nums">
          <p className="text-base font-medium text-[#4e4a66]">
            {step.fin ? 'Desde' : 'Cuándo'} ·{' '}
            {formatDesfaseTexto(step.desfase_horas)}{tx(' de tu cirugía')}
          </p>
          <p className="text-xl font-bold text-[#5b46d6]">
            {step.tipo === 'no hacer' && !step.fin
              ? formatDesdeLas(step.programado)
              : capitalize(formatFechaHoraCompleta(step.programado, true))}
          </p>
          {!step.fin && aclararMadrugada(step.programado) && (
            <p className="text-base text-[#4e4a66]">{aclararMadrugada(step.programado)}</p>
          )}
          {step.fin && (
            <p className="text-base text-[#171429]">
              <strong>Hasta:</strong> {capitalize(formatFechaHoraCompleta(step.fin, true))}
            </p>
          )}
        </div>
        )}

        {step.cambio && conFecha && (
          <div className="rounded-2xl border border-[#fdba74] bg-[#fff7ed] p-4 space-y-1 text-base tabular-nums">
            <p className="font-semibold text-[#9a3412]">Este paso cambió de hora</p>
            <p className="text-[#4e4a66]">
              Antes: {capitalize(formatFechaHoraCompleta(step.cambio.antes_inicio, false))}
            </p>
            <p className="text-[#171429] font-semibold">
              Ahora: {capitalize(formatFechaHoraCompleta(step.programado, false))}
            </p>
          </div>
        )}

        <p className="text-lg leading-relaxed text-[#171429]">{step.texto_simple}</p>

        {step.marca && (
          <p className="flex items-center gap-2 text-base font-medium text-[#166534]">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              Marcado por {step.marca.marcado_por} el{' '}
              {formatFechaHoraCorta(step.marca.fecha_hora)}
            </span>
          </p>
        )}

        {!step.informativo && (
          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap gap-3">
              {conFecha && (
              <button
                type="button"
                onClick={() => {
                  abrirEnCalendario(eventoDePaso(step, procedimiento));
                }}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-6 py-2.5 text-base font-semibold text-white shadow-[0_8px_18px_rgba(91,70,214,0.24)] hover:bg-[#4a37ba] transition-colors"
              >
                <CalendarPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Guardar en mi calendario</span>
              </button>
              )}

              {marcable && step.marca && (
                <p className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-5 py-2.5 text-base font-semibold text-[#166534]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Hecho</span>
                </p>
              )}

              {marcable && !step.marca && (
              <button
                type="button"
                disabled={markDisabled}
                aria-disabled={markDisabled}
                onClick={() => {
                  if (!markDisabled) onToggleStep(step.paso_id);
                }}
                className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-base font-semibold transition-colors ${
                  markDisabled
                    ? 'border-[#e7e3f4] bg-[#f7f6fc] text-[#6c6885] cursor-not-allowed'
                    : 'border-[#c8bfe8] bg-white text-[#171429] hover:bg-[#f7f6fc]'
                }`}
              >
                <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Marcar como hecho</span>
              </button>
              )}
            </div>

            {step.recordatorio && (
              <p className="text-base text-[#4e4a66]">
                {step.recordatorio === 'obligatorio'
                  ? tx('Es obligatorio para tu cirugía. No necesitas marcarlo, solo recordarlo.')
                  : step.recordatorio === 'recepcion'
                  ? 'No necesitas marcarlo. Lo confirmaremos cuando llegues a la recepción.'
                  : 'Es una recomendación. No necesitas marcarla.'}
              </p>
            )}

            {markDisabled && (
              <p className="text-base text-[#4e4a66]">
                Podrás marcarlo como hecho el{' '}
                <strong className="text-[#171429]">{scheduledDayText}</strong>.
              </p>
            )}
          </div>
        )}

        {glossaryEntries.length > 0 && (
          <div className="border-t border-[#f1effa] pt-5 space-y-3">
            <h2 className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#5b46d6]" aria-hidden="true" />
              <span>¿Qué significa?</span>
            </h2>
            <dl className="space-y-2.5">
              {glossaryEntries.map((g) => (
                <div key={g.id}>
                  <dt className="text-base font-semibold text-[#171429]">{g.termino}</dt>
                  <dd className="text-base text-[#4e4a66] leading-relaxed">{tx(g.definicion)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </article>

      {flujo && <FlujoSiguiente flujo={flujo} />}
    </div>
  );
}
