import {
  CambioSimulado,
  ChecklistItem,
  EtapaDiaCirugia,
  PacienteDemo,
  Procedimiento,
  TerminoGlosario,
} from '../types';
// R8: los datos del desafío se leen de los archivos JSON entregados (copiados sin cambios en ./json).
import procedimientosJson from './json/procedimientos.json';
import pacientesJson from './json/pacientes_demo.json';
import cambiosJson from './json/cambios_simulados.json';
import { addHours, toUtcMs } from '../utils/dateTime';
import establecimientoJson from './json/establecimiento.json';

export const AVISO_FICTICIO =
  'Datos ficticios. Las instrucciones son ejemplos, no indicaciones médicas.';

export const ZONA_HORARIA = 'America/Santiago';

export const ESTABLECIMIENTO = {
  // De establecimiento.json: aviso, código DEIS, región, comuna y dirección (Norma Técnica N°231).
  aviso: establecimientoJson.aviso,
  codigo_deis: establecimientoJson.codigo_deis,
  region_codigo: establecimientoJson.region_codigo,
  comuna_codigo: establecimientoJson.comuna_codigo,
  direccion: establecimientoJson.direccion,
  // Nombre del JSON, sin la marca «(ficticio)» en pantalla.
  nombre: establecimientoJson.nombre.replace(/\s*\(fictici[ao]\)/i, '').trim(),
  nombre_json: establecimientoJson.nombre,
  recepcion: establecimientoJson.recepcion,
  piso_pabellon: '3er piso del centro médico',
  telefono_centro: '+56 2 2000 1000',
  telefono_href: 'tel:+56220001000',
  correo_enfermeria: 'enfermeria@clinicaaurora.example',
  correo_enfermeria_href: 'mailto:enfermeria@clinicaaurora.example',
  telefono_control: '+56 2 2000 2000',
  telefono_control_href: 'tel:+56220002000',
  horario_centro: 'Lunes a viernes de 08:00 a 20:00',
  horario_enfermeria: 'Lunes a sábado de 08:00 a 20:00',
  como_llegar:
    'Al llegar, te recibirá el equipo de enfermería en el Servicio preoperatorio. Es la sala donde te preparan antes de la cirugía.',
};

// Códigos oficiales Norma Técnica N°231 (Minsal DEIS v1.0.0)
export const CODIGOS_N231 = {
  especialidades: {
    4: 'Cirugía General',
    18: 'Gastroenterología Adulto',
    44: 'Oftalmología',
    53: 'Traumatología y Ortopedia',
  } as Record<number, string>,
  tipo_identificador: {
    1: 'RUN',
    7: 'Número de Historia Clínica',
  } as Record<number, string>,
  tipo_via: {
    2: 'Avenida',
  } as Record<number, string>,
  region: {
    13: 'Metropolitana de Santiago',
  } as Record<number, string>,
  comuna: {
    13123: 'Providencia',
  } as Record<number, string>,
};

export function getDireccionCompleta(): string {
  const tipoVia = CODIGOS_N231.tipo_via[ESTABLECIMIENTO.direccion.tipo_via_codigo] ?? '';
  const comuna = CODIGOS_N231.comuna[ESTABLECIMIENTO.direccion.comuna_codigo] ?? '';
  const region = CODIGOS_N231.region[ESTABLECIMIENTO.direccion.region_codigo] ?? '';
  // El JSON ya trae «Avenida Ficticia»: no repetir el tipo de vía si el nombre ya lo incluye.
  const via = ESTABLECIMIENTO.direccion.nombre_via.startsWith(tipoVia)
    ? ESTABLECIMIENTO.direccion.nombre_via
    : `${tipoVia} ${ESTABLECIMIENTO.direccion.nombre_via}`;
  return `${via} ${ESTABLECIMIENTO.direccion.numero}, ${comuna}, Región ${region}`;
}

export function getEspecialidadNombre(codigo: number): string {
  return CODIGOS_N231.especialidades[codigo] ?? `Especialidad ${codigo}`;
}

