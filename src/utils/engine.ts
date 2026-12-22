import { ESTABLECIMIENTO, getDireccionCompleta, PASOS_RECORDATORIO, PROCEDIMIENTOS } from '../data/seed';
import {
  CambioFechaRecord,
  PacienteDemo,
  PlanStep,
  Procedimiento,
  Recordatorio,
  WhatsAppPreview,
} from '../types';
import {
  addDays,
  addHours,
  diffCalendarDays,
  diffHours,
  formatDiaFecha,
  formatFechaHoraCompleta,
  formatFechaHoraCorta,
  formatHora,
  getDayOfWeek,
  parseLocal,
  setTime,
  toUtcMs,
} from './dateTime';

export function getProcedimiento(procedimientoId: string): Procedimiento {
  const found = PROCEDIMIENTOS.find((p) => p.procedimiento_id === procedimientoId);
  if (!found) {
    return PROCEDIMIENTOS[0];
  }
  return found;
}

export function adjustToWhatsAppWindow(iso: string): {
  iso: string;
  ajustado: boolean;
  motivo?: string;
} {
  const p = parseLocal(iso);
  if (p.hour < 8) {
    return {
      iso: setTime(iso, 8, 0),
      ajustado: true,
      motivo: 'Corregido al horario de WhatsApp (08:00–20:00)',
    };
  }
  if (p.hour > 20 || (p.hour === 20 && p.minute > 0)) {
    return {
      iso: setTime(addDays(iso, 1), 8, 0),
      ajustado: true,
      motivo: 'Corregido al día siguiente a las 08:00 (horario WhatsApp 08:00–20:00)',
    };
  }
  return { iso, ajustado: false };
}

export function adjustToNurseWindow(iso: string): {
  iso: string;
  ajustado: boolean;
  motivo?: string;
} {
  let candidate = iso;
  let ajustado = false;
  let motivo: string | undefined;

  const p = parseLocal(candidate);
  if (p.hour < 8) {
    candidate = setTime(candidate, 8, 0);
    ajustado = true;
    motivo = 'Ajustado a apertura de enfermería (08:00)';
  } else if (p.hour > 20 || (p.hour === 20 && p.minute > 0)) {
    candidate = setTime(addDays(candidate, 1), 8, 0);
    ajustado = true;
    motivo = 'Ajustado a la siguiente apertura (08:00)';
  }

  // Domingo = 0: enfermería no llama los domingos (R20)
  if (getDayOfWeek(candidate) === 0) {
    candidate = setTime(addDays(candidate, 1), 8, 0);
    ajustado = true;
    motivo = 'Sin llamadas en domingo: pasa al lunes a las 08:00';
  }

  return { iso: candidate, ajustado, motivo };
}

export function getArrivalIso(paciente: PacienteDemo, procedimiento: Procedimiento): string {
  const s5 = procedimiento.pasos.find((p) => p.paso_id === 'S5');
  if (s5) {
    return addHours(paciente.inicio, s5.desfase_horas);
  }
  return addHours(paciente.inicio, -1.5);
}

