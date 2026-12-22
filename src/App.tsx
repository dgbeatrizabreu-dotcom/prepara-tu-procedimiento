import { useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmarPaso } from './components/ConfirmarPaso';
import { DemoBar } from './components/DemoBar';
import { adaptarTexto, TerminosProvider } from './utils/terminos';
import { DemoCover } from './components/DemoCover';
import { DemoControlDrawer, DestinoDemo } from './components/DemoControlDrawer';
import {
  AcompananteDatos,
  CompanionFormScreen,
  CompanionScreen,
  FamilyRemoveScreen,
  FamilyScreen,
  FamilyShareScreen,
  InviteLandingScreen,
  InviteRegisterScreen,
} from './components/FamilyAndCompanionScreens';
import {
  ChangeNoticeScreen,
  HomeScreen,
  StepDetailScreen,
} from './components/HomeScreen';
import {
  NurseCallScreen,
  NurseListScreen,
  NursePatientScreen,
  NurseRescheduleScreen,
} from './components/NurseScreens';
import {
  ChecklistScreen,
  HelpScreen,
  PlanScreen,
  SurgeryDayScreen,
} from './components/PlanAndInfoScreens';
import { Shell } from './components/Shell';
import { WelcomeScreen } from './components/WelcomeScreen';
import { WhatsAppEntryScreen } from './components/WhatsAppEntryScreen';
import { WhatsAppReminderScreen } from './components/WhatsAppReminderScreen';
import {
  ActiveRole,
  AppState,
  PacienteDemo,
  RegistroLlamada,
  ScreenRoute,
} from './types';
import { formatDiaFecha, formatFechaHoraCorta, formatHora } from './utils/dateTime';
import { ESTABLECIMIENTO } from './data/seed';
import {
  applyReschedule,
  buildPlan,
  getArrivalIso,
  getPendientes,
  Pendiente,
  PENDIENTE_ACOMPANANTE,
    getProcedimiento,
  instruccionConHora,

  isStepMarkableOnDate,
} from './utils/engine';
import { abrirEnCalendario } from './utils/ics';
import { useBotonAtras } from './utils/useBotonAtras';
import {
  clearState,
  getInitialState,
  loadState,
    marcarPortadaVista,
  olvidarPortadaVista,

  portadaVista,
  saveState,
} from './utils/state';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [demoOpen, setDemoOpen] = useState(false);
  const [enPortada, setEnPortada] = useState(() => !portadaVista());
  const [toast, setToast] = useState<{ texto: string } | null>(null);
  const avisoNuevo = useRef(false);
  const [pasoPorConfirmar, setPasoPorConfirmar] = useState<string | null>(null);
  const [prevRouteBeforeDetail, setPrevRouteBeforeDetail] = useState<ScreenRoute>('home');
  const [prefilledCode, setPrefilledCode] = useState<string>('');
  // Recorrido de pendientes: se fija al abrirlo para que «1 de 2» no cambie al marcar.
  const [recorrido, setRecorrido] = useState<{ lista: Pendiente[]; indice: number } | null>(null);
  const [surgeryDayFrom, setSurgeryDayFrom] = useState<ScreenRoute>('home');

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${state.fontScale}%`;
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [state.fontScale]);

  // Salir a cualquier otra pantalla o cambiar de paciente termina el recorrido.
  useEffect(() => {
    if (state.route !== 'step-detail' && state.route !== 'family-invite') setRecorrido(null);
  }, [state.route]);
  useEffect(() => {
    setRecorrido(null);
  }, [state.activePacienteId, state.activeRole]);

    // Botón Atrás del teléfono: vuelve a la pantalla anterior en vez de salir de la guía.
  const enRecorrido = state.route === 'step-detail' || state.route === 'family-invite';
  const lugar = {
    enPortada,
    route: state.route,
    activeRole: state.activeRole,
    activePacienteId: state.activePacienteId,
    selectedStepId: state.selectedStepId,
    selectedNursePacienteId: state.selectedNursePacienteId,
    recorrido: enRecorrido ? recorrido : null,
  };
  const claveLugar = enPortada
    ? 'portada'
    : [
        state.route,
        state.activeRole,
        state.activePacienteId,
        state.route === 'step-detail' ? state.selectedStepId : '',
        state.route.startsWith('nurse-') ? state.selectedNursePacienteId : '',
        enRecorrido && recorrido ? recorrido.indice : '',
      ].join('|');
  useBotonAtras(
    claveLugar,
    lugar,
    ({ enPortada: portada, recorrido: rec, ...destino }) => {
      setDemoOpen(false);
      setEnPortada(portada);
      setRecorrido(rec);
      setState((prev) => ({ ...prev, ...destino }));
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    // Al entrar con el código, Atrás no vuelve a pedirlo.
    (anterior) => anterior.startsWith('welcome|') && state.route === 'home'
  );

    // Los avisos quedan hasta que la persona los cierra o pasa a otra pantalla.
  const notify = (texto: string) => {
    avisoNuevo.current = true;
    setToast({ texto });
  };
  useEffect(() => {
    if (!avisoNuevo.current) setToast(null);
    setPasoPorConfirmar(null);
  }, [claveLugar]);
  useEffect(() => {
    avisoNuevo.current = false;
  }, [toast]);

  const activePaciente: PacienteDemo = useMemo(() => {
    return (
      state.pacientes.find((p) => p.paciente_id === state.activePacienteId) ??
      state.pacientes[0]
    );
  }, [state.pacientes, state.activePacienteId]);

  const activeProcedimiento = useMemo(
    () => getProcedimiento(activePaciente.procedimiento_id),
    [activePaciente.procedimiento_id]
  );

  const activePlan = useMemo(
    () => buildPlan(activePaciente, activeProcedimiento, state.ahora),
    [activePaciente, activeProcedimiento, state.ahora]
  );

  const selectedNursePaciente: PacienteDemo | undefined = useMemo(() => {
    if (!state.selectedNursePacienteId) return undefined;
    return (
      state.listaEnfermera.find((p) => p.paciente_id === state.selectedNursePacienteId) ??
      state.pacientes.find((p) => p.paciente_id === state.selectedNursePacienteId)
    );
  }, [state.selectedNursePacienteId, state.listaEnfermera, state.pacientes]);

  const updatePacienteById = (
    pacienteId: string,
    updater: (p: PacienteDemo) => PacienteDemo
  ) => {
    setState((prev) => ({
      ...prev,
      pacientes: prev.pacientes.map((p) =>
        p.paciente_id === pacienteId ? updater(p) : p
      ),
      listaEnfermera: prev.listaEnfermera.map((p) =>
        p.paciente_id === pacienteId ? updater(p) : p
      ),
    }));
  };

  const handleNavigate = (route: ScreenRoute) => {
    if (route === 'surgery-day' && state.route !== 'surgery-day') {
      setSurgeryDayFrom(state.route);
    }
    setState((prev) => ({ ...prev, route }));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSubmitCode = (code: string) => {
    const matched = state.pacientes.find(
      (p) => p.codigo_cirugia.toUpperCase() === code.toUpperCase()
    );
    if (!matched) return;
    setPrefilledCode('');
    setState((prev) => ({
      ...prev,
      rememberedCode: matched.codigo_cirugia,
      activePacienteId: matched.paciente_id,
      activeRole: 'paciente',
      route: 'home',
    }));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleStep = (pasoId: string) => {
    const targetStep = activePlan.find((s) => s.paso_id === pasoId);
    const existingMark = activePaciente.marcas.find((m) => m.paso_id === pasoId);

    // Un paso realizado queda registrado: no se puede desmarcar.
    if (existingMark) return;

    if (targetStep && !isStepMarkableOnDate(targetStep, state.ahora)) {
      notify(
        `Podrás marcar este paso el ${formatDiaFecha(targetStep.programado, false)}.`
      );
      return;
    }

        setPasoPorConfirmar(pasoId);
  };

    const pasoAConfirmar = activePlan.find((s) => s.paso_id === pasoPorConfirmar);
  const handleConfirmarPaso = (pasoId: string) => {
    setPasoPorConfirmar(null);
    const isFamiliar =
      state.activeRole === 'familiar' && Boolean(activePaciente.familiar_que_ayuda);
    const authorName = isFamiliar
      ? `${activePaciente.familiar_que_ayuda!.nombre} (${activePaciente.familiar_que_ayuda!.parentesco})`
      : 'Paciente';

    updatePacienteById(activePaciente.paciente_id, (p) => {
      if (p.marcas.some((m) => m.paso_id === pasoId)) return p;
      notify('¡Muy bien! Marcaste este paso como hecho.');
      return {
        ...p,
        marcas: [
          ...p.marcas,
          {
            paso_id: pasoId,
            marcado_por: authorName,
            marcado_por_rol: isFamiliar ? 'familiar' : 'paciente',
            fecha_hora: state.ahora,
          },
        ],
      };
    });
  };

  const irAPendiente = (lista: Pendiente[], indice: number) => {
    const pendiente = lista[indice];
    if (!pendiente) {
      handleNavigate('home');
      return;
    }
    setRecorrido({ lista, indice });
    setPrevRouteBeforeDetail('home');
    setState((prev) => ({
      ...prev,
      ...(pendiente.id === PENDIENTE_ACOMPANANTE
        ? { route: 'family-invite' as const }
        : { selectedStepId: pendiente.id, route: 'step-detail' as const }),
    }));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const abrirPendientes = () => irAPendiente(getPendientes(activePaciente, activePlan), 0);

  const flujo = recorrido && recorrido.lista.length > 1
    ? {
        actual: recorrido.indice + 1,
        total: recorrido.lista.length,
        siguiente: recorrido.lista[recorrido.indice + 1]?.titulo ?? null,
        onSiguiente: () => irAPendiente(recorrido.lista, recorrido.indice + 1),
      }
    : undefined;

  const handleToggleChecklistItem = (itemId: string) => {
    updatePacienteById(activePaciente.paciente_id, (p) => {
      const has = p.checklist_ingreso.includes(itemId);
      return {
        ...p,
        checklist_ingreso: has
          ? p.checklist_ingreso.filter((id) => id !== itemId)
          : [...p.checklist_ingreso, itemId],
      };
    });
  };

  const handleOpenStep = (pasoId: string) => {
    setPrevRouteBeforeDetail(state.route === 'step-detail' ? prevRouteBeforeDetail : state.route);
    setState((prev) => ({
      ...prev,
      selectedStepId: pasoId,
      route: 'step-detail',
    }));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleDownloadAllIcs = () => {
    // Un solo evento: la cirugía, con la hora de llegada y los pasos importantes en la nota.
    const pasos = activePlan
      .filter((s) => s.critico && !s.informativo)
      .map((s) => `• ${s.titulo}: ${formatFechaHoraCorta(s.programado)}`)
      .join('\n');
    abrirEnCalendario({
      titulo: `${activeProcedimiento.nombre} · ${ESTABLECIMIENTO.nombre}`,
      inicio: getArrivalIso(activePaciente, activeProcedimiento),
      fin: activePaciente.inicio,
      detalle: adaptarTexto(
        `Llega a: ${ESTABLECIMIENTO.recepcion}. Cirugía a las ${formatHora(activePaciente.inicio)}.\n\nPasos importantes:\n${pasos}\n\nCódigo de cirugía: ${activePaciente.codigo_cirugia}`,
        activeProcedimiento
      ),
    });
  };

  const handleCreateShareLink = () => {
    const token = `INV-${activePaciente.codigo_cirugia.replace('CIR-', '')}-${Math.floor(
      100 + Math.random() * 900
    )}`;
    updatePacienteById(activePaciente.paciente_id, (p) => ({
      ...p,
      invitacion_pendiente: {
        token,
        rol: 'ayuda',
        nombre: '',
        parentesco: '',
        telefono: '',
        creada_en: state.ahora,
        estado: 'pendiente',
      },
    }));
    notify('El enlace para tu acompañante está listo.');
    handleNavigate('family-share');
  };

  const saveAcompanante = (data: AcompananteDatos, por: 'paciente' | 'acompanante') => {
    updatePacienteById(activePaciente.paciente_id, (p) => ({
      ...p,
      familiar_que_ayuda: {
        nombre: data.nombre,
        run: data.run,
        tipo_identificador: 1,
        telefono: data.telefono,
        parentesco: data.parentesco,
        correo: data.correo,
        registrado_en: state.ahora,
        registrado_por: por,
      },
      acompanante_dia_cirugia: { nombre: data.nombre, parentesco: data.parentesco },
      invitacion_pendiente: null,
    }));
  };

  // El paciente agrega o edita los datos de su acompañante
  const handleSaveAcompananteByPatient = (data: AcompananteDatos) => {
    saveAcompanante(data, 'paciente');
    notify(`Listo. Guardamos los datos de ${data.nombre}.`);
    handleNavigate(recorrido ? 'home' : 'family');
  };

  // El acompañante completa sus datos desde el enlace y pasa a su vista de solo lectura
  const handleRegisterFamiliar = (data: AcompananteDatos) => {
    saveAcompanante(data, 'acompanante');
    setState((prev) => ({
      ...prev,
      activeRole: 'acompanante',
      route: 'companion',
    }));
    notify(`Gracias, ${data.nombre}. Guardamos tus datos.`);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleRemoveFamiliar = () => {
    const name = activePaciente.familiar_que_ayuda?.nombre ?? 'Tu acompañante';
    updatePacienteById(activePaciente.paciente_id, (p) => ({
      ...p,
      familiar_que_ayuda: null,
      invitacion_pendiente: null,
    }));
    setState((prev) => ({
      ...prev,
      activeRole: prev.activeRole === 'familiar' ? 'paciente' : prev.activeRole,
      route: 'family',
    }));
    notify(`Quitamos los datos de ${name}. Ahora agrega a otra persona.`);
  };

  const handleSwitchRole = (role: ActiveRole) => {
    let nextRoute: ScreenRoute = 'home';
    if (role === 'enfermeria') nextRoute = 'nurse';
    if (role === 'acompanante') nextRoute = 'companion';
    setState((prev) => ({
      ...prev,
      activeRole: role,
      route: nextRoute,
    }));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAplicarDemo = (destino: DestinoDemo, pacienteId: string) => {
    setState((prev) => ({ ...prev, activePacienteId: pacienteId }));
    if (destino === 'whatsapp-entry' || destino === 'whatsapp-reminder') {
      setState((prev) => ({ ...prev, activeRole: 'paciente', route: destino }));
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      handleSwitchRole(destino);
    }
    setDemoOpen(false);
  };

  const handleSaveCall = (pacienteId: string, callData: Omit<RegistroLlamada, 'id'>) => {
    const newCall: RegistroLlamada = {
      ...callData,
      id: `LL-${Date.now()}`,
    };
    updatePacienteById(pacienteId, (p) => ({
      ...p,
      llamadas: [...p.llamadas, newCall],
    }));
    setState((prev) => ({
      ...prev,
      route: 'nurse-patient',
    }));
    notify(`Llamada registrada para ${pacienteId}.`);
  };

  const handleConfirmReschedule = (
    pacienteId: string,
    nuevoInicio: string,
    motivo: string
  ) => {
    const target =
      state.listaEnfermera.find((p) => p.paciente_id === pacienteId) ??
      state.pacientes.find((p) => p.paciente_id === pacienteId);
    if (!target) return;

    const { updated, previews } = applyReschedule(
      target,
      nuevoInicio,
      motivo,
      state.ahora
    );
    updatePacienteById(pacienteId, () => updated);
    setState((prev) => ({
      ...prev,
      lastWhatsAppPreviews: previews,
    }));
    notify('Cambio confirmado. Se envió el WhatsApp al paciente.');
  };

  const handleResetDemo = () => {
    clearState();
    setPrefilledCode('');
        setState(getInitialState());
    setToast(null);
    olvidarPortadaVista();
    setEnPortada(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

    // La demo siempre empieza desde cero, en el mensaje que recibe el paciente.
  const handleStartDemo = () => {
    marcarPortadaVista();
    clearState();
    setPrefilledCode('');
    setState(getInitialState());
    setEnPortada(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    // Sin esto, el foco del teclado se pierde al desaparecer «Empezar».
    window.requestAnimationFrame(() =>
      document.getElementById('contenido-principal')?.focus({ preventScroll: true })
    );
  };

  const renderScreen = () => {
    switch (state.route) {
      case 'whatsapp-entry':
        return (
          <WhatsAppEntryScreen
            paciente={activePaciente}
            onOpenGuide={() => {
              setPrefilledCode('');
              handleNavigate('welcome');
            }}
          />
        );

      case 'whatsapp-reminder':
        return <WhatsAppReminderScreen paciente={activePaciente} ahora={state.ahora} />;

      case 'welcome':
        return (
          <WelcomeScreen
            pacientes={state.pacientes}
            initialCode={prefilledCode}
            onSubmitCode={handleSubmitCode}
          />
        );

      case 'home':
        return (
          <HomeScreen
            paciente={activePaciente}
            procedimiento={activeProcedimiento}
            plan={activePlan}
            ahora={state.ahora}
            activeRole={state.activeRole}
            fontScale={state.fontScale}
            onAbrirPendientes={abrirPendientes}
            onNavigate={handleNavigate}
          />
        );

      case 'change-notice':
        return (
          <ChangeNoticeScreen
            paciente={activePaciente}
            plan={activePlan}
            onBack={() => handleNavigate('home')}
            onMarkSeen={() => {
              updatePacienteById(activePaciente.paciente_id, (p) =>
                p.cambio_fecha
                  ? { ...p, cambio_fecha: { ...p.cambio_fecha, visto: true } }
                  : p
              );
              handleNavigate('home');
            }}
            onDownloadAllIcs={handleDownloadAllIcs}
          />
        );

      case 'step-detail': {
        const step = activePlan.find((s) => s.paso_id === state.selectedStepId);
        if (!step) {
          return (
            <HomeScreen
              paciente={activePaciente}
              procedimiento={activeProcedimiento}
              plan={activePlan}
              ahora={state.ahora}
              activeRole={state.activeRole}
              fontScale={state.fontScale}
              onAbrirPendientes={abrirPendientes}
              onNavigate={handleNavigate}
            />
          );
        }
        return (
          <StepDetailScreen
            paciente={activePaciente}
            procedimiento={activeProcedimiento}
            step={step}
            ahora={state.ahora}
            onBack={() =>
              recorrido
                ? irAPendiente(recorrido.lista, recorrido.indice - 1)
                : handleNavigate(prevRouteBeforeDetail)
            }
            onToggleStep={handleToggleStep}
            flujo={flujo}
          />
        );
      }

      case 'plan':
        return (
          <PlanScreen
            paciente={activePaciente}
            procedimiento={activeProcedimiento}
            plan={activePlan}
            ahora={state.ahora}
            onToggleStep={handleToggleStep}
            onOpenStep={handleOpenStep}
            onDownloadAllIcs={handleDownloadAllIcs}
          />
        );

      case 'checklist':
        return (
          <ChecklistScreen
            paciente={activePaciente}
            onToggleItem={handleToggleChecklistItem}
            onBack={() => handleNavigate('home')}
            onOpenSurgeryDay={() => handleNavigate('surgery-day')}
          />
        );

      case 'family':
        return (
          <FamilyScreen
            paciente={activePaciente}
            onNavigate={handleNavigate}
            onCreateShareLink={handleCreateShareLink}
          />
        );

      case 'family-invite':
        return (
          <CompanionFormScreen
            paciente={activePaciente}
            onSubmit={handleSaveAcompananteByPatient}
            onBack={() =>
              recorrido
                ? irAPendiente(recorrido.lista, recorrido.indice - 1)
                : handleNavigate('family')
            }
            flujo={flujo}
          />
        );

      case 'family-share':
        return (
          <FamilyShareScreen
            paciente={activePaciente}
            onBack={() => handleNavigate('family')}
            onOpenInviteDemo={() => handleNavigate('invite-landing')}
          />
        );

      case 'family-remove':
        return (
          <FamilyRemoveScreen
            paciente={activePaciente}
            onConfirm={handleRemoveFamiliar}
            onCancel={() => handleNavigate('family')}
          />
        );

      case 'help':
        return (
          <HelpScreen />
        );

      case 'surgery-day':
        return (
          <SurgeryDayScreen onBack={() => handleNavigate(surgeryDayFrom)} />
        );

      case 'invite-landing':
        return (
          <InviteLandingScreen
            paciente={activePaciente}
            procedimiento={activeProcedimiento}
            onContinue={() => handleNavigate('invite-register')}
            onBack={() => handleNavigate('family')}
          />
        );

      case 'invite-register':
        return (
          <InviteRegisterScreen
            paciente={activePaciente}
            onRegister={handleRegisterFamiliar}
            onBack={() => handleNavigate('invite-landing')}
          />
        );

      case 'companion':
        return (
          <CompanionScreen
            paciente={activePaciente}
            procedimiento={activeProcedimiento}
            plan={activePlan}
            ahora={state.ahora}
            onOpenSurgeryDay={() => handleNavigate('surgery-day')}
          />
        );

      case 'nurse':
        return (
          <NurseListScreen
            ahora={state.ahora}
            listaEnfermera={state.listaEnfermera}
            pacientesDemo={state.pacientes}
            onOpenPatient={(pacienteId) => {
              setState((prev) => ({
                ...prev,
                selectedNursePacienteId: pacienteId,
                route: 'nurse-patient',
              }));
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        );

      case 'nurse-patient':
        if (!selectedNursePaciente) {
          handleNavigate('nurse');
          return null;
        }
        return (
          <NursePatientScreen
            paciente={selectedNursePaciente}
            ahora={state.ahora}
            onBack={() => handleNavigate('nurse')}
            onOpenCall={() => handleNavigate('nurse-call')}
            previews={state.lastWhatsAppPreviews}
            onConfirmSolicitud={(sol) => {
              handleConfirmReschedule(sol.paciente_id, sol.nuevo_inicio, sol.motivo_paciente);
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        );

      case 'nurse-call':
        if (!selectedNursePaciente) return null;
        return (
          <NurseCallScreen
            paciente={selectedNursePaciente}
            ahora={state.ahora}
            onSaveCall={(call) => handleSaveCall(selectedNursePaciente.paciente_id, call)}
            onBack={() => handleNavigate('nurse-patient')}
          />
        );

      case 'nurse-reschedule':
        if (!selectedNursePaciente) return null;
        return (
          <NurseRescheduleScreen
            paciente={selectedNursePaciente}
            ahora={state.ahora}
            previews={state.lastWhatsAppPreviews}
            onConfirmReschedule={(nuevoInicio, motivo) =>
              handleConfirmReschedule(selectedNursePaciente.paciente_id, nuevoInicio, motivo)
            }
            onBack={() => handleNavigate('nurse-patient')}
          />
        );
    }
  };

    if (enPortada) return <DemoCover onStart={handleStartDemo} />;

  return (
    <>
    <DemoBar
      onRestartFromWhatsApp={handleResetDemo}
      onOpenDemo={() => setDemoOpen(true)}
    />
    <Shell
      route={state.route}
      activeRole={state.activeRole}
      fontScale={state.fontScale}
      onSetFontScale={(scale) => setState((prev) => ({ ...prev, fontScale: scale }))}
      onNavigate={handleNavigate}
    >
      <TerminosProvider
        value={
          state.route.startsWith('nurse-') && selectedNursePaciente
            ? getProcedimiento(selectedNursePaciente.procedimiento_id)
            : activeProcedimiento
        }
      >
        {renderScreen()}
      </TerminosProvider>

      <DemoControlDrawer
        open={demoOpen}
        state={state}
        onClose={() => setDemoOpen(false)}
        onApply={handleAplicarDemo}
      />

      {/* Accessible live toast region */}
      <div
        role="status"
        aria-live="polite"
        className="no-print pointer-events-none fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-md flex justify-center"
      >
        {toast && (
                    <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-3xl bg-[#171429] py-2 pl-5 pr-2 text-white shadow-lg">
            <span className="min-w-0 flex-1 basis-[10rem] py-1 text-base font-medium leading-snug">
              {toast.texto}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="min-h-[48px] shrink-0 rounded-full px-4 text-base font-bold text-white underline underline-offset-4 hover:bg-white/10 focus-visible:outline-white"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>

            {pasoAConfirmar && (
        <ConfirmarPaso
          titulo={pasoAConfirmar.titulo}
          instruccion={instruccionConHora(pasoAConfirmar)}
          onConfirmar={() => handleConfirmarPaso(pasoAConfirmar.paso_id)}
          onCancelar={() => setPasoPorConfirmar(null)}
        />
      )}
    </Shell>
    </>
  );
}