const PROCEDIMIENTOS_APP: Procedimiento[] = [
  {
    procedimiento_id: 'PROC-01',
    nombre: 'Cirugía de vesícula ambulatoria',
    especialidad_codigo: 4,
    duracion_estimada_min: 60,
    aviso: 'Instrucciones de ejemplo del desafío, no son indicaciones médicas.',
    pasos: [
      {
        paso_id: 'S1',
        titulo: 'Suspender el medicamento indicado',
        texto_simple:
          'Deja de tomar el medicamento anticoagulante de ejemplo que te indicó tu médico. Si tienes dudas, llama al centro.',
        desfase_horas: -168,
        tipo: 'no hacer',
        critico: true,
        medicamento_desde_paciente: true,
        glosario_terminos: ['anticoagulante'],
      },
      {
        paso_id: 'S2',
        titulo: 'Preparar tus documentos',
        texto_simple: 'Junta tu cédula, la orden médica y la lista de tus medicamentos.',
        desfase_horas: -72,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S3',
        titulo: 'Ducha con jabón especial',
        texto_simple: 'Dúchate la noche anterior con el jabón que te entregaron.',
        desfase_horas: -11.5,
        tipo: 'hacer',
        critico: false,
      },
      {
        paso_id: 'S4',
        titulo: 'Última comida',
        texto_simple:
          'Después de esta hora no comas ni tomes líquidos, salvo agua en poca cantidad.',
        desfase_horas: -8,
        tipo: 'no hacer',
        critico: true,
        ayuno: {
          horas_solidos: 8,
          horas_liquidos: 8,
          nota: 'Incluye alimentos sólidos y líquidos.',
        },
        glosario_terminos: ['ayuno'],
      },
      {
        paso_id: 'S9',
        titulo: 'Ropa cómoda',
        texto_simple: 'Usa ropa suelta y cómoda. No uses joyas ni esmalte de uñas.',
        desfase_horas: -3,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S5',
        titulo: 'Llegar al centro',
        texto_simple: 'Llega a la recepción del centro con tu acompañante.',
        desfase_horas: -2,
        tipo: 'hacer',
        critico: true,
        glosario_terminos: ['acompanante'],
      },
      {
        paso_id: 'S6',
        titulo: 'Venir con acompañante',
        texto_simple: 'Ven con un adulto que te acompañe de vuelta a casa.',
        desfase_horas: -2,
        tipo: 'llevar',
        critico: false,
        glosario_terminos: ['acompanante'],
      },
    ],
  },
  {
    procedimiento_id: 'PROC-02',
    nombre: 'Cirugía de hernia ambulatoria',
    especialidad_codigo: 4,
    duracion_estimada_min: 60,
    aviso: 'Instrucciones de ejemplo del desafío, no son indicaciones médicas.',
    pasos: [
      {
        paso_id: 'S1',
        titulo: 'Suspender el medicamento indicado',
        texto_simple:
          'Deja de tomar el medicamento anticoagulante de ejemplo que te indicó tu médico. Si tienes dudas, llama al centro.',
        desfase_horas: -120,
        tipo: 'no hacer',
        critico: true,
        medicamento_desde_paciente: true,
        glosario_terminos: ['anticoagulante'],
      },
      {
        paso_id: 'S2',
        titulo: 'Preparar tus documentos',
        texto_simple: 'Junta tu cédula, la orden médica y la lista de tus medicamentos.',
        desfase_horas: -72,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S3',
        titulo: 'Ducha con jabón especial',
        texto_simple: 'Dúchate la noche anterior con el jabón que te entregaron.',
        desfase_horas: -11.5,
        tipo: 'hacer',
        critico: false,
      },
      {
        paso_id: 'S4',
        titulo: 'Última comida',
        texto_simple:
          'Después de esta hora no comas ni tomes líquidos, salvo agua en poca cantidad.',
        desfase_horas: -8,
        tipo: 'no hacer',
        critico: true,
        ayuno: {
          horas_solidos: 8,
          horas_liquidos: 8,
          nota: 'Incluye alimentos sólidos y líquidos.',
        },
        glosario_terminos: ['ayuno'],
      },
      {
        paso_id: 'S5',
        titulo: 'Llegar al centro',
        texto_simple: 'Llega a la recepción del centro con tu acompañante.',
        desfase_horas: -2,
        tipo: 'hacer',
        critico: true,
        glosario_terminos: ['acompanante'],
      },
      {
        paso_id: 'S6',
        titulo: 'Venir con acompañante',
        texto_simple: 'Ven con un adulto que te acompañe de vuelta a casa.',
        desfase_horas: -2,
        tipo: 'llevar',
        critico: false,
        glosario_terminos: ['acompanante'],
      },
    ],
  },
  {
    procedimiento_id: 'PROC-03',
    nombre: 'Colonoscopía con sedación',
    especialidad_codigo: 18,
    duracion_estimada_min: 60,
    aviso: 'Instrucciones de ejemplo del desafío, no son indicaciones médicas.',
    pasos: [
      {
        paso_id: 'S1',
        titulo: 'Suspender el medicamento indicado',
        texto_simple:
          'Deja de tomar el medicamento anticoagulante de ejemplo que te indicó tu médico. Si tienes dudas, llama al centro.',
        desfase_horas: -72,
        tipo: 'no hacer',
        critico: true,
        medicamento_desde_paciente: true,
        glosario_terminos: ['anticoagulante'],
      },
      {
        paso_id: 'S2',
        titulo: 'Preparar tus documentos',
        texto_simple: 'Junta tu cédula, la orden médica y la lista de tus medicamentos.',
        desfase_horas: -72,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S8',
        titulo: 'Dieta líquida',
        texto_simple: 'Solo líquidos claros durante este día.',
        desfase_horas: -36,
        duracion_horas: 24,
        tipo: 'no hacer',
        critico: false,
        glosario_terminos: ['ayuno'],
      },
      {
        paso_id: 'S7',
        titulo: 'Preparación de limpieza',
        texto_simple:
          'Toma la preparación de limpieza que te entregaron, en la hora indicada.',
        desfase_horas: -16,
        tipo: 'hacer',
        critico: true,
      },
      {
        paso_id: 'S4',
        titulo: 'Última comida',
        texto_simple:
          'Después de esta hora no comas ni tomes líquidos, salvo agua en poca cantidad.',
        desfase_horas: -12,
        tipo: 'no hacer',
        critico: true,
        ayuno: {
          horas_solidos: 12,
          horas_liquidos: 12,
          nota: 'Incluye alimentos sólidos y líquidos.',
        },
        glosario_terminos: ['ayuno', 'sedacion'],
      },
      {
        paso_id: 'S3',
        titulo: 'Ducha con jabón especial',
        texto_simple: 'Dúchate la noche anterior con el jabón que te entregaron.',
        desfase_horas: -11.5,
        tipo: 'hacer',
        critico: false,
      },
      {
        paso_id: 'S5',
        titulo: 'Llegar al centro',
        texto_simple: 'Llega a la recepción del centro con tu acompañante.',
        desfase_horas: -1.5,
        tipo: 'hacer',
        critico: true,
        glosario_terminos: ['acompanante'],
      },
      {
        paso_id: 'S6',
        titulo: 'Venir con acompañante',
        texto_simple: 'Ven con un adulto que te acompañe de vuelta a casa.',
        desfase_horas: -1.5,
        tipo: 'llevar',
        critico: false,
        glosario_terminos: ['acompanante'],
      },
    ],
  },
  {
    procedimiento_id: 'PROC-04',
    nombre: 'Cirugía de cataratas',
    especialidad_codigo: 44,
    duracion_estimada_min: 60,
    aviso: 'Instrucciones de ejemplo del desafío, no son indicaciones médicas.',
    pasos: [
      {
        paso_id: 'S1',
        titulo: 'Suspender el medicamento indicado',
        texto_simple:
          'Deja de tomar el medicamento anticoagulante de ejemplo que te indicó tu médico. Si tienes dudas, llama al centro.',
        desfase_horas: -72,
        tipo: 'no hacer',
        critico: true,
        medicamento_desde_paciente: true,
        glosario_terminos: ['anticoagulante'],
      },
      {
        paso_id: 'S2',
        titulo: 'Preparar tus documentos',
        texto_simple: 'Junta tu cédula, la orden médica y la lista de tus medicamentos.',
        desfase_horas: -72,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S3',
        titulo: 'Ducha con jabón especial',
        texto_simple: 'Dúchate la noche anterior con el jabón que te entregaron.',
        desfase_horas: -11.5,
        tipo: 'hacer',
        critico: false,
      },
      {
        paso_id: 'S4',
        titulo: 'Última comida',
        texto_simple:
          'Después de esta hora no comas ni tomes líquidos, salvo agua en poca cantidad.',
        desfase_horas: -6,
        tipo: 'no hacer',
        critico: true,
        ayuno: {
          horas_solidos: 6,
          horas_liquidos: 6,
          nota: 'Ayuno corto: incluye sólidos y líquidos.',
        },
        glosario_terminos: ['ayuno'],
      },
      {
        paso_id: 'S5',
        titulo: 'Llegar al centro',
        texto_simple: 'Llega a la recepción del centro con tu acompañante.',
        desfase_horas: -1.5,
        tipo: 'hacer',
        critico: true,
        glosario_terminos: ['acompanante'],
      },
      {
        paso_id: 'S6',
        titulo: 'Venir con acompañante',
        texto_simple: 'Ven con un adulto que te acompañe de vuelta a casa.',
        desfase_horas: -1.5,
        tipo: 'llevar',
        critico: false,
        glosario_terminos: ['acompanante'],
      },
    ],
  },
  {
    procedimiento_id: 'PROC-05',
    nombre: 'Cirugía de rodilla ambulatoria',
    especialidad_codigo: 53,
    duracion_estimada_min: 60,
    aviso: 'Instrucciones de ejemplo del desafío, no son indicaciones médicas.',
    pasos: [
      {
        paso_id: 'S1',
        titulo: 'Suspender el medicamento indicado',
        texto_simple:
          'Deja de tomar el medicamento anticoagulante de ejemplo que te indicó tu médico. Si tienes dudas, llama al centro.',
        desfase_horas: -168,
        tipo: 'no hacer',
        critico: true,
        medicamento_desde_paciente: true,
        glosario_terminos: ['anticoagulante'],
      },
      {
        paso_id: 'S2',
        titulo: 'Preparar tus documentos',
        texto_simple: 'Junta tu cédula, la orden médica y la lista de tus medicamentos.',
        desfase_horas: -72,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S3',
        titulo: 'Ducha con jabón especial',
        texto_simple: 'Dúchate la noche anterior con el jabón que te entregaron.',
        desfase_horas: -11.5,
        tipo: 'hacer',
        critico: false,
      },
      {
        paso_id: 'S4',
        titulo: 'Última comida',
        texto_simple:
          'Después de esta hora no comas ni tomes líquidos, salvo agua en poca cantidad.',
        desfase_horas: -8,
        tipo: 'no hacer',
        critico: true,
        ayuno: {
          horas_solidos: 8,
          horas_liquidos: 8,
          nota: 'Incluye alimentos sólidos y líquidos.',
        },
        glosario_terminos: ['ayuno'],
      },
      {
        paso_id: 'S9',
        titulo: 'Ropa cómoda',
        texto_simple: 'Usa ropa suelta y cómoda. No uses joyas ni esmalte de uñas.',
        desfase_horas: -3,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S5',
        titulo: 'Llegar al centro',
        texto_simple: 'Llega a la recepción del centro con tu acompañante.',
        desfase_horas: -2,
        tipo: 'hacer',
        critico: true,
        glosario_terminos: ['acompanante'],
      },
      {
        paso_id: 'S6',
        titulo: 'Venir con acompañante',
        texto_simple: 'Ven con un adulto que te acompañe de vuelta a casa.',
        desfase_horas: -2,
        tipo: 'llevar',
        critico: false,
        glosario_terminos: ['acompanante'],
      },
    ],
  },
  {
    procedimiento_id: 'PROC-06',
    nombre: 'Biopsia con sedación',
    especialidad_codigo: 4,
    duracion_estimada_min: 60,
    aviso: 'Instrucciones de ejemplo del desafío, no son indicaciones médicas.',
    pasos: [
      {
        paso_id: 'S1',
        titulo: 'Suspender el medicamento indicado',
        texto_simple:
          'Deja de tomar el medicamento anticoagulante de ejemplo que te indicó tu médico. Si tienes dudas, llama al centro.',
        desfase_horas: -120,
        tipo: 'no hacer',
        critico: true,
        medicamento_desde_paciente: true,
        glosario_terminos: ['anticoagulante'],
      },
      {
        paso_id: 'S2',
        titulo: 'Preparar tus documentos',
        texto_simple: 'Junta tu cédula, la orden médica y la lista de tus medicamentos.',
        desfase_horas: -72,
        tipo: 'llevar',
        critico: false,
      },
      {
        paso_id: 'S3',
        titulo: 'Ducha con jabón especial',
        texto_simple: 'Dúchate la noche anterior con el jabón que te entregaron.',
        desfase_horas: -11.5,
        tipo: 'hacer',
        critico: false,
      },
      {
        paso_id: 'S4',
        titulo: 'Última comida',
        texto_simple:
          'Después de esta hora no comas ni tomes líquidos, salvo agua en poca cantidad.',
        desfase_horas: -8,
        tipo: 'no hacer',
        critico: true,
        ayuno: {
          horas_solidos: 8,
          horas_liquidos: 8,
          nota: 'Incluye alimentos sólidos y líquidos.',
        },
        glosario_terminos: ['ayuno', 'sedacion'],
      },
      {
        paso_id: 'S5',
        titulo: 'Llegar al centro',
        texto_simple: 'Llega a la recepción del centro con tu acompañante.',
        desfase_horas: -1.5,
        tipo: 'hacer',
        critico: true,
        glosario_terminos: ['acompanante'],
      },
      {
        paso_id: 'S6',
        titulo: 'Venir con acompañante',
        texto_simple: 'Ven con un adulto que te acompañe de vuelta a casa.',
        desfase_horas: -1.5,
        tipo: 'llevar',
        critico: false,
        glosario_terminos: ['acompanante'],
      },
    ],
  },
];

