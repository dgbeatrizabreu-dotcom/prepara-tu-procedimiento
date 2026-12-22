import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  MessageSquare,
  CheckCheck,
  Phone,
  PhoneCall,
  Search,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  ENFERMERA_TURNO,
  getEspecialidadNombre,
  nombreVisible,
  SolicitudReprogramacion,
  SOLICITUDES_REPROGRAMACION,
} from '../data/seed';
import {
  PacienteDemo,
  RegistroLlamada,
  WhatsAppPreview,
} from '../types';
import {
  capitalize,
  diffHours,
  formatFechaHoraCompleta,
  formatFechaHoraCorta,
  formatHora,
  toUtcMs,
} from '../utils/dateTime';
import {
  applyReschedule,
  buildAllRecordatorios,
  buildRescheduleWhatsApps,
  buildPlan,
  getMissingCriticalSteps,
  getProcedimiento,
  getReminderCallRows,
  needsNurseHelp,
} from '../utils/engine';
import { ChangedLabel, CriticalLabel, StepStateLabel } from './StatusText';
import { useTerminos } from '../utils/terminos';

// Screen 7: Lista de enfermería (HU6, HU10, HU12, R7, R12, R19, R20, CA7, CA12, CA18, CA19)
interface NurseListScreenProps {
  ahora: string;
  listaEnfermera: PacienteDemo[];
  pacientesDemo: PacienteDemo[];
  onOpenPatient: (pacienteId: string) => void;
}

type FiltroPacientes = 'todos' | 'reprogramar' | 'llamar' | 'ayuda' | 'aldia';
const FILTROS: { id: FiltroPacientes; texto: string }[] = [
  { id: 'todos', texto: 'Todos' },
  { id: 'reprogramar', texto: 'Por reprogramar' },
  { id: 'llamar', texto: 'Por llamar' },
  { id: 'ayuda', texto: 'Necesita ayuda (< 24 h)' },
  { id: 'aldia', texto: 'Al día' },
];

/** Una solicitud está resuelta cuando el paciente ya tiene la nueva fecha. */
export function solicitudResuelta(paciente: PacienteDemo | undefined, sol: SolicitudReprogramacion): boolean {
  return Boolean(paciente && paciente.inicio === sol.nuevo_inicio && paciente.cambio_fecha);
}

