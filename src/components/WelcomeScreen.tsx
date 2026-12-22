import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Pause,
  Phone,
  Play,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ESTABLECIMIENTO, ETAPAS_DIA_CIRUGIA } from '../data/seed';
import { PacienteDemo } from '../types';
import { normalizarCodigo } from '../utils/codigo';
import { ClinicLogo } from './ClinicLogo';
import { useTerminos } from '../utils/terminos';

interface WelcomeScreenProps {
  pacientes: PacienteDemo[];
  initialCode?: string;
  onSubmitCode: (code: string) => void;
}

export function WelcomeScreen({
  pacientes,
  initialCode = '',
  onSubmitCode,
}: WelcomeScreenProps) {
  const tx = useTerminos();
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    setCode(initialCode);
  }, [initialCode]);

  useEffect(() => {
    if (!videoOpen || !playing) return;
    const timer = window.setInterval(() => {
      setSlideIndex((curr) => (curr + 1) % ETAPAS_DIA_CIRUGIA.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [videoOpen, playing]);

  useEffect(() => {
    if (!videoOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVideoOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [videoOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
        if (!code.trim()) {
      setError(
        `Escribe el código que te enviamos por WhatsApp, por ejemplo CIR-4821. Si no lo tienes, llámanos al ${ESTABLECIMIENTO.telefono_centro}.`
      );
      return;
    }
    const cleaned = normalizarCodigo(code);
    if (!cleaned) {
      setError(
        `Revisa el código. Son las letras CIR y 4 números, como CIR-4821. Si necesitas ayuda, llámanos al ${ESTABLECIMIENTO.telefono_centro}.`
      );
      return;
    }
    const found = pacientes.find((p) => p.codigo_cirugia.toUpperCase() === cleaned);
    if (!found) {
      setError(
        `No encontramos el código ${cleaned}. Revisa que sea igual al de tu WhatsApp. Si necesitas ayuda, llámanos al ${ESTABLECIMIENTO.telefono_centro}.`
      );
      return;
    }
    setError(null);
    onSubmitCode(cleaned);
  };

  const currentStage = ETAPAS_DIA_CIRUGIA[slideIndex];

  return (
    <div className="mx-auto max-w-2xl py-2 sm:py-6 space-y-6 sm:space-y-8">
      {/* Clinic Logo + Guide Title + Main Heading */}
      <header className="space-y-4">
        <ClinicLogo size="lg" />

        <div className="space-y-2.5">
          <p className="text-base font-semibold text-[#5b46d6]">
            Guía de preparación
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#171429]">
            {tx('Pasos a seguir para prepararte para tu cirugía')}
          </h1>
          <p className="text-base leading-relaxed text-[#4e4a66]">
            {tx('Aquí verás qué hacer antes de tu cirugía, con el día y la hora de cada paso.')}
          </p>
        </div>
      </header>

      {/* Code access form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="soft-card rounded-3xl p-5 sm:p-7 space-y-4"
      >
        <div>
          <label
            htmlFor="codigo-cirugia"
            className="block text-base sm:text-lg font-semibold text-[#171429]"
          >
            Escribe el código que te enviamos por WhatsApp
          </label>
          <input
            id="codigo-cirugia"
            name="codigo-cirugia"
            type="text"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="Ej: CIR-4821"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'codigo-error' : undefined}
            className="mt-3 block w-full min-h-[54px] rounded-2xl border border-[#c8bfe8] bg-[#faf9fe] px-4 text-lg font-mono uppercase tracking-wider text-[#171429] placeholder:text-[#6c6885]/70 focus:border-[#5b46d6] focus:bg-white"
          />
        </div>

        {error && (
          <div
            id="codigo-error"
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-2xl border border-[#fca5a5] bg-[#fef2f2] p-3.5 text-base leading-relaxed text-[#991b1b]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[54px] inline-flex items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-6 py-3 text-base font-semibold text-white shadow-[0_8px_20px_rgba(91,70,214,0.28)] transition-colors hover:bg-[#4a37ba]"
        >
          <span>Entrar a mi guía</span>
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </button>
      </form>

      {/* Video link: "Mira cómo será el día de tu cirugía" */}
      <button
        type="button"
        onClick={() => {
          setSlideIndex(0);
          setPlaying(true);
          setVideoOpen(true);
        }}
        className="w-full soft-lavender-card rounded-3xl p-5 flex items-center gap-4 text-left hover:brightness-[0.98] transition-all min-h-[76px]"
      >
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#5b46d6] text-white shadow-[0_6px_16px_rgba(91,70,214,0.28)]"
          aria-hidden="true"
        >
          <Play className="h-5 w-5 ml-0.5" />
        </span>
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block text-base sm:text-lg font-bold text-[#171429]">
            {tx('Mira cómo será el día de tu cirugía')}
          </span>
          <span className="block text-base text-[#4e4a66]">
            Un recorrido corto, paso a paso.
          </span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-[#5b46d6]" aria-hidden="true" />
      </button>

      {/* Large nursing phone number */}
      <section className="soft-card rounded-3xl p-6 text-center space-y-2">
        <p className="text-base font-semibold text-[#4e4a66]">
          ¿Tienes dudas? Llama a enfermería
        </p>
        <a
          href={ESTABLECIMIENTO.telefono_href}
          className="inline-flex min-h-[56px] items-center justify-center gap-3 rounded-full px-4 text-3xl sm:text-4xl font-bold font-mono tracking-tight text-[#5b46d6] hover:underline tabular-nums"
        >
          <Phone className="h-7 w-7 sm:h-8 sm:w-8 shrink-0" aria-hidden="true" />
          <span>{ESTABLECIMIENTO.telefono_centro}</span>
        </a>
        <p className="text-base text-[#4e4a66]">{ESTABLECIMIENTO.horario_enfermeria}</p>
      </section>

      {/* Accessible in-app walkthrough video modal (offline/simulated) */}
      {videoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171429]/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-recorrido-titulo"
        >
          <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[#e7e3f4] px-5 py-4">
              <h2
                id="video-recorrido-titulo"
                className="text-xl font-bold leading-snug text-[#171429]"
              >
                {tx('Cómo será el día de tu cirugía')}
              </h2>
              <button
                type="button"
                onClick={() => setVideoOpen(false)}
                aria-label="Cerrar recorrido"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f3fc] text-[#171429] hover:bg-[#efebfc]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="soft-violet-hero p-6 sm:p-8 text-white space-y-3 min-h-[220px] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-base font-semibold text-white/90 tabular-nums">
                <span>
                  Paso {currentStage.orden} de {ETAPAS_DIA_CIRUGIA.length}
                </span>
                <span>{playing ? 'Reproduciendo' : 'En pausa'}</span>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-semibold leading-snug">{currentStage.titulo}</h3>
                <p className="text-base leading-relaxed text-white/95">
                  {tx(currentStage.descripcion)}
                </p>
              </div>

              <div className="flex gap-1.5 pt-2" aria-hidden="true">
                {ETAPAS_DIA_CIRUGIA.map((et, i) => (
                  <span
                    key={et.orden}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      i === slideIndex ? 'bg-white' : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 p-4 bg-[#faf9fe]">
              <button
                type="button"
                onClick={() =>
                  setSlideIndex(
                    (curr) => (curr - 1 + ETAPAS_DIA_CIRUGIA.length) % ETAPAS_DIA_CIRUGIA.length
                  )
                }
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#e7e3f4] bg-white px-4 text-base font-semibold text-[#171429] hover:bg-[#efebfc]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Anterior</span>
              </button>

              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#5b46d6] px-5 text-base font-semibold text-white hover:bg-[#4a37ba]"
              >
                {playing ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Reproducir</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setSlideIndex((curr) => (curr + 1) % ETAPAS_DIA_CIRUGIA.length)
                }
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#e7e3f4] bg-white px-4 text-base font-semibold text-[#171429] hover:bg-[#efebfc]"
              >
                <span>Siguiente</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