const CAMBIOS_SIMULADOS_APP: CambioSimulado[] = [
  {
    paciente_id: 'PAC-061',
    nuevo_inicio: '2027-01-13T10:00',
    motivo: 'Cambio de pabellón',
  },
  {
    paciente_id: 'PAC-062',
    nuevo_inicio: '2027-01-14T09:30',
    motivo: 'Retraso en el pabellón',
  },
];

export const CHECKLIST_INGRESO: ChecklistItem[] = [
  {
    id: 'aseo',
    titulo: 'Útiles de aseo',
    detalle: 'Cepillo y pasta de dientes, peineta y lo que uses todos los días.',
  },
  {
    id: 'carnet',
    titulo: 'Carnet de identidad',
    detalle: 'El carnet original, que no esté vencido.',
  },
  {
    id: 'zapatillas',
    titulo: 'Zapatillas de levantar que no resbalen',
    detalle: 'Ayudan a caminar con seguridad después de la cirugía.',
  },
  {
    id: 'examenes',
    titulo: 'Exámenes que pidió el médico',
    detalle: 'Los resultados impresos o en su sobre.',
  },
  {
    id: 'medicamentos',
    titulo: 'Medicamentos de todos los días, en su caja',
    detalle: 'En sus cajas o frascos originales, para que el equipo los revise.',
  },
];

