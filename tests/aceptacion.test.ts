// Pruebas de los criterios de aceptación CA1, CA2, CA3 y CA7,
// usando los casos de src/data/json/ejemplos_aceptacion.json.
// Ejecutar: npm test
import ejemplos from '../src/data/json/ejemplos_aceptacion.json';
import { applyReschedule, buildPlan, getProcedimiento, instruccionConHora, needsNurseHelp } from '../src/utils/engine';
import { adaptarTexto } from '../src/utils/terminos';
import { avisoRun, formatRun } from '../src/utils/run';
import { avisoTelefono, formatTelefono } from '../src/utils/telefono';
import { normalizarCodigo } from '../src/utils/codigo';
import { createInitialListaEnfermera, createInitialPacientesDemo } from '../src/data/seed';

let fallas = 0;
function check(nombre: string, obtenido: unknown, esperado: unknown) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado);
  if (!ok) fallas++;
  console.log(`${ok ? '✔' : '✘'} ${nombre}: ${JSON.stringify(obtenido)}${ok ? '' : ` (esperado ${JSON.stringify(esperado)})`}`);
}
const hora = (plan: ReturnType<typeof buildPlan>, id: string) => plan.find((s) => s.paso_id === id)?.programado;

const ahora = ejemplos.CA7.ahora;
const pac = createInitialPacientesDemo().find((p) => p.paciente_id === ejemplos.CA1.paciente_id)!;
const proc = getProcedimiento(pac.procedimiento_id);
check('CA1 inicio de la cirugía', pac.inicio, ejemplos.CA1.inicio);
const plan = buildPlan(pac, proc, ahora);
check('CA1 última comida (S4)', hora(plan, 'S4'), ejemplos.CA1.esperado);
check('CA2 llegar al centro (S5)', hora(plan, 'S5'), ejemplos.CA2.esperado);

const { updated } = applyReschedule(pac, ejemplos.CA3.cambio.nuevo_inicio, 'Prueba CA3', ahora);
const plan2 = buildPlan(updated, proc, ahora);
const e3 = ejemplos.CA3.esperado;
for (const [id, clave] of [['S4', 'S4 Última comida'], ['S5', 'S5 Llegar al centro']] as const) {
  const paso = plan2.find((s) => s.paso_id === id);
  check(`CA3 ${clave} nuevo`, paso?.programado, e3[clave].despues);
  check(`CA3 ${clave} anterior`, paso?.cambio?.antes_inicio, e3[clave].antes);
}

const ayuda = createInitialListaEnfermera()
  .filter((p) => needsNurseHelp(p, getProcedimiento(p.procedimiento_id), ahora))
  .map((p) => p.paciente_id)
  .sort();
check('CA7 necesita ayuda', ayuda, [...ejemplos.CA7.esperado_necesita_ayuda].sort());

check(
  'Instrucción de ayuno con hora',
  instruccionConHora(plan.find((s) => s.paso_id === 'S4')!),
  'Desde las 00:30 del martes 12 de enero no comas ni tomes líquidos, salvo agua en poca cantidad.'
);
for (const texto of ['CIR-4821', '4821', 'cir4821', ' CIR 4821 ', 'CIR–4821', 'Tu código es CIR-4821.']) {
  check(`Código «${texto}»`, normalizarCodigo(texto), 'CIR-4821');
}
for (const texto of ['482', '48215', 'CIR-48215', 'ABC-4821', '']) {
  check(`Código no válido «${texto}»`, normalizarCodigo(texto), null);
}

const colonoscopia = getProcedimiento('PROC-03');
const TERMINOS: [string, string][] = [
  ['Tu cirugía es a las 07:00', 'Tu procedimiento es a las 07:00'],
  ['Para la cirugía de Jorge, programada para', 'Para el procedimiento de Jorge, programado para'],
  ['el día de la cirugía', 'el día del procedimiento'],
  ['Esta cirugía ya tiene un acompañante.', 'Este procedimiento ya tiene un acompañante.'],
];
for (const [cirugia, otro] of TERMINOS) {
  check('Texto para cirugía', adaptarTexto(cirugia, proc), cirugia);
  check('Texto para colonoscopía', adaptarTexto(cirugia, colonoscopia), otro);
}

for (const [escrito, esperado] of [
  ['123456785', '12.345.678-5'],
  ['12.345.678-5', '12.345.678-5'],
  ['11111111k', '11.111.111-K'],
  ['98765432', '9.876.543-2'],
  ['1', '1'],
  ['1234567890123', '12.345.678-9'],
]) {
  check(`RUN «${escrito}»`, formatRun(escrito), esperado);
}
const RUN_LARGO = 'El RUN lleva 9, contando el que va después del guion.';
check('RUN completo, cualquier número', avisoRun('12.345.678-0'), null);
check('RUN con 8', avisoRun('1.234.567-8'), `Falta 1 número. ${RUN_LARGO}`);
check('RUN con 4', avisoRun('123-4'), `Faltan 5 números. ${RUN_LARGO}`);
check('RUN vacío', avisoRun(''), 'Falta el RUN. Escríbelo para continuar.');
const TEL_LARGO = 'Después del +56 9 van 8 números.';
for (const [tel, aviso] of [
  ['+56 9 1234 5678', null],
  ['912345678', null],
  ['56912345678', null],
  ['+34 612 345 678', null],
  ['+56 9 123456', `Faltan 2 números. ${TEL_LARGO}`],
  ['+56 9 1234567', `Falta 1 número. ${TEL_LARGO}`],
  ['+56 9 912345678', `Sobra 1 número. ${TEL_LARGO}`],
  ['+56 9 ', 'Falta el teléfono. Escríbelo para continuar.'],
  ['', 'Falta el teléfono. Escríbelo para continuar.'],
] as [string, string | null][]) {
  check(`Teléfono «${tel}»`, avisoTelefono(tel), aviso);
}
check('Teléfono ordenado', formatTelefono('+56 9 12345678'), '+56 9 1234 5678');

console.log(fallas ? `\n${fallas} prueba(s) fallaron` : '\nTodas las pruebas pasan');
process.exit(fallas ? 1 : 0);
