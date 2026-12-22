import {
  CalendarDays,
  HelpCircle,
  Home,
  Type,
  Users,
} from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { ActiveRole, FontScale, ScreenRoute } from '../types';
import { ESTABLECIMIENTO } from '../data/seed';
import { ClinicLogo } from './ClinicLogo';

interface ShellProps {
  route: ScreenRoute;
  activeRole: ActiveRole;
  fontScale: FontScale;
  onSetFontScale: (scale: FontScale) => void;
  onNavigate: (route: ScreenRoute) => void;
  children: ReactNode;
}

const PATIENT_NAV: Array<{
  id: ScreenRoute;
  label: string;
  icon: typeof Home;
  matches: ScreenRoute[];
}> = [
  {
    id: 'home',
    label: 'Inicio',
    icon: Home,
    matches: ['home', 'change-notice', 'step-detail'],
  },
  {
    id: 'plan',
    label: 'Mi Guía',
    icon: CalendarDays,
    matches: ['plan', 'checklist'],
  },
  {
    id: 'family',
    label: 'Familia',
    icon: Users,
    matches: ['family', 'family-invite', 'family-share', 'family-remove'],
  },
  {
    id: 'help',
    label: 'Información',
    icon: HelpCircle,
    matches: ['help', 'surgery-day'],
  },
];

const FONT_OPTIONS: Array<{ value: FontScale; label: string; hint: string }> = [
  { value: 100, label: 'Normal', hint: '100%' },
  { value: 125, label: 'Grande', hint: '125%' },
  { value: 150, label: 'Más grande', hint: '150%' },
  { value: 200, label: 'Muy grande', hint: '200%' },
];