export const SIGNOS_AVISO_ENFERMERIA = [
  'Fiebre',
  'Diarrea',
  'Tos',
  'Malestar general',
  'Molestias al orinar',
];

export const ETAPAS_DIA_CIRUGIA: EtapaDiaCirugia[] = [
  {
    orden: 1,
    titulo: 'Llegas al Servicio preoperatorio',
    descripcion:
      'Es la sala donde te preparan antes de la cirugía. Te recibirá el equipo de enfermería. También te visitarán el equipo de tu médico y el anestesista, que es el médico que te pone la anestesia. Juntos revisarán tus exámenes y que todo esté listo.',
    icono: 'llegada',
  },
  {
    orden: 2,
    titulo: 'Firmas el consentimiento informado',
    descripcion:
      'Es un documento que explica tu cirugía y tu estadía en el centro médico. Léelo con calma y pregunta todo lo que quieras antes de firmar. También lo firma el equipo médico que te atiende.',
    icono: 'consentimiento',
  },
  {
    orden: 3,
    titulo: 'Entras a pabellón (3er piso)',
    descripcion:
      'El pabellón es la sala donde se hace la cirugía. El equipo te llevará hasta allá, en el 3er piso del centro médico.',
    icono: 'pabellon',
  },
  {
    orden: 4,
    titulo: 'Descansas en Recuperación',
    descripcion:
      'Cuando termine la cirugía, te llevarán al Servicio de Recuperación. Según cómo te recuperes, pasarás a una pieza o te darán el alta.',
    icono: 'recuperacion',
  },
  {
    orden: 5,
    titulo: 'Recibes el alta',
    descripcion:
      'El alta es el permiso del equipo médico para volver a casa. Te la darán según cómo te recuperes.',
    icono: 'pieza',
  },
  {
    orden: 6,
    titulo: 'Te cuidas en casa y vienes a control',
    descripcion:
      'Al irte te entregarán la «epicrisis», un resumen de tu cirugía. Ahí verás qué comer, qué medicamentos tomar y con qué señales ir a urgencia. Unos 10 días después del alta tendrás un control con tu cirujano, en la misma consulta donde te evaluaron. Para pedir la hora, llama al +56 2 2000 2000.',
    icono: 'alta',
  },
];