export function computeStepEscalation(
  stepId: string,
  stepTitle: string,
  stepProgramado: string,
  llegadaIso: string,
  isMarked: boolean,
  ahoraIso: string
): { recordatorios: Recordatorio[]; confirmarRecepcion: boolean } {
  const recordatorios: Recordatorio[] = [];
  const llegadaMs = toUtcMs(llegadaIso);
  const ahoraMs = toUtcMs(ahoraIso);

  // 1. Recordatorio: día anterior a las 19:00
  const recIso = setTime(addDays(stepProgramado, -1), 19, 0);
  const recMs = toUtcMs(recIso);
  recordatorios.push({
    paso_id: stepId,
    paso_titulo: stepTitle,
    tipo: 'recordatorio',
    programado: recIso,
    estado: isMarked ? 'cancelado' : recMs <= ahoraMs ? 'enviado' : 'programado',
  });

  // 2. Verificación: 2 h después de la hora del paso (08:00–20:00)
  const verifRaw = addHours(stepProgramado, 2);
  const verifAdj = adjustToWhatsAppWindow(verifRaw);
  const verifMs = toUtcMs(verifAdj.iso);

  if (verifMs >= llegadaMs) {
    // No cabe antes de la llegada al centro -> Confirmar en recepción (R19, CA20)
    return { recordatorios, confirmarRecepcion: true };
  }

  recordatorios.push({
    paso_id: stepId,
    paso_titulo: stepTitle,
    tipo: 'verificacion',
    programado: verifAdj.iso,
    estado: isMarked ? 'cancelado' : verifMs <= ahoraMs ? 'enviado' : 'programado',
    motivo_ajuste: verifAdj.motivo,
  });

  // 3. Llamada: 5 h después de la verificación (lunes a sábado 08:00–20:00)
  const callRaw = addHours(verifAdj.iso, 5);
  const callAdj = adjustToNurseWindow(callRaw);
  const callMs = toUtcMs(callAdj.iso);

  if (callMs >= llegadaMs) {
    return { recordatorios, confirmarRecepcion: true };
  }

  recordatorios.push({
    paso_id: stepId,
    paso_titulo: stepTitle,
    tipo: 'llamada',
    programado: callAdj.iso,
    estado: isMarked ? 'cancelado' : callMs <= ahoraMs ? 'enviado' : 'programado',
    motivo_ajuste: callAdj.motivo,
  });

  return { recordatorios, confirmarRecepcion: false };
}

export function buildPlan(
  paciente: PacienteDemo,
  procedimiento: Procedimiento,
  ahoraIso: string
): PlanStep[] {
  const ahoraMs = toUtcMs(ahoraIso);
  const llegadaIso = getArrivalIso(paciente, procedimiento);
  const pasos: PlanStep[] = [];

  for (const raw of procedimiento.pasos) {
    // Split ayuno if solid and liquid hours differ (R18)
    if (raw.ayuno && raw.ayuno.horas_solidos !== raw.ayuno.horas_liquidos) {
      const solidStart = addHours(paciente.inicio, -raw.ayuno.horas_solidos);
      const liqStart = addHours(paciente.inicio, -raw.ayuno.horas_liquidos);
      const items = [
        {
          id: `${raw.paso_id}-SOL`,
          title: 'Última comida sólida',
          text: `Después de esta hora no comas alimentos sólidos (${raw.ayuno.horas_solidos} h antes).`,
          offset: -raw.ayuno.horas_solidos,
          prog: solidStart,
        },
        {
          id: `${raw.paso_id}-LIQ`,
          title: 'Últimos líquidos',
          text: `Después de esta hora no tomes líquidos (${raw.ayuno.horas_liquidos} h antes).`,
          offset: -raw.ayuno.horas_liquidos,
          prog: liqStart,
        },
      ];
      for (const item of items) {
        const marca = paciente.marcas.find((m) => m.paso_id === item.id);
        const { confirmarRecepcion } = computeStepEscalation(
          item.id,
          item.title,
          item.prog,
          llegadaIso,
          Boolean(marca),
          ahoraIso
        );
        const antes = paciente.cambio_fecha?.pasos_antes?.[item.id];
        const cambio =
          antes && antes.inicio !== item.prog
            ? {
                antes_inicio: antes.inicio,
                ahora_inicio: item.prog,
              }
            : undefined;
        pasos.push({
          paso_id: item.id,
          titulo: item.title,
          texto_simple: item.text,
          tipo: raw.tipo,
          critico: true,
          desfase_horas: item.offset,
          programado: item.prog,
          confirmar_recepcion: confirmarRecepcion,
          cambio,
          glosario_terminos: raw.glosario_terminos ?? ['ayuno'],
          estado: marca
            ? 'hecho'
            : toUtcMs(item.prog) < ahoraMs
            ? 'vencido'
            : 'futuro',
          marca,
        });
      }
      continue;
    }

    const programado = addHours(paciente.inicio, raw.desfase_horas);
    const fin = raw.duracion_horas ? addHours(programado, raw.duracion_horas) : undefined;
    const marca = paciente.marcas.find((m) => m.paso_id === raw.paso_id);

    let texto = raw.texto_simple;
    if (raw.medicamento_desde_paciente) {
      texto = texto.replace('{medicamento}', paciente.medicamento.nombre);
    }

    const { confirmarRecepcion } = raw.critico
      ? computeStepEscalation(
          raw.paso_id,
          raw.titulo,
          programado,
          llegadaIso,
          Boolean(marca),
          ahoraIso
        )
      : { confirmarRecepcion: false };

    const antes = paciente.cambio_fecha?.pasos_antes?.[raw.paso_id];
    const cambio =
      antes && (antes.inicio !== programado || antes.fin !== fin)
        ? {
            antes_inicio: antes.inicio,
            antes_fin: antes.fin,
            ahora_inicio: programado,
            ahora_fin: fin,
          }
        : undefined;

    const recordatorio = PASOS_RECORDATORIO[raw.paso_id];
    let estado: PlanStep['estado'] = 'futuro';
    if (recordatorio && !marca) {
      estado = 'recordatorio';
    } else if (marca) {
      estado = 'hecho';
    } else if (fin && toUtcMs(programado) <= ahoraMs && ahoraMs <= toUtcMs(fin)) {
      estado = 'en_curso';
    } else if (toUtcMs(programado) < ahoraMs) {
      estado = 'vencido';
    }

    pasos.push({
      paso_id: raw.paso_id,
      titulo: raw.titulo,
      texto_simple: texto,
      tipo: raw.tipo,
      critico: raw.critico,
      recordatorio,
      desfase_horas: raw.desfase_horas,
      duracion_horas: raw.duracion_horas,
      programado,
      fin,
      confirmar_recepcion: confirmarRecepcion,
      cambio,
      glosario_terminos: raw.glosario_terminos ?? [],
      estado,
      marca,
    });
  }

  return pasos.sort((a, b) => {
    const diff = toUtcMs(a.programado) - toUtcMs(b.programado);
    if (diff !== 0) return diff;
    if (a.critico && !b.critico) return -1;
    if (!a.critico && b.critico) return 1;
    return a.paso_id.localeCompare(b.paso_id);
  });
}

