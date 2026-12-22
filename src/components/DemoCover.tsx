import { ArrowRight, RotateCcw, SlidersHorizontal } from 'lucide-react';

const MENSAJES = [
  { nombre: 'Mensaje inicial', texto: 'El paciente recibe su código y el enlace a su guía.' },
  { nombre: 'Recordatorio automático', texto: 'Le avisa cuándo empieza su ayuno.' },
];

const VISTAS = [
  { nombre: 'Paciente', texto: 'Sigue los pasos que le indicó el centro médico.' },
  {
    nombre: 'Acompañante',
    texto: 'Sabe cuándo llegar, dónde y qué traer para apoyar a su familiar.',
  },
  {
    nombre: 'Enfermería',
    texto: 'Hace seguimiento de sus pacientes y confirma los cambios de fecha.',
  },
];

const ACCESOS = [
  {
    nombre: 'Panel de demo',
    texto: 'Cambia de vista, de mensaje o de paciente.',
    Icono: SlidersHorizontal,
  },
  { nombre: 'Reiniciar', texto: 'Vuelve al comienzo.', Icono: RotateCcw },
];

function Lista({ titulo, items }: { titulo: string; items: { nombre: string; texto: string }[] }) {
  return (
    <div>
      <h3 className="text-base font-semibold text-[#5b46d6]">{titulo}</h3>
      <dl className="mt-2 divide-y divide-[#ddd4f7] border-y border-[#ddd4f7]">
        {items.map((item) => (
          <div key={item.nombre} className="py-3 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-4">
            <dt className="text-base font-bold text-[#171429]">{item.nombre}</dt>
            <dd className="text-base leading-relaxed text-[#4e4a66]">{item.texto}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Portada de la demo de portafolio. Usa la paleta de Centro Médico Aurora
 * Providencia, con el banner principal como card en degradé.
 */
export function DemoCover({ onStart }: { onStart: () => void }) {
  return (
    <main className="flow-root min-h-screen text-[#171429] selection:bg-[#5b46d6] selection:text-white lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <header className="flex flex-col justify-between soft-surgery-gradient m-4 gap-10 rounded-[28px] px-5 py-7 text-white selection:bg-white selection:text-[#5b46d6] sm:m-6 sm:px-10 sm:py-10 lg:sticky lg:top-6 lg:mr-0 lg:h-[calc(100vh-48px)] lg:overflow-y-auto lg:px-10 lg:py-11">
        <div>
          <p className="inline-block rounded-md border border-white px-2 py-0.5 text-sm font-bold text-white">
            Demo
          </p>
          <h1 className="mt-5 text-[min(2rem,8.7vw)] font-bold leading-[1.12] tracking-tight sm:hyphens-none sm:text-[min(3rem,8vw)] lg:text-[min(3rem,3.4vw)]">
            Guía preoperatoria de cirugías ambulatorias
          </h1>
          <p className="mt-4 text-lg leading-snug text-white sm:text-xl">
            Para pacientes y familiares
          </p>
        </div>
        <div className="space-y-1 text-base leading-snug">
          <p className="font-semibold text-white">Product Designer: Beatriz Abreu</p>
          <p>Prototipo navegable con datos ficticios</p>
        </div>
      </header>

      <div className="flex min-w-0 flex-col">
        <div className="w-full max-w-3xl flex-1 space-y-10 px-5 pt-5 pb-9 sm:px-10 sm:py-10 lg:px-14 lg:py-14">
          <section>
            <h2 className="text-2xl font-bold tracking-tight">Qué es</h2>
            <p className="mt-2 max-w-[60ch] text-lg leading-relaxed text-[#4e4a66]">
              Una demo de una guía digital que ayuda a las personas mayores a prepararse para su
              cirugía o procedimiento. Les muestra qué hacer, cuándo y dónde, paso a paso.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight">Cómo navegar</h2>
            <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-[#4e4a66]">
              La demo comienza con el mensaje que recibe el paciente. En la parte superior tendrás
              siempre dos accesos:
            </p>
            <ul className="mt-4 space-y-4">
              {ACCESOS.map(({ nombre, texto, Icono }) => (
                <li key={nombre} className="flex items-start gap-3">
                  <Icono className="mt-0.5 h-5 w-5 shrink-0 text-[#5b46d6]" aria-hidden="true" />
                  <p className="min-w-0 text-base leading-relaxed text-[#4e4a66]">
                    <strong className="font-bold text-[#171429]">{nombre}:</strong>{' '}
                    {texto.charAt(0).toLowerCase() + texto.slice(1)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight">Qué puedes explorar</h2>
            <div className="mt-4 space-y-7">
              <Lista titulo="Mensajes de WhatsApp" items={MENSAJES} />
              <Lista titulo="Vistas" items={VISTAS} />
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 border-t border-[#ddd4f7] bg-[#f7f6fc] px-5 py-4 sm:px-10 lg:px-14">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#5b46d6] px-8 py-3 text-lg font-semibold text-white transition-colors hover:bg-[#4a37ba] sm:w-auto sm:min-w-[220px]"
          >
            <span>Empezar</span>
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </main>
  );
}
