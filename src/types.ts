export type StepType = 'hacer' | 'no hacer' | 'llevar';

export interface AyunoConfig {
  horas_solidos: number;
  horas_liquidos: number;
  nota: string;
}

export interface RawStep {
  paso_id: string;
  titulo: string;
  texto_simple: string;
  desfase_horas: number;
  duracion_horas?: number;
  tipo: StepType;
  critico: boolean;
  medicamento_desde_paciente?: boolean;
  ayuno?: AyunoConfig;
  glosario_terminos?: string[];
}

export interface Procedimiento {
  procedimiento_id: string;
  nombre: string;
  especialidad_codigo: number;
  duracion_estimada_min: number;
  aviso: string;
  pasos: RawStep[];
}

export interface MedicamentoPaciente {
  nombre: string;
  retomar_horas_despues: number;
}

export interface MarcaPaso {
  paso_id: string;
  marcado_por: string; // e.g. "Paciente" | "Rosa (hija)"
  marcado_por_rol: 'paciente' | 'familiar' | 'enfermeria';
  fecha_hora: string; // YYYY-MM-DDTHH:mm
}

export interface FamiliarQueAyuda {
  nombre: string;
  parentesco: string;
  run: string;
  tipo_identificador: 1; // Norma Técnica N°231: 1 = RUN
  telefono: string;
  correo?: string;
  registrado_en: string;
  registrado_por?: 'paciente' | 'acompanante';
}

export interface AcompananteSoloVer {
  id: string;
  nombre: string;
  parentesco: string;
  telefono: string;
  enlace_token: string;
  activo: boolean;
  creado_en: string;
}

export interface InvitacionPendiente {
  token: string;
  rol: 'ayuda' | 'solo_ver';
  nombre: string;
  parentesco: string;
  telefono: string;
  creada_en: string;
  estado: 'pendiente' | 'aceptada' | 'revocada' | 'vencida';
}

export interface RegistroLlamada {
  id: string;
  fecha_hora: string; // YYYY-MM-DDTHH:mm
  resultado:
    | 'Contestó y confirmó'
    | 'No contestó'
    | 'Pidió reagendar'
    | 'Duda resuelta';
  nota: string;
  registrado_por: string;
}

export interface CambioFechaRecord {
  inicio_anterior: string;
  inicio_nuevo: string;
  motivo: string;
  fecha_cambio: string;
  visto: boolean;
  pasos_antes: Record<string, { inicio: string; fin?: string }>;
}

export interface Recordatorio {
  paso_id: string;
  paso_titulo: string;
  tipo: 'recordatorio' | 'verificacion' | 'llamada';
  programado: string; // YYYY-MM-DDTHH:mm
  estado: 'programado' | 'enviado' | 'cancelado';
  motivo_ajuste?: string;
}

export interface PacienteDemo {
  paciente_id: string;
  nombre_display: string;
  tipo_identificador: 7; // Norma Técnica N°231: 7 = Número de Historia Clínica
  codigo_cirugia: string;
  procedimiento_id: string;
  inicio: string; // YYYY-MM-DDTHH:mm
  telefono: string;
  medicamento: MedicamentoPaciente;
  acompanante_dia_cirugia: {
    nombre: string;
    parentesco: string;
  };
  familiar_que_ayuda: FamiliarQueAyuda | null;
  acompanantes_solo_ver: AcompananteSoloVer[];
  invitacion_pendiente: InvitacionPendiente | null;
  marcas: MarcaPaso[];
  checklist_ingreso: string[]; // IDs of checked items from "Qué traer"
  llamadas: RegistroLlamada[];
  cambio_fecha: CambioFechaRecord | null;
  es_lista_enfermera?: boolean;
}

export interface CambioSimulado {
  paciente_id: string;
  nuevo_inicio: string;
  motivo: string;
}

export interface PlanStep {
  paso_id: string;
  titulo: string;
  texto_simple: string;
  tipo: StepType;
  critico: boolean;
  informativo?: boolean; // e.g., "Volver a tomar"
  /** Paso que solo se recuerda: no se marca como hecho (recomendación, obligatorio o se confirma al llegar). */
  recordatorio?: TipoRecordatorio;
  desfase_horas: number;
  duracion_horas?: number;
  programado: string; // YYYY-MM-DDTHH:mm
  fin?: string; // YYYY-MM-DDTHH:mm
  confirmar_recepcion: boolean;
  cambio?: {
    antes_inicio: string;
    antes_fin?: string;
    ahora_inicio: string;
    ahora_fin?: string;
  };
  glosario_terminos: string[];
  estado: 'futuro' | 'en_curso' | 'hecho' | 'vencido' | 'informativo' | 'recordatorio';
  marca?: MarcaPaso;
}

export interface ChecklistItem {
  id: string;
  titulo: string;
  detalle: string;
}

export interface EtapaDiaCirugia {
  orden: number;
  titulo: string;
  descripcion: string;
  icono: 'llegada' | 'consentimiento' | 'pabellon' | 'recuperacion' | 'pieza' | 'alta';
}

export interface TerminoGlosario {
  id: string;
  termino: string;
  definicion: string;
}

export type ActiveRole = 'paciente' | 'familiar' | 'acompanante' | 'enfermeria';

export type ScreenRoute =
  | 'whatsapp-entry'
  | 'whatsapp-reminder'
  | 'welcome'
  | 'home'
  | 'change-notice'
  | 'step-detail'
  | 'plan'
  | 'checklist'
  | 'family'
  | 'family-invite'
  | 'family-share'
  | 'family-remove'
  | 'help'
  | 'surgery-day'
  | 'invite-landing'
  | 'invite-register'
  | 'companion'
  | 'nurse'
  | 'nurse-patient'
  | 'nurse-call'
  | 'nurse-reschedule';

export interface WhatsAppPreview {
  destinatario: string;
  rol: string;
  telefono: string;
  mensaje: string;
}

export interface AppState {
  ahora: string; // YYYY-MM-DDTHH:mm in America/Santiago
  pacientes: PacienteDemo[];
  listaEnfermera: PacienteDemo[];
  rememberedCode: string | null;
  activePacienteId: string;
  activeRole: ActiveRole;
  route: ScreenRoute;
  selectedStepId: string | null;
  selectedNursePacienteId: string | null;
  selectedInviteToken: string | null;
  lastWhatsAppPreviews: WhatsAppPreview[];
  fontScale: FontScale;
}

export type FontScale = 100 | 125 | 150 | 200;

export type TipoRecordatorio = 'recomendacion' | 'obligatorio' | 'recepcion';
