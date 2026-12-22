import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  MapPin,
  Pencil,
  Share2,
  Stethoscope,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { FlujoHeader, FlujoInfo } from './FlujoPendientes';
import { CHECKLIST_INGRESO, ESTABLECIMIENTO, getDireccionCompleta, nombreVisible } from '../data/seed';
import { PacienteDemo, PlanStep, Procedimiento, ScreenRoute } from '../types';
import {
  capitalize,
  formatCountdownText,
  formatFechaHoraCompleta,
  formatFechaHoraCorta,
} from '../utils/dateTime';
import { getArrivalIso } from '../utils/engine';
import { avisoRun, cleanRun, formatRun } from '../utils/run';
import { avisoTelefono, formatTelefono } from '../utils/telefono';
import { RunInput } from './RunInput';
import { ChangedLabel, CriticalLabel } from './StatusText';
import { esCirugia, useTerminos } from '../utils/terminos';

export interface AcompananteDatos {
  nombre: string;
  run: string;
  telefono: string;
  parentesco: string;
  correo?: string;
}

const PARENTESCOS = [
  'hija',
  'hijo',
  'esposa',
  'esposo',
  'pareja',
  'hermana',
  'hermano',
  'madre',
  'padre',
  'amistad',
  'otro',
];

const BACK_BUTTON =
  'inline-flex min-h-[44px] items-center gap-2 text-base font-medium text-[#5b46d6] hover:underline';
const FIELD =
  'mt-1.5 block w-full min-h-[48px] rounded-2xl border border-[#c8bfe8] bg-white px-3.5 text-base text-[#171429]';
const FIELD_AVISO = 'border-[#991b1b]! bg-[#fef2f2]!';
// Acciones que solo existen para recorrer la demo: van en grises, como la barra de demo.
const DEMO_ACTION =
  'w-full min-h-[48px] rounded-2xl border border-dashed border-[#8a8a8a] bg-[#f5f5f5] px-4 py-2.5 text-base font-semibold text-[#262626] hover:bg-[#ebebeb]';

/** Acompañante que informó el centro (pacientes_demo.json → acompanante). */
function acompananteFicha(paciente: PacienteDemo): { nombre: string; parentesco: string } | null {
  const a = paciente.acompanante_dia_cirugia;
  return a?.nombre ? { nombre: nombreVisible(a.nombre), parentesco: a.parentesco } : null;
}

function nombreInvitado(paciente: PacienteDemo): string {
  return (
    acompananteFicha(paciente)?.nombre ||
    nombreVisible(paciente.invitacion_pendiente?.nombre ?? '') ||
    'tu acompañante'
  );
}

type CampoAcompanante = 'nombre' | 'run' | 'tel';

// Validación común para el formulario del paciente y el del acompañante.
function avisosAcompanante(data: AcompananteDatos): Record<CampoAcompanante, string | null> {
  return {
    nombre: data.nombre.trim() ? null : 'Falta el nombre. Escríbelo para continuar.',
    run: avisoRun(data.run),
    tel: avisoTelefono(data.telefono),
  };
}

/** Lleva a la persona al primer campo incompleto. Devuelve false si no falta nada. */
function irAlPrimerAviso(idPrefix: string, data: AcompananteDatos): boolean {
  const avisos = avisosAcompanante(data);
  const campo = (['nombre', 'run', 'tel'] as const).find((c) => avisos[c]);
  if (!campo) return false;
  document.getElementById(`${idPrefix}-${campo}`)?.focus();
  return true;
}

function AvisoCampo({ id, texto }: { id: string; texto: string | null }) {
  return (
    <div id={id} role="status">
      {texto && (
        <p className="mt-1.5 flex items-start gap-2 text-base font-medium text-[#991b1b]">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0">{texto}</span>
        </p>
      )}
    </div>
  );
}