export function buildAllRecordatorios(
  paciente: PacienteDemo,
  procedimiento: Procedimiento,
  ahoraIso: string
): Recordatorio[] {
  const plan = buildPlan(paciente, procedimiento, ahoraIso);
  const llegadaIso = getArrivalIso(paciente, procedimiento);
  const out: Recordatorio[] = [];
  for (const step of plan) {
    if (!step.critico || step.informativo) continue;
    const { recordatorios } = computeStepEscalation(
      step.paso_id,
      step.titulo,
      step.programado,
      llegadaIso,
      Boolean(step.marca),
      ahoraIso
    );
    out.push(...recordatorios);
  }
  return out.sort((a, b) => toUtcMs(a.programado) - toUtcMs(b.programado));
}

export function snapshotPasos(
  paciente: PacienteDemo,
  procedimiento: Procedimiento,
  ahoraIso: string
): Record<string, { inicio: string; fin?: string }> {
  const plan = buildPlan(paciente, procedimiento, ahoraIso);
  const map: Record<string, { inicio: string; fin?: string }> = {};
  for (const step of plan) {
    map[step.paso_id] = { inicio: step.programado, fin: step.fin };
  }
  return map;
}

/** La paciente solo marca los pasos que no son informativos ni recordatorios. */
export function esMarcable(step: PlanStep): boolean {
  return !step.informativo && !step.recordatorio;
}

export function getNextPendingStepGroup(plan: PlanStep[]): PlanStep[] {
  const actionable = plan.filter((p) => esMarcable(p) && p.estado !== 'hecho');
  if (actionable.length === 0) return [];
  // Prefer an in-progress multi-day step first if no earlier step is overdue critical
  const overdueCritical = actionable.filter((p) => p.critico && p.estado === 'vencido');
  const first = overdueCritical[0] ?? actionable[0];
  return actionable.filter((p) => p.programado === first.programado);
}

/**
 * Qué hacer en un paso, con la hora dentro de la frase. En los pasos de «no hacer» evita
 * que «Última comida · Desde las 00:30» se entienda como que hay que comer a esa hora.
 */
