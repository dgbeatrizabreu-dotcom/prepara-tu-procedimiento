import { ESTABLECIMIENTO, getDireccionCompleta, ZONA_HORARIA } from '../data/seed';
import { PlanStep, Procedimiento } from '../types';
import { addHours, parseLocal } from './dateTime';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIcsLocal(iso: string): string {
  const p = parseLocal(iso);
  return `${p.year}${pad2(p.month)}${pad2(p.day)}T${pad2(p.hour)}${pad2(p.minute)}00`;
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function buildIcsContent(
  steps: PlanStep[],
  procedimiento: Procedimiento,
  codigoCirugia: string
): string {
  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(
    now.getUTCDate()
  )}T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`;

  const location = escapeIcs(`${ESTABLECIMIENTO.nombre} — ${getDireccionCompleta()}`);

  const events = steps.map((step) => {
    const startIso = step.programado;
    const endIso = step.fin ?? addHours(step.programado, 0.5);
    const uid = `${codigoCirugia}-${step.paso_id}@prepara-tu-procedimiento.cl`;
    const summary = escapeIcs(
      `${step.critico ? 'Importante: ' : ''}${step.titulo} (${procedimiento.nombre})`
    );
    const description = escapeIcs(
      `${step.texto_simple}\n\nTeléfono centro (ficticio): ${ESTABLECIMIENTO.telefono_centro}\nAviso: Datos ficticios, instrucciones de ejemplo.`
    );

    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;TZID=${ZONA_HORARIA}:${toIcsLocal(startIso)}`,
      `DTEND;TZID=${ZONA_HORARIA}:${toIcsLocal(endIso)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Recordatorio: ${escapeIcs(step.titulo)}`,
      'TRIGGER:-PT30M',
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Prepara tu procedimiento//MVP//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-TIMEZONE:${ZONA_HORARIA}`,
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');
}

/** Datos de un evento para el calendario del teléfono. */
export interface EventoCalendario {
  titulo: string;
  inicio: string; // YYYY-MM-DDTHH:mm, hora de Santiago
  fin: string;
  detalle: string;
}

export function eventoDePaso(step: PlanStep, procedimiento: Procedimiento): EventoCalendario {
  return {
    titulo: `${step.critico ? 'Importante: ' : ''}${step.titulo} (${procedimiento.nombre})`,
    inicio: step.programado,
    fin: step.fin ?? addHours(step.programado, 0.5),
    detalle: `${step.texto_simple}\n\nTeléfono del centro: ${ESTABLECIMIENTO.telefono_centro}`,
  };
}

function esIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1);
}

/**
 * Abre el calendario del teléfono con el evento listo para guardar; no descarga archivos.
 * iPhone: Calendario de Apple abre su hoja «Agregar evento».
 * Android y computador: Google Calendar (en Android abre la app de Calendario).
 */
export function abrirEnCalendario(evento: EventoCalendario): void {
  const lugar = `${ESTABLECIMIENTO.nombre}, ${getDireccionCompleta()}`;
  if (esIOS()) {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Prepara tu procedimiento//ES',
      'BEGIN:VEVENT',
      `UID:${evento.inicio}-${Math.random().toString(36).slice(2)}@prepara-tu-procedimiento`,
      `DTSTART;TZID=${ZONA_HORARIA}:${toIcsLocal(evento.inicio)}`,
      `DTEND;TZID=${ZONA_HORARIA}:${toIcsLocal(evento.fin)}`,
      `SUMMARY:${escapeIcs(evento.titulo)}`,
      `DESCRIPTION:${escapeIcs(evento.detalle)}`,
      `LOCATION:${escapeIcs(lugar)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(evento.titulo)}`,
      'TRIGGER:-PT30M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    window.open(`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`, '_blank');
    return;
  }
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evento.titulo,
    dates: `${toIcsLocal(evento.inicio)}/${toIcsLocal(evento.fin)}`,
    ctz: ZONA_HORARIA,
    details: evento.detalle,
    location: lugar,
  });
  window.open(`https://calendar.google.com/calendar/render?${params.toString()}`, '_blank', 'noopener');
}