export const TARJETAS_ADMIN_ALTA = [
  {
    id: 'licencia',
    titulo: 'Licencia médica',
    detalle: 'Si la necesitas, pídela al equipo médico.',
  },
  {
    id: 'seguro',
    titulo: 'Documentos de seguro',
    detalle:
      'Si tu seguro te pide un documento, tráelo a tu control. Tu cirujano lo completará.',
  },
  {
    id: 'cobros',
    titulo: 'Cobros',
    detalle:
      'Después del alta te llegarán los cobros del centro médico y de los médicos que te atendieron.',
  },
];

export const GLOSARIO: TerminoGlosario[] = [
  {
    id: 'ayuno',
    termino: 'Ayuno',
    definicion:
      'Es el tiempo sin comer ni tomar líquidos antes de la cirugía, salvo un poco de agua. Ayuda a que la anestesia sea segura.',
  },
  {
    id: 'anticoagulante',
    termino: 'Anticoagulante',
    definicion:
      'Medicamento que ayuda a que no se formen coágulos en la sangre. A veces el médico pide dejarlo unos días antes para evitar sangrados.',
  },
  {
    id: 'sedacion',
    termino: 'Sedación',
    definicion:
      'Medicamento que te relaja o te hace dormir durante un examen o una cirugía.',
  },
  {
    id: 'consentimiento',
    termino: 'Consentimiento informado',
    definicion:
      'Documento donde confirmas que el equipo te explicó tu cirugía y sus riesgos, y que respondió tus dudas.',
  },
  {
    id: 'epicrisis',
    termino: 'Epicrisis',
    definicion:
      'Resumen que te entregan al irte: qué se hizo, cómo cuidarte en casa y cuándo volver a control.',
  },
  {
    id: 'acompanante',
    termino: 'Acompañante',
    definicion:
      'Adulto que va contigo el día de la cirugía y te acompaña de vuelta a casa. Es obligatorio venir con uno.',
  },
  {
    id: 'preoperatorio',
    termino: 'Servicio preoperatorio',
    definicion:
      'Sala donde te reciben, revisan tus exámenes y te preparan antes de la cirugía.',
  },
  {
    id: 'pabellon',
    termino: 'Pabellón',
    definicion:
      'Sala limpia y segura donde se hace la cirugía.',
  },
  {
    id: 'anestesista',
    termino: 'Anestesista',
    definicion:
      'Médico que cuida que no sientas dolor en la cirugía y te acompaña mientras despiertas.',
  },
  {
    id: 'control-ambulatorio',
    termino: 'Control ambulatorio',
    definicion:
      'Consulta con el médico después del alta, para ver cómo te recuperas.',
  },
];