export function instruccionConHora(step: PlanStep): string {
  const inicio = /^Después de esta hora /;
  return inicio.test(step.texto_simple)
    ? step.texto_simple.replace(
        inicio,
        `Desde las ${formatHora(step.programado)} del ${formatDiaFecha(step.programado, false)} `
      )
    : step.texto_simple;
}

/** Id del pendiente «datos del acompañante», que no es un paso del plan. */
export const PENDIENTE_ACOMPANANTE = 'ACOMPANANTE';

export interface Pendiente {
  id: string;
  titulo: string;
  paso: PlanStep | null;
}

/** Todo lo que le falta al paciente, en orden: primero el siguiente paso, al final el acompañante. */
export function getPendientes(paciente: PacienteDemo, plan: PlanStep[]): Pendiente[] {
  const primero = getNextPendingStepGroup(plan)[0];
  const pasos = plan.filter((p) => esMarcable(p) && !p.marca);
  const ordenados = primero
    ? [primero, ...pasos.filter((p) => p.paso_id !== primero.paso_id)]
    : pasos;
  const lista: Pendiente[] = ordenados.map((p) => ({ id: p.paso_id, titulo: p.titulo, paso: p }));
  if (!paciente.familiar_que_ayuda) {
    const nombre = (paciente.acompanante_dia_cirugia?.nombre ?? '')
      .replace(/\s*\((acompañante )?fictici[ao]\)/i, '')
      .trim();
    lista.push({
      id: PENDIENTE_ACOMPANANTE,
      titulo: `Completa los datos de ${nombre || 'tu acompañante'}`,
      paso: null,
    });
  }
  return lista;
}

export function getOverdueCriticalSteps(plan: PlanStep[]): PlanStep[] {
  return plan.filter((p) => p.critico && !p.informativo && p.estado === 'vencido');
}

