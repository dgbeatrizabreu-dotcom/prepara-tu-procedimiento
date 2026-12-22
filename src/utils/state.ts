import {
  createInitialListaEnfermera,
  createInitialPacientesDemo,
  INITIAL_AHORA,
} from '../data/seed';
import { AppState } from '../types';

const STORAGE_KEY = 'prepara_tu_procedimiento_mvp_v2';
// La portada aparece al abrir la demo en una pestaña nueva; al recargar se conserva el lugar.
const PORTADA_KEY = 'prepara_tu_procedimiento_portada_vista';

export function portadaVista(): boolean {
  try {
    return window.sessionStorage.getItem(PORTADA_KEY) === '1';
  } catch {
    return false;
  }
}

export function olvidarPortadaVista(): void {
  try {
    window.sessionStorage.removeItem(PORTADA_KEY);
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}

export function marcarPortadaVista(): void {
  try {
    window.sessionStorage.setItem(PORTADA_KEY, '1');
  } catch {
    // Sin almacenamiento: la portada volverá a aparecer al recargar.
  }
}

export function getInitialState(): AppState {
  return {
    ahora: INITIAL_AHORA,
    pacientes: createInitialPacientesDemo(),
    listaEnfermera: createInitialListaEnfermera(),
    rememberedCode: null,
    activePacienteId: 'PAC-061',
    activeRole: 'paciente',
    route: 'whatsapp-entry',
    selectedStepId: null,
    selectedNursePacienteId: null,
    selectedInviteToken: null,
    lastWhatsAppPreviews: [],
    fontScale: 100,
  };
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = getInitialState();
    const state: AppState = {
      ...base,
      ...parsed,
      pacientes: Array.isArray(parsed.pacientes) ? parsed.pacientes : base.pacientes,
      listaEnfermera: Array.isArray(parsed.listaEnfermera)
        ? parsed.listaEnfermera
        : base.listaEnfermera,
      lastWhatsAppPreviews: Array.isArray(parsed.lastWhatsAppPreviews)
        ? parsed.lastWhatsAppPreviews
        : [],
      fontScale: parsed.fontScale && [100, 125, 150, 200].includes(parsed.fontScale) ? parsed.fontScale : 100,
    };
    // CA17: Si el teléfono recuerda el código, entra directo a Inicio
    if (state.rememberedCode && state.route === 'welcome') {
      const matched = state.pacientes.find(
        (p) => p.codigo_cirugia.toUpperCase() === state.rememberedCode!.toUpperCase()
      );
      if (matched) {
        state.activePacienteId = matched.paciente_id;
        state.activeRole = 'paciente';
        state.route = 'home';
      }
    }
    return state;
  } catch {
    return getInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function clearState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