function AcompananteFields({
  idPrefix,
  data,
  onChange,
  voz,
  mostrarAvisos,
}: {
  idPrefix: string;
  data: AcompananteDatos;
  onChange: (next: AcompananteDatos) => void;
  voz: 'paciente' | 'acompanante';
  /** true después de intentar guardar: muestra todos los avisos. */
  mostrarAvisos: boolean;
}) {
  const tx = useTerminos();
  // El aviso aparece al salir del campo, no mientras se escribe por primera vez.
  const [visitado, setVisitado] = useState({ run: false, tel: false });
  const avisos = avisosAcompanante(data);
  const avisoNombre = mostrarAvisos ? avisos.nombre : null;
  const runVacio = cleanRun(data.run).length === 0;
  const telVacio = /^(\+?56)?\s*9?\s*$/.test(data.telefono.trim());
  const avisoDelRun = mostrarAvisos || (visitado.run && !runVacio) ? avisos.run : null;
  const avisoDelTel = mostrarAvisos || (visitado.tel && !telVacio) ? avisos.tel : null;
  const set = (key: keyof AcompananteDatos) => (value: string) =>
    onChange({ ...data, [key]: value });
  const suyo = voz === 'paciente' ? 'su' : 'tu';
  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-nombre`} className="block text-base font-semibold text-[#171429]">
          {voz === 'paciente' ? 'Nombre de tu acompañante' : 'Tu nombre'}
        </label>
        <input
          id={`${idPrefix}-nombre`}
          type="text"
          autoComplete="off"
          value={data.nombre}
          onChange={(e) => set('nombre')(e.target.value)}
          placeholder="Ej: Rosa Pérez"
          aria-invalid={Boolean(avisoNombre)}
          aria-describedby={`${idPrefix}-nombre-aviso`}
          className={`${FIELD} ${avisoNombre ? FIELD_AVISO : ''}`}
        />
        <AvisoCampo id={`${idPrefix}-nombre-aviso`} texto={avisoNombre} />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-run`} className="block text-base font-semibold text-[#171429]">
          {voz === 'paciente' ? 'RUN de tu acompañante' : 'Tu RUN'}
        </label>
        <p id={`${idPrefix}-run-ayuda`} className="text-base text-[#6c6885]">
          Escribe los números seguidos: los puntos y el guion se ponen solos. Si termina en K,
          escríbela al final.
        </p>
        <RunInput
          id={`${idPrefix}-run`}
          describedBy={`${idPrefix}-run-aviso ${idPrefix}-run-ayuda`}
          invalid={Boolean(avisoDelRun)}
          onBlur={() => setVisitado((v) => ({ ...v, run: true }))}
          value={data.run}
          onChange={set('run')}
          className={`${FIELD} font-mono tabular-nums ${avisoDelRun ? FIELD_AVISO : ''}`}
        />
        <AvisoCampo id={`${idPrefix}-run-aviso`} texto={avisoDelRun} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-par`} className="block text-base font-semibold text-[#171429]">
            {voz === 'paciente' ? '¿Qué relación tiene contigo?' : tx('¿Qué relación tienes con la persona que se opera?')}
          </label>
          <select
            id={`${idPrefix}-par`}
            value={data.parentesco}
            onChange={(e) => set('parentesco')(e.target.value)}
            className={FIELD}
          >
            {PARENTESCOS.map((p) => (
              <option key={p} value={p}>
                {capitalize(p)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-tel`} className="block text-base font-semibold text-[#171429]">
            {voz === 'paciente' ? 'Su teléfono' : 'Tu teléfono'}</label>
          <input
            id={`${idPrefix}-tel`}
            type="tel"
            autoComplete="off"
            value={data.telefono}
            onChange={(e) => set('telefono')(e.target.value)}
            onBlur={() => setVisitado((v) => ({ ...v, tel: true }))}
            aria-invalid={Boolean(avisoDelTel)}
            aria-describedby={`${idPrefix}-tel-aviso`}
            className={`${FIELD} font-mono tabular-nums ${avisoDelTel ? FIELD_AVISO : ''}`}
          />
          <AvisoCampo id={`${idPrefix}-tel-aviso`} texto={avisoDelTel} />
        </div>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-correo`} className="block text-base font-semibold text-[#171429]">
          Correo (opcional)
        </label>
        <input
          id={`${idPrefix}-correo`}
          type="email"
          autoComplete="off"
          value={data.correo ?? ''}
          onChange={(e) => set('correo')(e.target.value)}
          placeholder="ejemplo@correo.cl"
          className={FIELD}
        />
        <p className="mt-1 text-base text-[#6c6885]">
          Usaremos {suyo} teléfono para avisar{voz === 'paciente' ? 'le' : 'te'}{tx(' si cambia la fecha o la hora de la cirugía.')}
        </p>
      </div>
    </>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="flex items-start gap-2.5 rounded-2xl border border-[#fca5a5] bg-[#fef2f2] p-3.5 text-base text-[#991b1b]"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

// Screen 3: Familia — registro obligatorio del acompañante
interface FamilyScreenProps {
  paciente: PacienteDemo;
  onNavigate: (route: ScreenRoute) => void;
  onCreateShareLink: () => void;
}

export function FamilyScreen({ paciente, onNavigate, onCreateShareLink }: FamilyScreenProps) {
  const tx = useTerminos();
  const acomp = paciente.familiar_que_ayuda;
  const ficha = acompananteFicha(paciente);
  const inv =
    paciente.invitacion_pendiente && paciente.invitacion_pendiente.estado === 'pendiente'
      ? paciente.invitacion_pendiente
      : null;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">Tu acompañante</h1>
        <p className="text-base text-[#4e4a66] leading-relaxed">
          Es obligatorio venir con un adulto que te acompañe y te lleve de vuelta a casa. Con sus datos podremos avisarle si cambia la
          fecha.
        </p>
      </div>

      <section className="soft-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold leading-snug text-[#171429]">{tx('Acompañante del día de la cirugía')}</h2>
          {acomp ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-3 py-1 text-base font-semibold text-[#166534]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Registrado
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-[#fdba74] bg-[#fff7ed] px-3 py-1 text-base font-semibold text-[#9a3412]">
              {ficha ? 'Faltan su RUN y teléfono' : 'Obligatorio · Faltan sus datos'}
            </span>
          )}
        </div>

        {!acomp && ficha && (
          <div className="flex items-center gap-3 rounded-2xl border border-[#e2dbf9] bg-[#f5f3fc] p-4">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5b46d6] text-white"
              aria-hidden="true"
            >
              <UserRound className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-semibold leading-snug text-[#171429]">{ficha.nombre}</p>
              <p className="text-base text-[#4e4a66]">
                {capitalize(ficha.parentesco)} · Según tu ficha
              </p>
            </div>
          </div>
        )}

        {acomp ? (
          <>
            <div className="rounded-2xl border border-[#e2dbf9] bg-[#f5f3fc] p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5b46d6] text-white"
                  aria-hidden="true"
                >
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-lg font-semibold leading-snug text-[#171429]">{acomp.nombre}</p>
                  <p className="text-base text-[#4e4a66]">{capitalize(acomp.parentesco)}</p>
                </div>
              </div>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 text-base">
                <div>
                  <dt className="text-[#6c6885]">RUN</dt>
                  <dd className="font-mono font-semibold text-[#171429] tabular-nums">{acomp.run}</dd>
                </div>
                <div>
                  <dt className="text-[#6c6885]">Teléfono</dt>
                  <dd className="font-mono font-semibold text-[#171429] tabular-nums">
                    {acomp.telefono}
                  </dd>
                </div>
                {acomp.correo && (
                  <div className="sm:col-span-2">
                    <dt className="text-[#6c6885]">Correo</dt>
                    <dd className="font-semibold text-[#171429] break-all">{acomp.correo}</dd>
                  </div>
                )}
              </dl>
              <p className="text-base text-[#4e4a66] tabular-nums">
                {acomp.registrado_por === 'acompanante'
                  ? `Completado por ${acomp.nombre} desde el enlace`
                  : 'Registrado por ti'}{' '}
                el {formatFechaHoraCorta(acomp.registrado_en)}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('family-invite')}
                className="min-h-[48px] inline-flex items-center gap-2 rounded-full bg-[#5b46d6] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#4a37ba]"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Editar datos</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('family-remove')}
                className="min-h-[48px] inline-flex items-center gap-2 rounded-full border border-[#c8bfe8] bg-white px-5 py-2.5 text-base font-semibold text-[#171429] hover:bg-[#f7f6fc]"
              >
                <span>Cambiar acompañante</span>
              </button>
            </div>
          </>
        ) : inv ? (
          <>
            <div className="rounded-2xl border border-[#e2dbf9] bg-[#f5f3fc] p-4 sm:p-5 space-y-2">
              <p className="flex items-center gap-2 text-base font-semibold text-[#171429]">
                <Clock className="h-5 w-5 shrink-0 text-[#5b46d6]" aria-hidden="true" />
                <span>Esperando los datos de {nombreInvitado(paciente)}</span>
              </p>
              <p className="text-base text-[#4e4a66] leading-relaxed">
                Ya le enviaste el enlace. Cuando complete sus datos, los verás aquí.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('family-share')}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#5b46d6] px-4 py-2 text-base font-semibold text-white hover:bg-[#4a37ba]"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Ver enlace</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('family-invite')}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-[#c8bfe8] bg-white px-4 py-2 text-base font-semibold text-[#171429] hover:bg-[#f7f6fc]"
                >
                  <UserPlus className="h-4 w-4 text-[#5b46d6]" aria-hidden="true" />
                  <span>Prefiero escribir sus datos yo</span>
                </button>
              </div>
            </div>
            <button type="button" onClick={() => onNavigate('invite-landing')} className={DEMO_ACTION}>
              Demo: ver lo que recibe {nombreInvitado(paciente)} al abrir el enlace
            </button>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-base font-semibold text-[#171429]">
              {ficha
                ? `Completa los datos de ${ficha.nombre} para avisarle si cambia la fecha:`
                : '¿Cómo quieres agregar sus datos?'}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onCreateShareLink}
                className="rounded-2xl border border-[#cfc6f5] bg-[#efebfc] p-4 text-left hover:bg-[#e5defa] transition-colors space-y-2 min-h-[120px]"
              >
                <Share2 className="h-6 w-6 text-[#5b46d6]" aria-hidden="true" />
                <span className="block text-base font-bold text-[#171429]">
                  {ficha ? `Enviarle un enlace a ${ficha.nombre}` : 'Enviarle un enlace'}
                </span>
                <span className="block text-base text-[#4e4a66]">
                  Completará sus datos desde su propio teléfono.
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('family-invite')}
                className="rounded-2xl border border-[#e7e3f4] bg-white p-4 text-left hover:bg-[#f7f6fc] transition-colors space-y-2 min-h-[120px]"
              >
                <UserPlus className="h-6 w-6 text-[#5b46d6]" aria-hidden="true" />
                <span className="block text-base font-bold text-[#171429]">
                  Escribir sus datos yo
                </span>
                <span className="block text-base text-[#4e4a66]">
                  Necesitas su nombre, RUN y teléfono.
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      <p className="text-base text-[#4e4a66] leading-relaxed px-1">
        Tu acompañante podrá ver cuándo llegar, dónde y qué traer. Los pasos los marcas solo tú.
      </p>
    </div>
  );
}

// Screen 3.1: El paciente agrega o edita los datos del acompañante
interface CompanionFormScreenProps {
  paciente: PacienteDemo;
  onSubmit: (data: AcompananteDatos) => void;
  onBack: () => void;
  flujo?: FlujoInfo;
}

export function CompanionFormScreen({ paciente, onSubmit, onBack, flujo }: CompanionFormScreenProps) {
  const tx = useTerminos();
  const actual = paciente.familiar_que_ayuda;
  const ficha = acompananteFicha(paciente);
  const [data, setData] = useState<AcompananteDatos>({
    nombre: actual?.nombre ?? ficha?.nombre ?? '',
    run: actual?.run ?? '',
    telefono: actual?.telefono ?? '+56 9 ',
    parentesco: actual?.parentesco ?? ficha?.parentesco ?? 'hija',
    correo: actual?.correo ?? '',
  });
  const [intentado, setIntentado] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIntentado(true);
    if (irAlPrimerAviso('acp', data)) return;
    onSubmit({
      nombre: data.nombre.trim(),
      run: formatRun(data.run),
      telefono: formatTelefono(data.telefono),
      parentesco: data.parentesco,
      correo: data.correo?.trim() || undefined,
    });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <button type="button" onClick={onBack} className={BACK_BUTTON}>
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>Volver</span>
      </button>

      {flujo && <FlujoHeader flujo={flujo} />}

      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
          {actual ? 'Editar datos de tu acompañante' : 'Datos de tu acompañante'}
        </h1>
        <p className="text-base text-[#4e4a66]">
          {tx('Los guardaremos en tu ficha para el día de la cirugía.')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="soft-card rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <AcompananteFields
          idPrefix="acp"
          data={data}
          onChange={setData}
          voz="paciente"
          mostrarAvisos={intentado}
        />
        <button
          type="submit"
          onMouseDown={(e) => e.preventDefault()}
          className="w-full min-h-[52px] rounded-full bg-[#5b46d6] px-5 py-3 text-base font-semibold text-white hover:bg-[#4a37ba]"
        >
          {flujo ? 'Guardar y terminar' : 'Guardar sus datos'}
        </button>
      </form>
    </div>
  );
}

// Screen 3.2: Compartir el enlace para que el acompañante complete sus datos
interface FamilyShareScreenProps {
  paciente: PacienteDemo;
  onBack: () => void;
  onOpenInviteDemo: () => void;
}

export function FamilyShareScreen({ paciente, onBack, onOpenInviteDemo }: FamilyShareScreenProps) {
  const tx = useTerminos();
  const [copied, setCopied] = useState(false);
  const inv = paciente.invitacion_pendiente;
  const destinatario = nombreInvitado(paciente);
  const link = `https://prepara-tu-procedimiento.cl/inv/${inv?.token ?? paciente.codigo_cirugia}`;
  const mensajeWa = encodeURIComponent(
    tx(`Hola, necesito que me acompañes el día de mi cirugía. Por favor, completa tus datos en este enlace (simulado): ${link}`)
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // En marcos restringidos el portapapeles puede fallar; el enlace queda visible para copiarlo.
    }
    setCopied(true);
    
  };

  return (
    <div className="max-w-2xl space-y-6">
      <button type="button" onClick={onBack} className={BACK_BUTTON}>
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>Volver</span>
      </button>

      <div className="soft-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5 text-[#166534]">
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">El enlace para tu acompañante está listo</h1>
        </div>
        <p className="text-base text-[#4e4a66]">
          Envíalo a <strong className="text-[#171429]">{destinatario}</strong> para que complete su nombre, RUN y teléfono. Cuando lo haga, los guardaremos en tu ficha.
        </p>

        <div className="select-all rounded-2xl bg-[#f7f6fc] border border-[#e7e3f4] p-3.5 font-mono text-base break-all text-[#171429]">
          {link}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-4 py-2.5 text-base font-semibold text-white hover:bg-[#4a37ba]"
          >
            {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
            <span>{copied ? 'Enlace copiado' : 'Copiar enlace'}</span>
          </button>
          <a
            href={`https://wa.me/?text=${mensajeWa}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-[#5b46d6] bg-white px-4 py-2.5 text-base font-semibold text-[#5b46d6] hover:bg-[#efebfc]"
          >
            <Share2 className="h-5 w-5" aria-hidden="true" />
            <span>Enviar por WhatsApp</span>
          </a>
        </div>

        <button type="button" onClick={onOpenInviteDemo} className={DEMO_ACTION}>
          Demo: ver lo que recibe {destinatario} al abrir el enlace
        </button>
      </div>
    </div>
  );
}

// Screen 3.3: Cambiar (quitar) al acompañante
interface FamilyRemoveScreenProps {
  paciente: PacienteDemo;
  onConfirm: () => void;
  onCancel: () => void;
}

export function FamilyRemoveScreen({ paciente, onConfirm, onCancel }: FamilyRemoveScreenProps) {
  const acomp = paciente.familiar_que_ayuda;
  return (
    <div className="max-w-xl space-y-6">
      <div className="soft-card rounded-3xl p-6 space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
          ¿Quieres cambiar a {acomp?.nombre ?? 'tu acompañante'}?
        </h1>
        <p className="text-base text-[#4e4a66]">
          Borraremos sus datos y ya no recibirá avisos. Después tendrás que agregar a otra persona, porque es obligatorio venir con alguien.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] rounded-full bg-[#991b1b] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#7f1d1d]"
          >
            Sí, agregar a otra persona
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-full border border-[#e7e3f4] bg-white px-5 py-2.5 text-base font-medium text-[#171429] hover:bg-[#f7f6fc]"
          >
            No, dejar todo igual
          </button>
        </div>
      </div>
    </div>
  );
}

// Screen 5: Lo que ve el acompañante al abrir el enlace
interface InviteLandingScreenProps {
  paciente: PacienteDemo;
  procedimiento: Procedimiento;
  onContinue: () => void;
  onBack: () => void;
}

export function InviteLandingScreen({
  paciente,
  procedimiento,
  onContinue,
  onBack,
}: InviteLandingScreenProps) {
  const tx = useTerminos();
  const inv = paciente.invitacion_pendiente;
  const expiredOrRevoked = !inv || inv.estado === 'revocada' || inv.estado === 'vencida';
  const yaRegistrado = Boolean(paciente.familiar_que_ayuda);
  const nombrePaciente = paciente.nombre_display.replace(/\s*\(fictici[ao]\)/i, '').trim();

  return (
    <div className="max-w-2xl space-y-6">
      <button type="button" onClick={onBack} className={BACK_BUTTON}>
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>Volver a la guía de {nombrePaciente}</span>
      </button>

      <div className="soft-card rounded-3xl p-6 space-y-4">
        <UserRound className="h-8 w-8 text-[#5b46d6]" aria-hidden="true" />
        {expiredOrRevoked || yaRegistrado ? (
          <>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
              Este enlace ya no está disponible
            </h1>
            <p className="text-base text-[#4e4a66]">
              {yaRegistrado
                ? tx('Esta cirugía ya tiene un acompañante.')
                : 'El enlace venció o fue reemplazado.'}{' '}
              Si necesitas ayuda, llama al{' '}
              <span className="font-mono tabular-nums">{ESTABLECIMIENTO.telefono_centro}</span>.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
              {nombrePaciente} quiere que seas su acompañante
            </h1>
            <p className="text-base text-[#4e4a66]">
              Procedimiento: <strong className="text-[#171429]">{procedimiento.nombre}</strong>{' '}
              ({formatFechaHoraCompleta(paciente.inicio, true)}) en{' '}
              {ESTABLECIMIENTO.nombre}.
            </p>
            <p className="text-base text-[#4e4a66]">
              Completa tus datos para poder avisarte si cambia la fecha. Después verás cuándo llegar, dónde y qué traer.
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="w-full sm:w-auto min-h-[52px] rounded-full bg-[#5b46d6] px-6 py-3 text-base font-semibold text-white hover:bg-[#4a37ba]"
            >
              Completar mis datos
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// Screen 5.1: El acompañante completa sus datos (Norma Técnica N°231, RUN tipo 1)
interface InviteRegisterScreenProps {
  paciente: PacienteDemo;
  onRegister: (data: AcompananteDatos) => void;
  onBack: () => void;
}

export function InviteRegisterScreen({ paciente, onRegister, onBack }: InviteRegisterScreenProps) {
  const tx = useTerminos();
  const inv = paciente.invitacion_pendiente;
  const [data, setData] = useState<AcompananteDatos>({
    nombre: inv?.nombre ?? '',
    run: '',
    telefono: inv?.telefono || '+56 9 ',
    parentesco: inv?.parentesco || acompananteFicha(paciente)?.parentesco || 'hija',
    correo: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [intentado, setIntentado] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (paciente.familiar_que_ayuda) {
      setError(
        tx(`Esta cirugía ya tiene un acompañante: ${paciente.familiar_que_ayuda.nombre}. Si es un error, pídele a ${nombreVisible(paciente.nombre_display).split(' ')[0]} que lo cambie.`)
      );
      return;
    }
    setIntentado(true);
    if (irAlPrimerAviso('inv', data)) return;
    setError(null);
    onRegister({
      nombre: data.nombre.trim(),
      run: formatRun(data.run),
      telefono: formatTelefono(data.telefono),
      parentesco: data.parentesco,
      correo: data.correo?.trim() || undefined,
    });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <button type="button" onClick={onBack} className={BACK_BUTTON}>
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>Volver</span>
      </button>

      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">Tus datos de acompañante</h1>
        <p className="text-base text-[#4e4a66]">
          {tx('Código de cirugía:')}{' '}
          <span className="font-mono font-semibold tabular-nums">{paciente.codigo_cirugia}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="soft-card rounded-3xl p-5 sm:p-6 space-y-4">
        <AcompananteFields
          idPrefix="inv"
          data={data}
          onChange={(next) => {
            setData(next);
            if (error) setError(null);
          }}
          voz="acompanante"
          mostrarAvisos={intentado}
        />
        {error && <ErrorBox message={error} />}
        <button
          type="submit"
          onMouseDown={(e) => e.preventDefault()}
          className="w-full min-h-[52px] rounded-full bg-[#5b46d6] px-5 py-3 text-base font-semibold text-white hover:bg-[#4a37ba]"
        >
          Guardar mis datos
        </button>
        <p className="text-base text-[#6c6885]">
          Guardaremos tus datos en la ficha de {nombreVisible(paciente.nombre_display).split(' ')[0]}. Esta es una demo: usa solo datos ficticios.
        </p>
      </form>
    </div>
  );
}

// Screen 6: Vista acompañante (solo lectura, sin casillas — HU4, R3, R9, CA13)
interface CompanionScreenProps {
  paciente: PacienteDemo;
  procedimiento: Procedimiento;
  plan: PlanStep[];
  ahora: string;
  onOpenSurgeryDay: () => void;
}

export function CompanionScreen({
  paciente,
  procedimiento,
  plan,
  ahora,
  onOpenSurgeryDay,
}: CompanionScreenProps) {
  const tx = useTerminos();
  const countdown = formatCountdownText(ahora, paciente.inicio);
  // Útiles de aseo y zapatillas solo se piden en cirugías, igual que en la guía del paciente.
  const queTraer = esCirugia(procedimiento)
    ? CHECKLIST_INGRESO
    : CHECKLIST_INGRESO.filter((item) => item.id !== 'aseo' && item.id !== 'zapatillas');
  const arrivalIso = getArrivalIso(paciente, procedimiento);
  const importantSteps = plan.filter((s) => s.critico && !s.informativo);
  const nombrePaciente = nombreVisible(paciente.nombre_display).split(' ')[0];
  const quien = paciente.familiar_que_ayuda
    ? { nombre: nombreVisible(paciente.familiar_que_ayuda.nombre).split(' ')[0], parentesco: paciente.familiar_que_ayuda.parentesco }
    : acompananteFicha(paciente);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-base font-medium text-[#4e4a66]">
            {quien
              ? `Hola, ${quien.nombre}. Gracias por acompañar a ${nombrePaciente}`
              : `Gracias por acompañar a ${nombrePaciente}`}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
            {countdown.etiqueta} · {procedimiento.nombre}
          </h1>
          <p className="text-base text-[#171429]">
            {tx(countdown.frase.replace('Es tu cirugía', `Es la cirugía de ${nombrePaciente}`).replace('Para tu cirugía', `Para la cirugía de ${nombrePaciente}`))}
          </p>
        </div>
      </div>

      {paciente.cambio_fecha && (() => {
        const sameDay =
          paciente.cambio_fecha.inicio_anterior.slice(0, 10) ===
          paciente.cambio_fecha.inicio_nuevo.slice(0, 10);
        return (
          <section className="rounded-2xl border border-[#fdba74] bg-[#fff7ed] p-5 space-y-1">
            <p className="text-base font-bold text-[#9a3412]">
              {sameDay ? tx('La cirugía cambió de hora') : tx('La cirugía cambió de fecha y hora')} ·{' '}
              {paciente.cambio_fecha.motivo}
            </p>
            <p className="text-base text-[#4e4a66] tabular-nums">
              Antes: {formatFechaHoraCompleta(paciente.cambio_fecha.inicio_anterior, true)}
            </p>
            <p className="text-base font-semibold text-[#171429] tabular-nums">
              Ahora: {formatFechaHoraCompleta(paciente.cambio_fecha.inicio_nuevo, true)}
            </p>
          </section>
        );
      })()}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-[#cfc6f5] bg-[#efebfc] p-5 space-y-1.5">
          <p className="text-base font-semibold text-[#5b46d6]">Cuándo llegar</p>
          <p className="text-xl font-bold text-[#171429] tabular-nums">
            {capitalize(formatFechaHoraCompleta(arrivalIso, true))}
          </p>
          <p className="text-base text-[#4e4a66]">
            Ven con {nombrePaciente} y quédate cerca: después necesitará tu ayuda para volver a casa.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e7e3f4] bg-white p-5 space-y-1.5">
          <p className="text-base font-semibold text-[#5b46d6] flex items-center gap-1.5">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>Dónde</span>
          </p>
          <p className="text-base font-bold text-[#171429]">{ESTABLECIMIENTO.nombre}</p>
          <p className="text-base text-[#4e4a66]">{getDireccionCompleta()}</p>
          <p className="text-base text-[#4e4a66]">{ESTABLECIMIENTO.recepcion}</p>
        </section>
      </div>

      {/* Qué traer (sin casillas) */}
      <section className="rounded-2xl border border-[#e7e3f4] bg-white p-5 space-y-3">
        <h2 className="text-xl font-bold leading-snug text-[#171429] flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-[#5b46d6]" aria-hidden="true" />
          <span>Qué deben traer</span>
        </h2>
        <ul className="space-y-2 text-base text-[#171429]">
          {queTraer.map((item) => (
            <li key={item.id} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#5b46d6] shrink-0" aria-hidden="true" />
              <span>{item.titulo}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Pasos importantes (sin casillas) */}
      <section className="rounded-2xl border border-[#e7e3f4] bg-white p-5 space-y-3">
        <h2 className="text-xl font-bold leading-snug text-[#171429]">Pasos importantes de {nombrePaciente}</h2>
        <ul className="divide-y divide-[#f1effa]">
          {importantSteps.map((step) => (
            <li key={step.paso_id} className="py-3 first:pt-0 last:pb-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <CriticalLabel />
                {step.cambio && (
                  <>
                    <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                    <ChangedLabel />
                  </>
                )}
                <span aria-hidden="true" className="text-[#c8bfe8]">·</span>
                <span className="font-mono text-base font-semibold text-[#5b46d6] tabular-nums">
                  {capitalize(formatFechaHoraCorta(step.programado))}
                </span>
              </div>
              <p className="text-base font-semibold text-[#171429]">{step.titulo}</p>
              {step.cambio && (
                <p className="text-base text-[#9a3412] tabular-nums">
                  Antes: {formatFechaHoraCorta(step.cambio.antes_inicio)} → Ahora:{' '}
                  {formatFechaHoraCorta(step.programado)}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        onClick={onOpenSurgeryDay}
        className="no-print w-full min-h-[56px] rounded-2xl border border-[#cfc6f5] bg-[#efebfc] p-4 text-left hover:bg-[#e2dbf9] transition-colors flex items-center gap-3"
      >
        <Stethoscope className="h-5 w-5 text-[#5b46d6] shrink-0" aria-hidden="true" />
        <span className="text-base font-semibold text-[#171429]">
          {tx('Ver qué pasará el día de la cirugía')}
        </span>
      </button>
    </div>
  );
}