export function NurseListScreen({
  ahora,
  listaEnfermera,
  pacientesDemo,
  onOpenPatient,
}: NurseListScreenProps) {
  const [tab, setTab] = useState<'resumen' | 'todos'>('resumen');
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroPacientes>('todos');
  const [filtroProc, setFiltroProc] = useState('todos');

  // CA7: "Necesita ayuda" strictly evaluates lista_enfermera -> [PAC-063, PAC-067, PAC-070] at 11-01-2027 09:00
  const helpPatients = listaEnfermera
    .map((p) => ({
      paciente: p,
      procedimiento: getProcedimiento(p.procedimiento_id),
      horasRestantes: diffHours(ahora, p.inicio),
      faltantes: getMissingCriticalSteps(p, getProcedimiento(p.procedimiento_id), ahora),
    }))
    .filter((x) => needsNurseHelp(x.paciente, x.procedimiento, ahora))
    .sort((a, b) => a.horasRestantes - b.horasRestantes);

  const reminderSource = [...pacientesDemo, ...listaEnfermera];

  const dueReminderCalls = getReminderCallRows(reminderSource, ahora, false);
  const upcomingReminderCalls = getReminderCallRows(reminderSource, ahora, true).filter(
    (r) => !r.yaVencida
  );

  const todos = [...pacientesDemo, ...listaEnfermera];
  const solicitudes = SOLICITUDES_REPROGRAMACION.map((sol) => {
    const paciente = todos.find((p) => p.paciente_id === sol.paciente_id);
    return { sol, paciente, resuelta: solicitudResuelta(paciente, sol) };
  });
  const solicitudesPendientes = solicitudes.filter((x) => !x.resuelta);

  const allCombined = [...pacientesDemo, ...listaEnfermera].sort(
    (a, b) => toUtcMs(a.inicio) - toUtcMs(b.inicio)
  );

  // Métricas del turno
  const idsReprogramar = new Set(solicitudesPendientes.map((x) => x.sol.paciente_id));
  const idsLlamar = new Set([
    ...helpPatients.map((x) => x.paciente.paciente_id),
    ...dueReminderCalls.map((x) => x.paciente.paciente_id),
  ]);
  const idsAyuda = new Set(helpPatients.map((x) => x.paciente.paciente_id));
  const estaAlDia = (p: PacienteDemo) =>
    !idsReprogramar.has(p.paciente_id) &&
    !idsLlamar.has(p.paciente_id) &&
    getMissingCriticalSteps(p, getProcedimiento(p.procedimiento_id), ahora).length === 0;
  const alDia = allCombined.filter(estaAlDia);

  const metricas: { id: FiltroPacientes; valor: number; texto: string; tono: string }[] = [
    { id: 'todos', valor: allCombined.length, texto: 'pacientes asignados', tono: 'text-[#171429]' },
    { id: 'reprogramar', valor: idsReprogramar.size, texto: 'cirugías por reprogramar', tono: 'text-[#991b1b]' },
    { id: 'llamar', valor: idsLlamar.size, texto: 'por llamar: tienen pasos sin hacer', tono: 'text-[#9a3412]' },
    { id: 'aldia', valor: alDia.length, texto: 'al día con sus pasos', tono: 'text-[#166534]' },
  ];

  const procedimientosEnLista = Array.from(new Set(allCombined.map((p) => p.procedimiento_id))).map(
    (id) => getProcedimiento(id)
  );
  const q = busqueda.trim().toLowerCase();
  const filtrados = allCombined.filter((p) => {
    const proc = getProcedimiento(p.procedimiento_id);
    if (q) {
      const texto = `${nombreVisible(p.nombre_display)} ${p.paciente_id} ${p.codigo_cirugia} ${proc.nombre}`.toLowerCase();
      if (!texto.includes(q)) return false;
    }
    if (filtroProc !== 'todos' && p.procedimiento_id !== filtroProc) return false;
    if (filtro === 'reprogramar') return idsReprogramar.has(p.paciente_id);
    if (filtro === 'llamar') return idsLlamar.has(p.paciente_id);
    if (filtro === 'ayuda') return idsAyuda.has(p.paciente_id);
    if (filtro === 'aldia') return estaAlDia(p);
    return true;
  });

  const verLista = (f: FiltroPacientes) => {
    setFiltro(f);
    setTab('todos');
    requestAnimationFrame(() =>
      document.getElementById('lista-pacientes')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    );
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e7e3f4] pb-5 space-y-1">
        <p className="text-sm font-medium text-[#5b46d6]">
          Panel de enfermería · {ENFERMERA_TURNO.turno}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
          Hola, {ENFERMERA_TURNO.nombre}
        </h1>
        <p className="text-base text-[#4e4a66]">{ENFERMERA_TURNO.cargo}</p>
        <p className="text-sm text-[#4e4a66] tabular-nums">
          Hoy:{' '}
          <strong className="font-mono text-[#171429]">
            {capitalize(formatFechaHoraCompleta(ahora, true))}
          </strong>
        </p>
      </div>

      {/* Métricas del turno */}
      <section aria-label="Resumen del turno" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricas.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => verLista(m.id)}
            className="soft-card rounded-2xl p-4 text-left hover:bg-[#f7f6fc] transition-colors min-h-[96px]"
          >
            <span className={`block text-3xl font-bold tabular-nums ${m.tono}`}>{m.valor}</span>
            <span className="block text-sm leading-snug text-[#4e4a66]">
              {m.texto}
              <span className="sr-only">. Ver en la lista</span>
            </span>
          </button>
        ))}
      </section>

      {/* Reprogramaciones solicitadas por la clínica */}
      <section
        aria-labelledby="reprogramacion-heading"
        className="rounded-3xl border border-[#fca5a5] bg-[#fef2f2] p-5 space-y-3"
      >
        <div className="space-y-1">
          <h2
            id="reprogramacion-heading"
            className="text-xl font-bold leading-snug text-[#991b1b] flex items-center gap-2"
          >
            <CalendarClock className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              Reprogramaciones solicitadas ({solicitudesPendientes.length} por confirmar)
            </span>
          </h2>
          <p className="text-sm text-[#4e4a66]">
            El centro médico pidió cambiar estas cirugías. Abre la ficha, revisa el motivo y confirma
            el cambio para avisar al paciente.
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-2.5">
          {solicitudes.map(({ sol, paciente, resuelta }) => {
            const proc = paciente ? getProcedimiento(paciente.procedimiento_id) : null;
            return (
              <li key={sol.paciente_id}>
                <button
                  type="button"
                  onClick={() => onOpenPatient(sol.paciente_id)}
                  className="w-full min-h-[64px] rounded-2xl border border-[#fecaca] bg-white p-4 text-left hover:bg-[#fff5f5] transition-colors flex items-center justify-between gap-3"
                >
                  <span className="min-w-0 space-y-1">
                    <span className="block text-base font-bold text-[#171429]">
                      {paciente ? nombreVisible(paciente.nombre_display) : sol.paciente_id}
                    </span>
                    <span className="block text-sm text-[#4e4a66]">
                      <span className="font-mono tabular-nums">{sol.paciente_id}</span>
                      {proc ? ` · ${proc.nombre}` : ''}
                    </span>
                    <span className="block text-sm font-semibold text-[#991b1b]">
                      Motivo: {sol.motivo}
                    </span>
                    <span className="block text-sm text-[#4e4a66] tabular-nums">
                      {resuelta ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#166534]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Confirmada y paciente avisado ·{' '}
                          {formatFechaHoraCorta(sol.nuevo_inicio)}
                        </span>
                      ) : (
                        <>
                          {paciente ? formatFechaHoraCorta(paciente.inicio) : ''} →{' '}
                          <strong className="text-[#171429]">
                            {formatFechaHoraCorta(sol.nuevo_inicio)}
                          </strong>
                        </>
                      )}
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#4e4a66]" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Buscador y filtros */}
      <section id="lista-pacientes" aria-label="Buscar pacientes" className="space-y-3 scroll-mt-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Buscar paciente</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6c6885]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                if (e.target.value) setTab('todos');
              }}
              placeholder="Buscar por nombre, PAC o código de cirugía"
              className="min-h-[48px] w-full rounded-2xl border border-[#d9d3ef] bg-white pl-11 pr-11 text-base text-[#171429] focus:border-[#5b46d6]"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Borrar búsqueda"
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#4e4a66] hover:bg-[#f1effa]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </label>
          <label className="sm:w-64">
            <span className="sr-only">Filtrar por procedimiento</span>
            <select
              value={filtroProc}
              onChange={(e) => {
                setFiltroProc(e.target.value);
                setTab('todos');
              }}
              className="min-h-[48px] w-full rounded-2xl border border-[#d9d3ef] bg-white px-3.5 text-base text-[#171429]"
            >
              <option value="todos">Todos los procedimientos</option>
              {procedimientosEnLista.map((p) => (
                <option key={p.procedimiento_id} value={p.procedimiento_id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filtro === f.id}
              onClick={() => {
                setFiltro(f.id);
                setTab('todos');
              }}
              className={`min-h-[40px] rounded-full border px-4 text-sm font-semibold transition-colors ${
                filtro === f.id
                  ? 'border-[#5b46d6] bg-[#5b46d6] text-white'
                  : 'border-[#d9d3ef] bg-white text-[#171429] hover:bg-[#f7f6fc]'
              }`}
            >
              {f.texto}
            </button>
          ))}
        </div>
      </section>

      {/* Interactive segmented tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex max-w-full flex-wrap rounded-2xl bg-[#f1effa] p-1 gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'resumen'}
            onClick={() => setTab('resumen')}
            className={`min-h-[40px] rounded-xl px-4 text-sm font-semibold transition-colors ${
              tab === 'resumen'
                ? 'bg-white text-[#171429] shadow-sm'
                : 'text-[#4e4a66] hover:text-[#171429]'
            }`}
          >
            Prioridades ({helpPatients.length + dueReminderCalls.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'todos'}
            onClick={() => setTab('todos')}
            className={`min-h-[40px] rounded-xl px-4 text-sm font-semibold transition-colors ${
              tab === 'todos'
                ? 'bg-white text-[#171429] shadow-sm'
                : 'text-[#4e4a66] hover:text-[#171429]'
            }`}
          >
            Todos los pacientes ({allCombined.length})
          </button>
        </div>
      </div>

      {tab === 'resumen' ? (
        <div className="space-y-8">
          {/* Section 1: Necesita ayuda (R7, CA7) */}
          <section className="space-y-3" aria-labelledby="necesita-ayuda-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="necesita-ayuda-heading"
                className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2"
              >
                <AlertTriangle className="h-5 w-5 text-[#991b1b]" aria-hidden="true" />
                <span>Necesita ayuda ({helpPatients.length})</span>
              </h2>
              <p className="text-sm text-[#4e4a66]">
                Les falta menos de 24 horas para su cirugía y tienen un paso importante sin marcar.
              </p>
            </div>

            {helpPatients.length === 0 ? (
              <div className="rounded-2xl border border-[#a7f3d0] bg-[#ecfdf5] p-5 flex items-center gap-3 text-[#166534]">
                <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                <p className="text-base font-semibold">Todos al día</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#e7e3f4] bg-white divide-y divide-[#f1effa]">
                {helpPatients.map(({ paciente, procedimiento, horasRestantes, faltantes }) => {
                  const lastCall = paciente.llamadas[paciente.llamadas.length - 1];
                  return (
                    <button
                      key={paciente.paciente_id}
                      type="button"
                      onClick={() => onOpenPatient(paciente.paciente_id)}
                      className="w-full p-4 sm:p-5 text-left flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between hover:bg-[#f7f6fc] transition-colors min-h-[64px]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="text-base font-bold text-[#171429]">
                            {nombreVisible(paciente.nombre_display)}
                          </span>
                          <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                          <span className="font-mono text-sm text-[#4e4a66] tabular-nums">
                            {paciente.paciente_id}
                          </span>
                          <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                          <span className="text-sm text-[#4e4a66]">{procedimiento.nombre}</span>
                        </div>
                        <p className="text-sm text-[#4e4a66] tabular-nums">
                          Faltan{' '}
                          <strong className="text-[#991b1b]">
                            {horasRestantes.toFixed(1).replace('.', ',')} h
                          </strong>{' '}
                          ({formatFechaHoraCorta(paciente.inicio)}) · Falta:{' '}
                          <span className="font-medium text-[#171429]">
                            {faltantes.map((f) => f.titulo).join(', ')}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {lastCall ? (
                          <span className="text-sm font-semibold text-[#5b46d6] tabular-nums">
                            Llamada {formatHora(lastCall.fecha_hora)}
                          </span>
                        ) : (
                          <span className="text-sm text-[#6c6885]">Sin llamadas</span>
                        )}
                        <ChevronRight className="h-5 w-5 text-[#4e4a66]" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: Llamadas de recordatorio (R19, R20, CA18, CA19) */}
          <section className="space-y-3" aria-labelledby="recordatorios-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="recordatorios-heading"
                className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2"
              >
                <PhoneCall className="h-5 w-5 text-[#5b46d6]" aria-hidden="true" />
                <span>Llamadas de recordatorio ({dueReminderCalls.length})</span>
              </h2>
              <p className="text-sm text-[#4e4a66]">
                De lunes a sábado, de 08:00 a 20:00. Las del domingo pasan al lunes a las 08:00.
              </p>
            </div>

            {dueReminderCalls.length === 0 ? (
              <div className="rounded-2xl border border-[#e7e3f4] bg-white p-5 space-y-2">
                <p className="text-base font-semibold text-[#166534]">
                  No hay llamadas pendientes a esta hora
                </p>
                {upcomingReminderCalls.length > 0 && (
                  <p className="text-sm text-[#4e4a66] tabular-nums">
                    Próxima llamada:{' '}
                    <strong>{nombreVisible(upcomingReminderCalls[0].paciente.nombre_display)}</strong> (
                    {upcomingReminderCalls[0].step.titulo}) el{' '}
                    {formatFechaHoraCorta(upcomingReminderCalls[0].recordatorio.programado)}.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#e7e3f4] bg-white divide-y divide-[#f1effa]">
                {dueReminderCalls.map(({ paciente, procedimiento, recordatorio, step }) => {
                  const lastCall = paciente.llamadas[paciente.llamadas.length - 1];
                  return (
                    <button
                      key={`${paciente.paciente_id}-${recordatorio.paso_id}`}
                      type="button"
                      onClick={() => onOpenPatient(paciente.paciente_id)}
                      className="w-full p-4 sm:p-5 text-left flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between hover:bg-[#f7f6fc] transition-colors min-h-[64px]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="text-base font-bold text-[#171429]">
                            {nombreVisible(paciente.nombre_display)}
                          </span>
                          <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                          <span className="font-mono text-sm text-[#4e4a66] tabular-nums">
                            {paciente.paciente_id}
                          </span>
                          <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                          <span className="text-sm text-[#4e4a66]">{procedimiento.nombre}</span>
                        </div>
                        <p className="text-sm text-[#4e4a66] tabular-nums">
                          Paso pendiente: <strong className="text-[#171429]">{step.titulo}</strong>{' '}
                          · Programada:{' '}
                          {formatFechaHoraCorta(recordatorio.programado)}
                        </p>
                        {recordatorio.motivo_ajuste && (
                          <p className="text-xs font-medium text-[#9a3412]">
                            {recordatorio.motivo_ajuste}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {lastCall ? (
                          <span className="text-sm font-semibold text-[#5b46d6] tabular-nums">
                            Llamada {formatHora(lastCall.fecha_hora)}
                          </span>
                        ) : (
                          <span className="text-sm text-[#6c6885]">Sin llamadas</span>
                        )}
                        <ChevronRight className="h-5 w-5 text-[#4e4a66]" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Todos los pacientes table/list */
        <section className="rounded-2xl border border-[#e7e3f4] bg-white overflow-hidden">
          <p className="px-4 pt-3 text-sm text-[#4e4a66]" aria-live="polite">
            {filtrados.length === allCombined.length
              ? `${filtrados.length} pacientes`
              : `${filtrados.length} de ${allCombined.length} pacientes`}
          </p>
          {filtrados.length === 0 ? (
            <div className="p-6 space-y-3">
              <p className="text-base font-semibold text-[#171429]">No encontramos pacientes con esa búsqueda. Prueba con otro nombre o quita los filtros.</p>
              <button
                type="button"
                onClick={() => {
                  setBusqueda('');
                  setFiltro('todos');
                  setFiltroProc('todos');
                }}
                className="min-h-[44px] rounded-full border border-[#c8bfe8] bg-white px-4 text-sm font-semibold text-[#5b46d6] hover:bg-[#efebfc]"
              >
                Limpiar búsqueda y filtros
              </button>
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e7e3f4] bg-[#f7f6fc] text-xs font-semibold text-[#4e4a66]">
                  <th className="py-3 px-4">Paciente</th>
                  <th className="py-3 px-4">Procedimiento</th>
                  <th className="py-3 px-4">Fecha de cirugía</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1effa] text-sm">
                {filtrados.map((p) => {
                  const proc = getProcedimiento(p.procedimiento_id);
                  const need = needsNurseHelp(p, proc, ahora);
                  const missing = getMissingCriticalSteps(p, proc, ahora);
                  return (
                    <tr key={p.paciente_id} className="hover:bg-[#f7f6fc]">
                      <td className="py-3 px-4 font-mono font-semibold tabular-nums whitespace-nowrap">
                        <span className="block font-sans text-sm font-semibold text-[#171429]">
                          {nombreVisible(p.nombre_display)}
                        </span>
                        <span className="block text-xs font-normal text-[#6c6885]">{p.paciente_id}</span>
                      </td>
                      <td className="py-3 px-4 text-[#171429]">{proc.nombre}</td>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-[#4e4a66]">
                        {formatFechaHoraCorta(p.inicio)}
                      </td>
                      <td className="py-3 px-4">
                        {idsReprogramar.has(p.paciente_id) && (
                          <span className="block font-semibold text-[#991b1b]">Por reprogramar</span>
                        )}
                        {need ? (
                          <span className="font-semibold text-[#991b1b]">
                            Necesita ayuda ({missing.length})
                          </span>
                        ) : missing.length === 0 ? (
                          <span className="font-semibold text-[#166534]">Pasos importantes listos</span>
                        ) : (
                          <span className="text-[#4e4a66]">
                            {missing.length === 1 ? '1 paso importante pendiente' : `${missing.length} pasos importantes pendientes`}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenPatient(p.paciente_id)}
                          className="min-h-[40px] rounded-lg border border-[#e7e3f4] bg-white px-3 py-1 text-sm font-semibold text-[#5b46d6] hover:bg-[#efebfc] whitespace-nowrap"
                        >
                          Abrir ficha
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </section>
      )}
    </div>
  );
}

// Screen 7.1: Ficha del paciente
interface NursePatientScreenProps {
  paciente: PacienteDemo;
  ahora: string;
  onBack: () => void;
  onOpenCall: () => void;
  previews: WhatsAppPreview[];
  onConfirmSolicitud: (sol: SolicitudReprogramacion) => void;
}

export function NursePatientScreen({
  paciente,
  ahora,
  onBack,
  onOpenCall,
  previews,
  onConfirmSolicitud,
}: NursePatientScreenProps) {
  const tx = useTerminos();
  const proc = getProcedimiento(paciente.procedimiento_id);
  const plan = buildPlan(paciente, proc, ahora);
  const recordatorios = buildAllRecordatorios(paciente, proc, ahora);
  const solicitud = SOLICITUDES_REPROGRAMACION.find((x) => x.paciente_id === paciente.paciente_id);
  const resuelta = solicitud ? solicitudResuelta(paciente, solicitud) : false;
  const vistaPrevia =
    solicitud && !resuelta
      ? applyReschedule(paciente, solicitud.nuevo_inicio, solicitud.motivo_paciente, ahora)
      : null;
  const pasosCambian = vistaPrevia ? vistaPrevia.changedSteps.filter((x) => !x.informativo && x.recordatorio !== 'recomendacion' && x.recordatorio !== 'obligatorio') : [];
  // Mensaje que recibió el paciente: el recién enviado o, si se reabre la ficha, el mismo recalculado.
  const mensajePaciente =
    previews.find((m) => m.rol === 'Paciente' && m.telefono === paciente.telefono) ??
    (resuelta && paciente.cambio_fecha
      ? buildRescheduleWhatsApps(
          paciente,
          proc,
          paciente.cambio_fecha.inicio_anterior,
          paciente.inicio,
          paciente.cambio_fecha.motivo,
          buildPlan(paciente, proc, paciente.cambio_fecha.fecha_cambio).filter(
            (x) => !x.informativo && toUtcMs(x.programado) >= toUtcMs(paciente.cambio_fecha!.fecha_cambio)
          )
        )[0]
      : undefined);

  return (
    <div className="max-w-4xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-base font-medium text-[#5b46d6] hover:underline"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>Volver a la lista de pacientes</span>
      </button>

      {/* Reprogramación solicitada por la clínica */}
      {solicitud && !resuelta && vistaPrevia && (
        <section
          aria-labelledby="solicitud-heading"
          className="rounded-2xl border-2 border-[#dc2626] bg-[#fef2f2] p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#991b1b] tabular-nums">
              {solicitud.solicitado_por} · recibida {formatFechaHoraCorta(solicitud.recibida)}
            </p>
            <h2
              id="solicitud-heading"
              className="text-xl font-bold leading-snug text-[#991b1b] flex items-center gap-2"
            >
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Reprogramación solicitada: {solicitud.motivo}</span>
            </h2>
            <p className="text-base leading-relaxed text-[#171429]">{solicitud.detalle}</p>
          </div>

          <div className="rounded-xl bg-white border border-[#fecaca] p-4 space-y-3">
            <p className="text-base text-[#171429] tabular-nums">
              <span className="text-[#4e4a66]">{tx('Cirugía actual:')}</span>{' '}
              {capitalize(formatFechaHoraCompleta(paciente.inicio, false))}
              <br />
              <span className="text-[#4e4a66]">Nueva fecha:</span>{' '}
              <strong>{capitalize(formatFechaHoraCompleta(solicitud.nuevo_inicio, false))}</strong>
            </p>
            {pasosCambian.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-[#171429]">
                  Cambios que se aplicarán al plan ({pasosCambian.length})
                </p>
                <ul className="mt-1.5 space-y-1 text-sm tabular-nums text-[#171429]">
                  {pasosCambian.map((x) => (
                    <li key={x.paso_id}>
                      <strong>{x.titulo}:</strong>{' '}
                      <span className="text-[#4e4a66]">{formatFechaHoraCorta(x.cambio!.antes_inicio)}</span>{' '}
                      → <span className="font-semibold text-[#991b1b]">{formatFechaHoraCorta(x.programado)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-sm text-[#4e4a66]">
              Al confirmar, le llegará un WhatsApp con sus nuevas fechas y el motivo: «{solicitud.motivo_paciente}».
            </p>
          </div>

          <button
            type="button"
            onClick={() => onConfirmSolicitud(solicitud)}
            className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#b91c1c] px-6 py-3 text-base font-semibold text-white hover:bg-[#991b1b]"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Confirmar cambio y notificar al paciente</span>
          </button>
        </section>
      )}

      {solicitud && resuelta && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-[#a7f3d0] bg-[#ecfdf5] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start gap-2 text-[#166534]">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold leading-snug text-[#171429]">
                Cambio confirmado y paciente notificado
              </h2>
              <p className="text-sm text-[#4e4a66]">
                Motivo: {solicitud.motivo}. Nueva fecha:{' '}
                {capitalize(formatFechaHoraCompleta(paciente.inicio, false))}.
              </p>
            </div>
          </div>
          {mensajePaciente && (
            <div className="rounded-2xl bg-[#efeae2] p-3 sm:p-4">
              <p className="text-xs font-semibold text-[#075e54] pb-2">
                WhatsApp enviado a {mensajePaciente.destinatario} · {mensajePaciente.telefono}
              </p>
              <div className="rounded-2xl rounded-tl-sm bg-white p-4 shadow-sm">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#111b21]">
                  {mensajePaciente.mensaje}
                </p>
                <p className="mt-2 flex items-center justify-end gap-1 text-xs text-[#667781] tabular-nums">
                  {formatHora(ahora)}
                  <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" aria-hidden="true" />
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Summary card */}
      <section className="rounded-2xl border border-[#e7e3f4] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm text-[#4e4a66] font-mono tabular-nums">
              {paciente.paciente_id} · {paciente.codigo_cirugia} · Historia clínica
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
              {nombreVisible(paciente.nombre_display)}
            </h1>
            <p className="text-base text-[#4e4a66]">
              {proc.nombre} · {getEspecialidadNombre(proc.especialidad_codigo)}
            </p>
            <p className="text-base font-semibold text-[#5b46d6] tabular-nums">
              {tx('Cirugía: ')}{capitalize(formatFechaHoraCompleta(paciente.inicio, true))}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCall}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-2xl bg-[#5b46d6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4a37ba]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Registrar llamada</span>
            </button>
          </div>
        </div>

        <div className="border-t border-[#f1effa] pt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="font-semibold text-[#171429]">Teléfono del paciente</p>
            <p className="font-mono text-[#4e4a66] tabular-nums">{paciente.telefono}</p>
          </div>
          <div>
            <p className="font-semibold text-[#171429] flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#5b46d6]" aria-hidden="true" />
              <span>{tx('Acompañante el día de la cirugía')}</span>
            </p>
            {!paciente.es_lista_enfermera ? (
              <p className="text-[#4e4a66]">
                {nombreVisible(paciente.acompanante_dia_cirugia.nombre)} (
                {paciente.acompanante_dia_cirugia.parentesco})
              </p>
            ) : (
              <p className="text-[#6c6885]">No informado en la ficha</p>
            )}
            {paciente.familiar_que_ayuda ? (
              <p className="text-[#4e4a66] font-mono tabular-nums">
                {paciente.familiar_que_ayuda.nombre} ({paciente.familiar_que_ayuda.parentesco}) ·{' '}
                {paciente.familiar_que_ayuda.telefono}
              </p>
            ) : (
              <p className="text-[#6c6885]">Aún no completa sus datos</p>
            )}
            {paciente.acompanantes_solo_ver.map((a) => (
              <p key={a.id} className="text-[#4e4a66] font-mono tabular-nums">
                Solo ver: {a.nombre} ({a.parentesco}) · {a.telefono}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Pasos con autor */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold leading-snug text-[#171429]">Pasos del plan</h2>
        <div className="rounded-2xl border border-[#e7e3f4] bg-white divide-y divide-[#f1effa]">
          {plan
            // Enfermería ve solo acciones concretas: sin recomendaciones.
            .filter((s) => !s.informativo && s.recordatorio !== 'recomendacion' && s.recordatorio !== 'obligatorio')
            .map((step) => (
              <div key={step.paso_id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-mono text-sm font-semibold text-[#5b46d6] tabular-nums">
                      {formatFechaHoraCorta(step.programado)}
                    </span>
                    <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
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
                  <p className="text-base font-semibold text-[#171429]">{step.titulo}</p>
                  {step.confirmar_recepcion && (
                    <p className="text-sm font-semibold text-[#9a3412]">
                      Se confirma en recepción cuando llega
                    </p>
                  )}
                </div>
                <div className="text-sm shrink-0">
                  {step.marca ? (
                    <span className="font-medium text-[#166534]">
                      Marcado por {step.marca.marcado_por}
                    </span>
                  ) : (
                    <span className="text-[#6c6885]">Sin marcar</span>
                  )}
                </div>
              </div>
            ))}
        </div>
      </section>

      {/* Recordatorios enviados y programados (R19, R20, CA18-CA20) */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2">
          <Clock className="h-5 w-5 text-[#5b46d6]" aria-hidden="true" />
          <span>Recordatorios y llamadas</span>
        </h2>
        <div className="rounded-2xl border border-[#e7e3f4] bg-white divide-y divide-[#f1effa]">
          {recordatorios.map((rec, i) => (
            <div
              key={`${rec.paso_id}-${rec.tipo}-${i}`}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
            >
              <div className="space-y-0.5">
                <p className="font-semibold text-[#171429]">
                  {rec.tipo === 'recordatorio'
                    ? 'Recordatorio por WhatsApp (19:00 del día anterior)'
                    : rec.tipo === 'verificacion'
                    ? 'Consulta por WhatsApp (2 horas después)'
                    : 'Llamada de enfermería (5 horas después)'}{' '}
                  · {rec.paso_titulo}
                </p>
                <p className="font-mono text-[#4e4a66] tabular-nums">
                  {capitalize(formatFechaHoraCompleta(rec.programado, false))}
                </p>
                {rec.motivo_ajuste && (
                  <p className="text-xs font-medium text-[#9a3412]">{rec.motivo_ajuste}</p>
                )}
              </div>
              <span
                className={`font-semibold shrink-0 ${
                  rec.estado === 'cancelado'
                    ? 'text-[#6c6885]'
                    : rec.estado === 'enviado'
                    ? 'text-[#5b46d6]'
                    : 'text-[#4e4a66]'
                }`}
              >
                {rec.estado === 'cancelado'
                  ? 'No hace falta: paso marcado'
                  : rec.estado === 'enviado'
                  ? 'Enviado'
                  : 'Programado'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Historial de llamadas */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold leading-snug text-[#171429]">Historial de llamadas</h2>
        {paciente.llamadas.length === 0 ? (
          <p className="rounded-2xl border border-[#e7e3f4] bg-white p-5 text-sm text-[#4e4a66]">
            Aún no hay llamadas registradas para este paciente.
          </p>
        ) : (
          <div className="rounded-2xl border border-[#e7e3f4] bg-white divide-y divide-[#f1effa]">
            {paciente.llamadas.map((ll) => (
              <div key={ll.id} className="p-4 space-y-1 text-sm">
                <p className="font-semibold text-[#171429] tabular-nums">
                  Llamada {formatFechaHoraCorta(ll.fecha_hora)} · {ll.resultado}
                </p>
                {ll.nota && <p className="text-[#4e4a66]">{ll.nota}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// Screen 7.2: Registrar llamada (HU10, R12, CA12)
interface NurseCallScreenProps {
  paciente: PacienteDemo;
  ahora: string;
  onSaveCall: (call: Omit<RegistroLlamada, 'id'>) => void;
  onBack: () => void;
}

export function NurseCallScreen({
  paciente,
  ahora,
  onSaveCall,
  onBack,
}: NurseCallScreenProps) {
  const [resultado, setResultado] = useState<RegistroLlamada['resultado']>(
    'Contestó y confirmó'
  );
  const [nota, setNota] = useState('');
  const [fechaHora, setFechaHora] = useState(ahora);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveCall({
      fecha_hora: fechaHora.slice(0, 16),
      resultado,
      nota: nota.trim(),
      registrado_por: `Enf. ${ENFERMERA_TURNO.nombre}`,
    });
  };

  return (
    <div className="max-w-xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-base font-medium text-[#5b46d6] hover:underline"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>Volver a la ficha</span>
      </button>

      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
        Registrar llamada · {paciente.paciente_id}
      </h1>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#e7e3f4] bg-white p-5 sm:p-6 space-y-4"
      >
        <div>
          <label htmlFor="ll-hora" className="block text-base font-semibold text-[#171429]">
            Fecha y hora (se completa sola)
          </label>
          <input
            id="ll-hora"
            type="datetime-local"
            value={fechaHora}
            onChange={(e) => setFechaHora(e.target.value)}
            className="mt-1.5 block w-full min-h-[48px] rounded-2xl border border-[#c8bfe8] px-3.5 font-mono text-base tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="ll-res" className="block text-base font-semibold text-[#171429]">
            Resultado
          </label>
          <select
            id="ll-res"
            value={resultado}
            onChange={(e) =>
              setResultado(e.target.value as RegistroLlamada['resultado'])
            }
            className="mt-1.5 block w-full min-h-[48px] rounded-2xl border border-[#c8bfe8] bg-white px-3.5 text-base"
          >
            <option value="Contestó y confirmó">Contestó y confirmó</option>
            <option value="No contestó">No contestó</option>
            <option value="Pidió reagendar">Pidió reagendar</option>
            <option value="Duda resuelta">Duda resuelta</option>
          </select>
        </div>

        <div>
          <label htmlFor="ll-nota" className="block text-base font-semibold text-[#171429]">
            Nota (opcional)
          </label>
          <textarea
            id="ll-nota"
            rows={3}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Ej: Confirmó que suspenderá el medicamento hoy."
            className="mt-1.5 block w-full rounded-2xl border border-[#c8bfe8] p-3 text-base"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[52px] rounded-2xl bg-[#5b46d6] px-5 py-3 text-base font-semibold text-white hover:bg-[#4a37ba]"
        >
          Guardar llamada
        </button>
      </form>
    </div>
  );
}

// Screen 7.3 & 7.4: Cambiar fecha + Vista previa del WhatsApp (HU9, R3, R11, CA11)
interface NurseRescheduleScreenProps {
  paciente: PacienteDemo;
  ahora: string;
  previews: WhatsAppPreview[];
  onConfirmReschedule: (nuevoInicio: string, motivo: string) => void;
  onBack: () => void;
}

export function NurseRescheduleScreen({
  paciente,
  ahora,
  previews,
  onConfirmReschedule,
  onBack,
}: NurseRescheduleScreenProps) {
  const sol = SOLICITUDES_REPROGRAMACION.find((c) => c.paciente_id === paciente.paciente_id);
  const edgeDefault = {
    fecha: sol && !solicitudResuelta(paciente, sol) ? sol.nuevo_inicio : paciente.inicio,
    motivo: sol?.motivo_paciente ?? '',
  };
  const [nuevoInicio, setNuevoInicio] = useState(edgeDefault.fecha);
  const [motivo, setMotivo] = useState(edgeDefault.motivo);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const previewCalc =
    nuevoInicio && toUtcMs(nuevoInicio) > toUtcMs(ahora)
      ? applyReschedule(paciente, nuevoInicio.slice(0, 16), motivo, ahora)
      : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nuevoInicio || toUtcMs(nuevoInicio) <= toUtcMs(ahora)) {
      setError('La nueva fecha debe ser posterior a la fecha actual.');
      return;
    }
    setError(null);
    onConfirmReschedule(nuevoInicio.slice(0, 16), motivo.trim() || 'Cambio de programación');
    setConfirmed(true);
  };

  if (confirmed && previews.length > 0) {
    const recordatorios = buildAllRecordatorios(
      paciente,
      getProcedimiento(paciente.procedimiento_id),
      ahora
    );
    return (
      <div className="max-w-3xl space-y-6">
        <div className="rounded-2xl border border-[#a7f3d0] bg-[#ecfdf5] p-5 space-y-1">
          <div className="flex items-center gap-2 text-[#166534]">
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
              Fecha actualizada y paciente notificado
            </h1>
          </div>
          <p className="text-sm text-[#4e4a66]">
            Se envió un WhatsApp a {previews.length}{' '}
            {previews.length === 1 ? 'persona' : 'personas'}.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#5b46d6]" aria-hidden="true" />
            <span>Mensajes enviados por WhatsApp</span>
          </h2>
          {previews.map((msg, i) => (
            <article
              key={`${msg.telefono}-${i}`}
              className="rounded-2xl border border-[#e7e3f4] bg-white p-5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1effa] pb-2">
                <p className="text-base font-bold text-[#171429]">
                  {msg.destinatario}{' '}
                  <span className="font-normal text-[#4e4a66]">· {msg.rol}</span>
                </p>
                <span className="font-mono text-sm text-[#5b46d6] tabular-nums">
                  {msg.telefono}
                </span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#171429]">
                {msg.mensaje}
              </pre>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-[#e7e3f4] bg-white p-5 space-y-2">
          <h3 className="text-lg font-semibold leading-snug text-[#171429]">
            Recordatorios recalculados ({recordatorios.length})
          </h3>
          <ul className="space-y-1.5 text-sm text-[#4e4a66] tabular-nums">
            {recordatorios.slice(0, 6).map((r, idx) => (
              <li key={idx}>
                {r.paso_titulo} ({r.tipo}): {formatFechaHoraCorta(r.programado)}
              </li>
            ))}
          </ul>
        </section>

        <button
          type="button"
          onClick={onBack}
          className="min-h-[48px] rounded-2xl bg-[#5b46d6] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#4a37ba]"
        >
          Volver a la ficha del paciente
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-base font-medium text-[#5b46d6] hover:underline"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>Volver a la ficha</span>
      </button>

      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
          Cambiar fecha · {nombreVisible(paciente.nombre_display)}
        </h1>
        <p className="text-base text-[#4e4a66] tabular-nums">
          Fecha actual: {capitalize(formatFechaHoraCompleta(paciente.inicio, true))}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#e7e3f4] bg-white p-5 sm:p-6 space-y-5"
      >
        <div>
          <label htmlFor="res-fecha" className="block text-base font-semibold text-[#171429]">
            Nueva fecha y hora
          </label>
          <input
            id="res-fecha"
            type="datetime-local"
            value={nuevoInicio}
            onChange={(e) => setNuevoInicio(e.target.value)}
            className="mt-1.5 block w-full min-h-[48px] rounded-2xl border border-[#c8bfe8] px-3.5 font-mono text-base tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="res-motivo" className="block text-base font-semibold text-[#171429]">
            Motivo del cambio (lo verá el paciente)
          </label>
          <input
            id="res-motivo"
            type="text"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            className="mt-1.5 block w-full min-h-[48px] rounded-2xl border border-[#c8bfe8] px-3.5 text-base"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-[#fca5a5] bg-[#fef2f2] p-3.5 text-sm text-[#991b1b]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {previewCalc && (
          <div className="rounded-2xl border border-[#fdba74] bg-[#fff7ed] p-4 space-y-2">
            <p className="text-sm font-bold text-[#9a3412]">
              Vista previa de pasos que cambiarán ({previewCalc.changedSteps.filter((s) => !s.informativo && s.recordatorio !== 'recomendacion' && s.recordatorio !== 'obligatorio').length})
            </p>
            <ul className="space-y-1 text-sm tabular-nums text-[#171429]">
              {previewCalc.changedSteps
                .filter((s) => !s.informativo && s.recordatorio !== 'recomendacion' && s.recordatorio !== 'obligatorio')
                .map((s) => (
                  <li key={s.paso_id}>
                    <strong>{s.titulo}:</strong>{' '}
                    <span className="text-[#4e4a66]">
                      {formatFechaHoraCorta(s.cambio!.antes_inicio)}
                    </span>{' '}
                    → <span className="font-semibold text-[#5b46d6]">{formatFechaHoraCorta(s.programado)}</span>
                  </li>
                ))}
            </ul>
            <p className="text-xs text-[#4e4a66] pt-1">
              Al confirmar se enviará un WhatsApp a:{' '}
              {previewCalc.previews.map((p) => p.rol).join(', ')}.
            </p>
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[52px] rounded-2xl bg-[#5b46d6] px-5 py-3 text-base font-semibold text-white hover:bg-[#4a37ba]"
        >
          Confirmar cambio y notificar al paciente
        </button>
      </form>
    </div>
  );
}