export function getActionableCounts(plan: PlanStep[]): {
  done: number;
  total: number;
  percent: number;
} {
  const actionable = plan.filter(esMarcable);
  const done = actionable.filter((p) => p.estado === 'hecho').length;
  const total = actionable.length;
  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

export function getMissingCriticalSteps(
  paciente: PacienteDemo,
  procedimiento: Procedimiento,
  ahoraIso: string
): PlanStep[] {
  return buildPlan(paciente, procedimiento, ahoraIso).filter(
    (p) => p.critico && !p.informativo && !p.marca
  );
}

// R7: Necesita ayuda = 0 < inicio - ahora <= 24 h y algún paso crítico sin marcar
export function needsNurseHelp(
  paciente: PacienteDemo,
  procedimiento: Procedimiento,
  ahoraIso: string
): boolean {
  const hoursRemaining = diffHours(ahoraIso, paciente.inicio);
  if (!(hoursRemaining > 0 && hoursRemaining <= 24)) return false;
  return getMissingCriticalSteps(paciente, procedimiento, ahoraIso).length > 0;
}

// R19 / R20: Llamadas de recordatorio activas (hora programada <= ahora)
export interface ReminderCallRow {
  paciente: PacienteDemo;
  procedimiento: Procedimiento;
  recordatorio: Recordatorio;
  step: PlanStep;
  yaVencida: boolean; // programado <= ahora
}

export function getReminderCallRows(
  pacientes: PacienteDemo[],
  ahoraIso: string,
  includeUpcoming = true
): ReminderCallRow[] {
  const ahoraMs = toUtcMs(ahoraIso);
  const rows: ReminderCallRow[] = [];

  for (const paciente of pacientes) {
    const proc = getProcedimiento(paciente.procedimiento_id);
    const plan = buildPlan(paciente, proc, ahoraIso);
    const recordatorios = buildAllRecordatorios(paciente, proc, ahoraIso);
    for (const rec of recordatorios) {
      if (rec.tipo !== 'llamada' || rec.estado === 'cancelado') continue;
      const yaVencida = toUtcMs(rec.programado) <= ahoraMs;
      if (!yaVencida && !includeUpcoming) continue;
      const step = plan.find((s) => s.paso_id === rec.paso_id);
      if (!step) continue;
      rows.push({ paciente, procedimiento: proc, recordatorio: rec, step, yaVencida });
    }
  }

  return rows.sort((a, b) => toUtcMs(a.recordatorio.programado) - toUtcMs(b.recordatorio.programado));
}

export function applyReschedule(
  paciente: PacienteDemo,
  nuevoInicio: string,
  motivo: string,
  ahoraIso: string
): { updated: PacienteDemo; previews: WhatsAppPreview[]; changedSteps: PlanStep[] } {
  const proc = getProcedimiento(paciente.procedimiento_id);
  const pasosAntes = snapshotPasos(paciente, proc, ahoraIso);

  const cambio: CambioFechaRecord = {
    inicio_anterior: paciente.inicio,
    inicio_nuevo: nuevoInicio,
    motivo: motivo.trim() || 'Cambio de programación',
    fecha_cambio: ahoraIso,
    visto: false,
    pasos_antes: pasosAntes,
  };

  const updated: PacienteDemo = {
    ...paciente,
    inicio: nuevoInicio,
    cambio_fecha: cambio,
  };

  const newPlan = buildPlan(updated, proc, ahoraIso);
  const changedSteps = newPlan.filter((s) => s.cambio);
  // El mensaje no explica qué cambió: entrega directo las fechas que rigen desde hoy.
  const proximosPasos = newPlan.filter(
    (s) => !s.informativo && toUtcMs(s.programado) >= toUtcMs(ahoraIso)
  );

  const previews = buildRescheduleWhatsApps(
    updated,
    proc,
    paciente.inicio,
    nuevoInicio,
    cambio.motivo,
    proximosPasos
  );

  return { updated, previews, changedSteps };
}

export function buildRescheduleWhatsApps(
  paciente: PacienteDemo,
  procedimiento: Procedimiento,
  _inicioAnterior: string,
  nuevoInicio: string,
  motivo: string,
  proximosPasos: PlanStep[]
): WhatsAppPreview[] {
  const limpiar = (n: string) => n.replace(/\s*\(fictici[ao]\)/i, '').trim();
  // Solo pasos con fecha y hora: sin recomendaciones ni «venir con acompañante».
  const conAcompanante = proximosPasos.some((s) => s.paso_id === 'S6');
  const listaFechas = proximosPasos
    .filter((s) => s.recordatorio !== 'recomendacion' && s.recordatorio !== 'obligatorio')
    .map((s) =>
      s.tipo === 'no hacer' && !s.fin
        ? `• ${s.titulo}: desde las ${formatHora(s.programado)} del ${formatDiaFecha(s.programado, false)}`
        : `• ${s.titulo}: ${formatFechaHoraCorta(s.programado)}`
    )
    .join('\n');

  const cirugia = procedimiento.nombre.charAt(0).toLowerCase() + procedimiento.nombre.slice(1);
  const pacienteNombre = limpiar(paciente.nombre_display).split(' ')[0];
  // Al acompañante se le habla de la cirugía del paciente, no de «tu cirugía».
  const baseMensaje = (saludo: string, cierre: string, aPaciente = true) =>
    `${saludo}\n` +
    `Te escribimos de ${ESTABLECIMIENTO.nombre}. La nueva fecha de ${aPaciente ? 'tu' : 'la'} ${cirugia}${aPaciente ? '' : ` de ${pacienteNombre}`} es el ${formatFechaHoraCompleta(nuevoInicio, false)}.\n` +
    `Motivo: ${motivo.charAt(0).toLowerCase() + motivo.slice(1)}.\n\n` +
    `${aPaciente ? 'Estas son tus nuevas fechas' : `Estas son las nuevas fechas de ${pacienteNombre}`}:\n${listaFechas}\n\n` +
    (conAcompanante && aPaciente
      ? 'Recuerda venir con un adulto que te acompañe. Es obligatorio.\n\n'
      : '') +
    `${cierre}\nSi tienes dudas, llámanos al ${ESTABLECIMIENTO.telefono_centro}.`;

  const previews: WhatsAppPreview[] = [
    {
      destinatario: limpiar(paciente.nombre_display),
      rol: 'Paciente',
      telefono: paciente.telefono,
      mensaje: baseMensaje(
        `Hola ${limpiar(paciente.nombre_display).split(' ')[0]},`,
        `Tu guía ya tiene estas fechas. Entra con tu código ${paciente.codigo_cirugia}.`
      ),
    },
  ];

  if (paciente.familiar_que_ayuda) {
    previews.push({
      destinatario: `${limpiar(paciente.familiar_que_ayuda.nombre)} (${paciente.familiar_que_ayuda.parentesco})`,
      rol: 'Acompañante',
      telefono: paciente.familiar_que_ayuda.telefono,
      mensaje: baseMensaje(
        `Hola ${limpiar(paciente.familiar_que_ayuda.nombre).split(' ')[0]},`,
        'Revisa la nueva hora de llegada en tu enlace de acompañante.',
        false
      ),
    });
  }

  for (const acomp of paciente.acompanantes_solo_ver) {
    if (!acomp.activo) continue;
    previews.push({
      destinatario: `${acomp.nombre} (${acomp.parentesco})`,
      rol: 'Acompañante (solo ver)',
      telefono: acomp.telefono,
      mensaje: baseMensaje(
        `Hola ${acomp.nombre},`,
        `La dirección es ${getDireccionCompleta()}.`,
        false
      ),
    });
  }

  return previews;
}

export function getShortStepActionPrompt(step: PlanStep): string {
  if (step.paso_id === 'S1') {
    return `¿Ya dejaste de tomar el medicamento indicado?`;
  }
  if (step.paso_id.startsWith('S4')) {
    return '¿Ya empezaste tu ayuno?';
  }
  if (step.paso_id === 'S5') {
    return '¿Ya llegaste al centro?';
  }
  if (step.paso_id === 'S7') {
    return '¿Ya tomaste la preparación de limpieza?';
  }
  return `¿Ya realizaste "${step.titulo}"?`;
}

export function getTipoLabel(tipo: PlanStep['tipo']): string {
  switch (tipo) {
    case 'hacer':
      return 'Algo que debes hacer';
    case 'no hacer':
      return 'Algo que no debes hacer';
    case 'llevar':
      return 'Algo que debes traer';
  }
}

export type StepFase = 'primero' | 'segundo';

/**
 * Orden solicitado por el usuario:
 * 1° (primero): medicamentos, ayuno, dieta y preparación de limpieza/ducha.
 * 2° (segundo): todo lo relacionado con lo que debes traer y tu llegada.
 */
export function getStepFase(step: PlanStep): StepFase {
  if (
    step.paso_id === 'S1' ||
    step.paso_id.startsWith('S4') ||
    step.paso_id === 'S8' ||
    step.paso_id === 'S7' ||
    step.paso_id === 'S3' ||
    step.paso_id === 'RETOMAR-MED'
  ) {
    return 'primero';
  }
  return 'segundo';
}

/**
 * R1: Describe en español claro cuánto tiempo antes o después de la cirugía corresponde un paso.
 */
export function formatDesfaseTexto(desfaseHoras: number): string {
  const abs = Math.abs(desfaseHoras);
  const sufijo = desfaseHoras < 0 ? 'antes' : 'después';

  if (abs === 0) return 'Al inicio de la cirugía';

  if (abs >= 48 && abs % 24 === 0) {
    const dias = Math.round(abs / 24);
    return `${dias} ${dias === 1 ? 'día' : 'días'} ${sufijo}`;
  }

  const horas = Math.floor(abs);
  const minutos = Math.round((abs - horas) * 60);

  if (horas === 0) {
    return `${minutos} minutos ${sufijo}`;
  }
  if (minutos === 0) {
    return `${horas} ${horas === 1 ? 'hora' : 'horas'} ${sufijo}`;
  }
  return `${horas} ${horas === 1 ? 'hora' : 'horas'} y ${minutos} minutos ${sufijo}`;
}

/**
 * Evita que el paciente marque por error un paso antes del día indicado.
 * Solo permite marcarlo el día programado o después (si quedó pendiente/vencido).
 */
export function isStepMarkableOnDate(step: PlanStep, ahoraIso: string): boolean {
  if (!esMarcable(step)) return false;
  return diffCalendarDays(ahoraIso, step.programado) <= 0;
}