export function Shell({
  route,
  activeRole,
  fontScale,
  onSetFontScale,
  onNavigate,
  children,
}: ShellProps) {
  // R5: con texto grande la barra inferior pasa a 2 columnas (y sin íconos desde 150 %) para no cortar etiquetas.
  const navGrande = fontScale >= 125;
  const navSinIconos = fontScale >= 150;
  const navPb = 'pb-28'; // en rem: crece junto con el texto
  const [a11yOpen, setA11yOpen] = useState(false);
  const a11yRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!a11yOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (a11yRef.current && !a11yRef.current.contains(e.target as Node)) {
        setA11yOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setA11yOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [a11yOpen]);

  const showPatientNav = activeRole === 'paciente' || activeRole === 'familiar';
  const isEntryScreen =
    route === 'whatsapp-entry' ||
    route === 'whatsapp-reminder' ||
    route === 'welcome' ||
    route === 'invite-landing' ||
    route === 'invite-register';
  const isNurse = activeRole === 'enfermeria' || route.startsWith('nurse');
  const isCompanion = activeRole === 'acompanante' || route === 'companion';
  const showHeaderLogo = route !== 'welcome';

  return (
    <div className="min-h-screen overflow-x-clip flex flex-col text-[#171429]">
      {/* Skip link for keyboard accessibility */}
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-[#5b46d6] focus:px-4 focus:py-2 focus:text-white focus:font-semibold"
      >
        Ir al contenido principal
      </a>

      {/* Top Bar */}
      <header className="no-print border-b border-[#e7e3f4]/80 bg-white/80 backdrop-blur-md relative z-30">
        <div className="mx-auto flex min-h-[56px] lg:min-h-[64px] max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:gap-8">
          {showHeaderLogo ? (
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  isNurse
                    ? 'nurse'
                    : isCompanion
                    ? 'companion'
                    : showPatientNav && !isEntryScreen
                    ? 'home'
                    : 'welcome'
                )
              }
              aria-label={isNurse ? `${ESTABLECIMIENTO.nombre} — Enfermería` : `${ESTABLECIMIENTO.nombre} — Inicio`}
              className="whitespace-nowrap shrink-0 min-h-[44px] flex items-center"
            >
              <ClinicLogo size="sm" />
            </button>
          ) : (
            <span aria-hidden="true" />
          )}

          {showPatientNav && !isEntryScreen && (
            <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-4">
              {PATIENT_NAV.map((item) => {
                const active = item.matches.includes(route);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`min-h-[48px] whitespace-nowrap shrink-0 rounded-full px-4 text-base font-medium transition-colors ${
                      active
                        ? 'bg-[#5b46d6] text-white font-semibold shadow-[0_6px_16px_rgba(91,70,214,0.22)]'
                        : 'text-[#4e4a66] hover:bg-[#efebfc] hover:text-[#171429]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {/* Botón de accesibilidad (tamaño de lectura) siempre visible en la barra superior */}
            <div className="relative" ref={a11yRef}>
              <button
                type="button"
                onClick={() => setA11yOpen((o) => !o)}
                aria-expanded={a11yOpen}
                aria-haspopup="menu"
                aria-label={`Letra${fontScale > 100 ? ` ${fontScale}%` : ''}, cambiar tamaño`}
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-full border px-4 py-1.5 text-base font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 ${
                  fontScale > 100
                    ? 'border-[#5b46d6] bg-[#efebfc] text-[#5b46d6] font-semibold'
                    : 'border-[#e7e3f4] bg-white text-[#171429] hover:bg-[#f1effa]'
                }`}
              >
                <Type className="h-5 w-5 shrink-0 text-[#5b46d6]" aria-hidden="true" />
                <span>Letra</span>
                {fontScale > 100 && (
                  <span className="font-mono text-base tabular-nums">{fontScale}%</span>
                )}
              </button>

              {a11yOpen && (
                <div
                  role="menu"
                  aria-label="Tamaño de letra"
                  className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#e7e3f4] bg-white p-2 shadow-[0_12px_32px_rgba(23,20,41,0.14)] z-50 text-base"
                >
                  <p className="px-3 py-1.5 text-base font-semibold text-[#6c6885]">
                    Tamaño de letra
                  </p>
                  <div className="space-y-1">
                    {FONT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={fontScale === opt.value}
                        onClick={() => {
                          onSetFontScale(opt.value);
                          setA11yOpen(false);
                        }}
                        className={`w-full min-h-[48px] flex items-center justify-between rounded-xl px-3 text-base font-medium transition-colors ${
                          fontScale === opt.value
                            ? 'bg-[#efebfc] text-[#5b46d6] font-semibold'
                            : 'text-[#171429] hover:bg-[#f7f6fc]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="font-mono text-base tabular-nums text-[#6c6885]">
                          {opt.hint}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="contenido-principal"
        tabIndex={-1}
        className={`flex-1 w-full outline-none ${
          route === 'home'
            ? `bg-white ${showPatientNav && !isEntryScreen ? `${navPb} lg:pb-12` : 'pb-12'}`
            : `mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-8 ${
                showPatientNav && !isEntryScreen ? `${navPb} lg:pb-12` : 'pb-12'
              }`
        }`}
      >
        {children}
      </main>

      {/* Floating Rounded-Full Mobile Bottom Tab Bar */}
      {showPatientNav && !isEntryScreen && (
        <div className={`no-print lg:hidden fixed bottom-3 z-40 flex justify-center pointer-events-none ${navGrande ? 'left-2 right-2' : 'left-4 right-4'}`}>
          <nav
            aria-label="Navegación inferior"
            className="pointer-events-auto w-full max-w-sm rounded-[1.75rem] border border-[#ece9f7] bg-white/95 backdrop-blur-md p-1.5 shadow-[0_10px_32px_rgba(23,20,41,0.12)]"
          >
            <div className={navGrande ? 'grid grid-cols-2 gap-1' : 'flex gap-0.5'}>
              {PATIENT_NAV.map((item) => {
                const Icon = item.icon;
                const active = item.matches.includes(route);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-w-0 flex-auto flex-col items-center justify-center gap-0.5 min-h-[56px] rounded-full px-1.5 transition-all ${
                      active
                        ? 'bg-[#5b46d6] text-white shadow-[0_4px_12px_rgba(91,70,214,0.28)]'
                        : 'text-[#4e4a66] hover:bg-[#f1effa]'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 shrink-0 ${navSinIconos ? 'hidden' : ''} ${active ? 'stroke-[2.2]' : 'stroke-[1.9]'}`}
                      aria-hidden="true"
                    />
                    <span className="max-w-full text-base font-medium leading-tight text-center [overflow-wrap:normal]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