// Pasos que la paciente NO marca como hechos: solo se le recuerdan.
// - recomendacion: consejo (ducha, ropa cómoda)
// - obligatorio: requisito del día de la cirugía (traer documentos, venir con acompañante)
// - recepcion: lo confirma el personal al llegar (llegar al centro); para enfermería sigue siendo crítico (R7)
export const PASOS_RECORDATORIO: Record<string, 'recomendacion' | 'obligatorio' | 'recepcion'> = {
  S2: 'obligatorio',
  S3: 'recomendacion',
  S9: 'recomendacion',
  S5: 'recepcion',
  S6: 'obligatorio',
};

export const INITIAL_AHORA: string = pacientesJson.lista_enfermera.ahora;

function pacientesDemoApp(): PacienteDemo[] {
  return [
    {
      paciente_id: 'PAC-061',
      nombre_display: 'Elena Morales (ficticia)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-4821',
      procedimiento_id: 'PROC-01',
      inicio: '2027-01-12T08:30',
      telefono: '+56 9 5000 0061',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo A (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Rosa (acompañante ficticia)',
        parentesco: 'hija',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: [],
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: false,
    },
    {
      paciente_id: 'PAC-062',
      nombre_display: 'Jorge Soto (ficticio)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-5530',
      procedimiento_id: 'PROC-03',
      inicio: '2027-01-14T07:00',
      telefono: '+56 9 5000 0062',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo B (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Luis (acompañante ficticio)',
        parentesco: 'esposo',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: [
        {
          paso_id: 'S2',
          marcado_por: 'Paciente',
          marcado_por_rol: 'paciente',
          fecha_hora: '2027-01-10T18:20',
        },
      ],
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: false,
    },
    {
      paciente_id: 'PAC-064',
      nombre_display: 'Carmen Vega (ficticia)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-6107',
      procedimiento_id: 'PROC-04',
      inicio: '2027-01-13T09:30',
      telefono: '+56 9 5000 0064',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo C (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Marta (acompañante ficticia)',
        parentesco: 'hermana',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: [],
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: false,
    },
  ];
}

function listaEnfermeraApp(): PacienteDemo[] {
  const makeMarca = (paso_id: string): PacienteDemo['marcas'][number] => ({
    paso_id,
    marcado_por: 'Paciente',
    marcado_por_rol: 'paciente',
    fecha_hora: '2027-01-10T16:00',
  });

  return [
    {
      paciente_id: 'PAC-063',
      nombre_display: 'Manuel Contreras (ficticio)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7063',
      procedimiento_id: 'PROC-01',
      inicio: '2027-01-12T08:30',
      telefono: '+56 9 5000 0063',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo A (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'hijo',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: ['S2', 'S3', 'S4', 'S5'].map(makeMarca),
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
    {
      paciente_id: 'PAC-065',
      nombre_display: 'Patricia Rojas (ficticia)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7065',
      procedimiento_id: 'PROC-01',
      inicio: '2027-01-12T08:30',
      telefono: '+56 9 5000 0065',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo A (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'pareja',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: ['S1', 'S4', 'S5'].map(makeMarca),
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
    {
      paciente_id: 'PAC-066',
      nombre_display: 'Luis Herrera (ficticio)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7066',
      procedimiento_id: 'PROC-02',
      inicio: '2027-01-12T10:00',
      telefono: '+56 9 5000 0066',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo B (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'hermano',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: [],
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
    {
      paciente_id: 'PAC-067',
      nombre_display: 'Teresa Muñoz (ficticia)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7067',
      procedimiento_id: 'PROC-04',
      inicio: '2027-01-11T14:00',
      telefono: '+56 9 5000 0067',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo C (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'hija',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: ['S1', 'S4'].map(makeMarca),
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
    {
      paciente_id: 'PAC-068',
      nombre_display: 'Ricardo Pizarro (ficticio)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7068',
      procedimiento_id: 'PROC-05',
      inicio: '2027-01-13T08:00',
      telefono: '+56 9 5000 0068',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo A (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'esposa',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: [],
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
    {
      paciente_id: 'PAC-069',
      nombre_display: 'Gloria Espinoza (ficticia)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7069',
      procedimiento_id: 'PROC-06',
      inicio: '2027-01-11T11:00',
      telefono: '+56 9 5000 0069',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo B (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'amigo',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: ['S1', 'S4', 'S5'].map(makeMarca),
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
    {
      paciente_id: 'PAC-070',
      nombre_display: 'Hernán Castillo (ficticio)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7070',
      procedimiento_id: 'PROC-03',
      inicio: '2027-01-12T07:30',
      telefono: '+56 9 5000 0070',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo B (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'hermana',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: ['S2', 'S7'].map(makeMarca),
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
    {
      paciente_id: 'PAC-071',
      nombre_display: 'Silvia Navarro (ficticia)',
      tipo_identificador: 7,
      codigo_cirugia: 'CIR-7071',
      procedimiento_id: 'PROC-01',
      inicio: '2027-01-15T08:30',
      telefono: '+56 9 5000 0071',
      medicamento: {
        nombre: 'Anticoagulante de ejemplo A (ficticio)',
        retomar_horas_despues: 24,
      },
      acompanante_dia_cirugia: {
        nombre: 'Familiar ficticio',
        parentesco: 'hija',
      },
      familiar_que_ayuda: null,
      acompanantes_solo_ver: [],
      invitacion_pendiente: null,
      marcas: [],
      checklist_ingreso: [],
      llamadas: [],
      cambio_fecha: null,
      es_lista_enfermera: true,
    },
  ];
}

// ---------------------------------------------------------------------------
// R8 · Datos leídos desde los JSON del desafío.
// Los JSON mandan en todo lo que definen (pasos, horas, códigos, marcas);
// la app solo agrega lo que los JSON no traen (glosario, nombres ficticios, etc.).
// ---------------------------------------------------------------------------

type PasoJson = (typeof procedimientosJson)['procedimientos'][number]['pasos'][number];

export const PROCEDIMIENTOS: Procedimiento[] = procedimientosJson.procedimientos.map((pj) => {
  const app = PROCEDIMIENTOS_APP.find((p) => p.procedimiento_id === pj.procedimiento_id);
  return {
    ...(app ?? {}),
    procedimiento_id: pj.procedimiento_id,
    nombre: pj.nombre,
    especialidad_codigo: pj.especialidad_codigo,
    duracion_estimada_min: pj.duracion_estimada_min,
    aviso: pj.aviso,
    pasos: pj.pasos.map((sj: PasoJson) => {
      const extra = app?.pasos.find((s) => s.paso_id === sj.paso_id);
      return {
        ...(extra ?? {}),
        paso_id: sj.paso_id,
        titulo: sj.titulo,
        texto_simple: sj.texto_simple,
        desfase_horas: sj.desfase_horas,
        tipo: sj.tipo as Procedimiento['pasos'][number]['tipo'],
        critico: sj.critico,
      };
    }),
  } as Procedimiento;
});

export const CAMBIOS_SIMULADOS: CambioSimulado[] = cambiosJson.length ? cambiosJson : CAMBIOS_SIMULADOS_APP;

function marcasDesdeJson(base: PacienteDemo, pasos: string[], fecha: string): PacienteDemo['marcas'] {
  return pasos.map(
    (paso_id) =>
      base.marcas.find((m) => m.paso_id === paso_id) ?? {
        paso_id,
        marcado_por: 'Paciente',
        marcado_por_rol: 'paciente',
        fecha_hora: fecha,
      },
  );
}

/**
 * Casos felices de la guía: la persona ya hizo, a su hora, cada paso que se marca y cuya
 * fecha ya pasó. Así el Inicio muestra solo lo que de verdad le falta.
 * Se suman a los pasos_marcados del JSON; recomendaciones y pasos del día no se marcan.
 */
function marcasCasoFeliz(
  procedimientoId: string,
  inicio: string,
  ahora: string,
  marcas: PacienteDemo['marcas']
): PacienteDemo['marcas'] {
  const proc = PROCEDIMIENTOS.find((p) => p.procedimiento_id === procedimientoId);
  if (!proc) return marcas;
  const extra = proc.pasos
    .filter((paso) => !PASOS_RECORDATORIO[paso.paso_id])
    .filter((paso) => !marcas.some((m) => m.paso_id === paso.paso_id))
    .map((paso) => ({ paso, hora: addHours(inicio, paso.desfase_horas) }))
    .filter(({ hora }) => toUtcMs(hora) <= toUtcMs(ahora))
    .map(({ paso, hora }) => ({
      paso_id: paso.paso_id,
      marcado_por: 'Paciente',
      marcado_por_rol: 'paciente' as const,
      fecha_hora: hora,
    }));
  return [...marcas, ...extra];
}

export function createInitialPacientesDemo(): PacienteDemo[] {
  const app = pacientesDemoApp();
  return pacientesJson.pacientes.map((pj) => {
    const base = app.find((p) => p.paciente_id === pj.paciente_id) ?? { ...app[0], paciente_id: pj.paciente_id, nombre_display: `Paciente ${pj.paciente_id}`, invitacion_pendiente: null, marcas: [] };
    return {
      ...base,
      tipo_identificador: pj.tipo_identificador as 7,
      codigo_cirugia: pj.codigo_cirugia,
      procedimiento_id: pj.procedimiento_id,
      inicio: pj.inicio,
      acompanante_dia_cirugia: { nombre: pj.acompanante.nombre, parentesco: pj.acompanante.parentesco },
      marcas: marcasCasoFeliz(
        pj.procedimiento_id,
        pj.inicio,
        INITIAL_AHORA,
        marcasDesdeJson(base, pj.pasos_marcados, '2027-01-10T18:20')
      ),
    };
  });
}

export function createInitialListaEnfermera(): PacienteDemo[] {
  const app = listaEnfermeraApp();
  return pacientesJson.lista_enfermera.pacientes.map((pj) => {
    const base = app.find((p) => p.paciente_id === pj.paciente_id) ?? { ...app[0], paciente_id: pj.paciente_id, nombre_display: `Paciente ${pj.paciente_id}`, codigo_cirugia: `CIR-7${pj.paciente_id.slice(-3)}`, marcas: [] };
    return {
      ...base,
      procedimiento_id: pj.procedimiento_id,
      inicio: pj.inicio,
      marcas: marcasDesdeJson(base, pj.pasos_marcados, '2027-01-10T16:00'),
    };
  });
}

// ---------------------------------------------------------------------------
// Solicitudes de reprogramación que la clínica envía a Enfermería.
// Fecha y motivo corto salen de cambios_simulados.json; la app agrega el contexto
// para la enfermera y el motivo en palabras simples para el mensaje al paciente.
// ---------------------------------------------------------------------------
export interface SolicitudReprogramacion {
  paciente_id: string;
  nuevo_inicio: string;
  motivo: string;
  detalle: string;
  motivo_paciente: string;
  solicitado_por: string;
  recibida: string;
}

const CONTEXTO_REPROGRAMACION: Record<
  string,
  Pick<SolicitudReprogramacion, 'detalle' | 'motivo_paciente' | 'solicitado_por' | 'recibida'>
> = {
  'PAC-061': {
    detalle:
      'El pabellón 3 quedó fuera de servicio por una falla en la máquina de anestesia. La cirugía se traslada al pabellón 1, que tiene el primer cupo disponible.',
    motivo_paciente: 'la sala de cirugía quedó en reparación y la cirugía se hará en otra sala',
    solicitado_por: 'Coordinación de pabellones',
    recibida: '2027-01-11T08:10',
  },
  'PAC-062': {
    detalle:
      'La cirugía anterior del equipo de Gastroenterología se extendió. El procedimiento se mantiene el mismo día, dos horas y media más tarde.',
    motivo_paciente: 'la cirugía anterior se demoró más de lo previsto',
    solicitado_por: 'Jefatura de pabellón',
    recibida: '2027-01-11T08:25',
  },

};

// Solo los cambios de cambios_simulados.json.
export const SOLICITUDES_REPROGRAMACION: SolicitudReprogramacion[] = CAMBIOS_SIMULADOS
  .filter((c) => CONTEXTO_REPROGRAMACION[c.paciente_id])
  .map((c) => ({ ...c, ...CONTEXTO_REPROGRAMACION[c.paciente_id] }));

/** Nombre para mostrar en pantallas del producto, sin la marca «(ficticio)» de los datos. */
export function nombreVisible(nombre: string): string {
  return nombre.replace(/\s*\((acompañante )?fictici[ao]\)/i, '').trim();
}

/** Enfermera a cargo del seguimiento en este turno (dato ficticio de la app). */
export const ENFERMERA_TURNO = {
  nombre: 'Camila Fuentes',
  cargo: 'Enfermera de seguimiento preoperatorio',
  turno: 'Turno de mañana',
};
