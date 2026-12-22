// America/Santiago wall-clock arithmetic independent of user device timezone.
// All timestamps use local Santiago format: "YYYY-MM-DDTHH:mm"

const DIAS = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export interface LocalParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
}

export function parseLocal(iso: string): LocalParts {
  const [datePart, timePart = '00:00'] = iso.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  return {
    year: y,
    month: m,
    day: d,
    hour: hh ?? 0,
    minute: mm ?? 0,
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toUtcMs(iso: string): number {
  const p = parseLocal(iso);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
}

export function fromUtcMs(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

export function addHours(iso: string, hours: number): string {
  return fromUtcMs(toUtcMs(iso) + Math.round(hours * 60) * 60_000);
}

export function addDays(iso: string, days: number): string {
  const p = parseLocal(iso);
  const ms = Date.UTC(p.year, p.month - 1, p.day + days, p.hour, p.minute, 0, 0);
  return fromUtcMs(ms);
}

export function setTime(iso: string, hour: number, minute: number): string {
  const p = parseLocal(iso);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(hour)}:${pad2(minute)}`;
}

export function diffHours(fromIso: string, toIso: string): number {
  return (toUtcMs(toIso) - toUtcMs(fromIso)) / 3_600_000;
}

export function diffCalendarDays(fromIso: string, toIso: string): number {
  const a = parseLocal(fromIso);
  const b = parseLocal(toIso);
  const aMs = Date.UTC(a.year, a.month - 1, a.day);
  const bMs = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((bMs - aMs) / 86_400_000);
}

export function getDayOfWeek(iso: string): number {
  const p = parseLocal(iso);
  return new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(); // 0=Sun..6=Sat
}

export function getDateKey(iso: string): string {
  return iso.slice(0, 10);
}

export function formatHora(iso: string): string {
  const p = parseLocal(iso);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function formatDiaFecha(iso: string, includeYear = false): string {
  const p = parseLocal(iso);
  const dow = DIAS[getDayOfWeek(iso)];
  const mes = MESES[p.month - 1];
  return includeYear
    ? `${dow} ${p.day} de ${mes} de ${p.year}`
    : `${dow} ${p.day} de ${mes}`;
}

/** CA1: «Desde las 00:30 del martes 12 de enero» para pasos de «no hacer» (ayuno, dieta, medicamento). */
export function formatDesdeLas(iso: string): string {
  return `Desde las ${formatHora(iso)} del ${formatDiaFecha(iso, false)}`;
}

/** Aclara las horas de madrugada, que se confunden fácil con la noche siguiente. */
export function aclararMadrugada(iso: string): string | null {
  if (parseLocal(iso).hour >= 6) return null;
  const hoy = getDayOfWeek(iso);
  return `Es de madrugada: la noche del ${DIAS[(hoy + 6) % 7]} al ${DIAS[hoy]}.`;
}

export function formatFechaHoraCompleta(iso: string, includeYear = true): string {
  return `${formatDiaFecha(iso, includeYear)} a las ${formatHora(iso)}`;
}

export function formatFechaHoraCorta(iso: string): string {
  const p = parseLocal(iso);
  const dow = DIAS[getDayOfWeek(iso)];
  const mes = MESES[p.month - 1];
  return `${dow} ${p.day} de ${mes}, ${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatCountdownText(ahoraIso: string, inicioIso: string): {
  etiqueta: string;
  frase: string;
  dias: number;
} {
  const dias = diffCalendarDays(ahoraIso, inicioIso);
  const fechaHora = formatFechaHoraCompleta(inicioIso, true);
  if (dias > 1) {
    return {
      etiqueta: `Faltan ${dias} días`,
      frase: `Para tu cirugía, programada para el ${fechaHora}.`,
      dias,
    };
  }
  if (dias === 1) {
    return {
      etiqueta: 'Mañana',
      frase: `Es tu cirugía, programada para el ${fechaHora}.`,
      dias,
    };
  }
  if (dias === 0) {
    return {
      etiqueta: 'Hoy',
      frase: `Es tu cirugía, programada para el ${fechaHora}.`,
      dias,
    };
  }
  return {
    etiqueta: 'Ya pasó',
    frase: `Tu cirugía fue el ${fechaHora}.`,
    dias,
  };
}

export function getDatePartsLabel(iso: string): {
  diaSemana: string;
  dia: number;
  mes: string;
  anio: number;
  hora: string;
} {
  const p = parseLocal(iso);
  return {
    diaSemana: capitalize(DIAS[getDayOfWeek(iso)]),
    dia: p.day,
    mes: capitalize(MESES[p.month - 1]),
    anio: p.year,
    hora: `${pad2(p.hour)}:${pad2(p.minute)}`,
  };
}

