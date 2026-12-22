import { Mail, Phone, Thermometer } from 'lucide-react';
import { ESTABLECIMIENTO, SIGNOS_AVISO_ENFERMERIA } from '../data/seed';
import { useTerminos } from '../utils/terminos';

/** El correo se corta después de la arroba, no en medio de una palabra. */
export function CorreoEnfermeria() {
  const [usuario, dominio] = ESTABLECIMIENTO.correo_enfermeria.split('@');
  return (
    <span className="min-w-0">
      {usuario}@<wbr />
      {dominio}
    </span>
  );
}

export function SymptomsCard() {
  const tx = useTerminos();
  return (
    <section
      aria-labelledby="symptoms-heading"
      className="rounded-3xl border border-[#fca5a5] bg-gradient-to-br from-[#fff5f5] to-[#fef2f2] p-5 sm:p-6 shadow-[0_6px_24px_rgba(153,27,27,0.06)]"
    >
      <div className="flex items-start gap-3.5">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#991b1b] shadow-sm border border-[#fecaca]"
          aria-hidden="true"
        >
          <Thermometer className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="symptoms-heading" className="text-xl font-bold leading-snug text-[#171429]">
            Avísanos si tienes señales de infección
          </h2>
          <p className="mt-1.5 text-base leading-relaxed text-[#4e4a66]">
            {tx('Llama a enfermería si tienes alguno de estos síntomas antes de tu cirugía:')}
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-base font-medium text-[#171429]">
            {SIGNOS_AVISO_ENFERMERIA.map((signo) => (
              <li key={signo} className="flex items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-[#991b1b]"
                  aria-hidden="true"
                />
                <span>{signo}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 rounded-2xl bg-white/90 border border-[#f5d0d0] p-4 space-y-3">
            <p className="text-base font-medium text-[#4e4a66]">
              {tx('No esperes al día de la cirugía. Llámanos o escríbenos:')}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={ESTABLECIMIENTO.telefono_href}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#991b1b] px-5 py-2.5 text-base font-semibold text-white transition-colors hover:bg-[#7f1d1d]"
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{ESTABLECIMIENTO.telefono_centro}</span>
              </a>
              <a
                href={ESTABLECIMIENTO.correo_enfermeria_href}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#d9c8c8] bg-white px-5 py-2.5 text-base font-semibold text-[#171429] transition-colors hover:bg-[#fff5f5]"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#5b46d6]" aria-hidden="true" />
                <CorreoEnfermeria />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
