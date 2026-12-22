# Prepara tu procedimiento

Guía web para prepararse antes de una cirugía o un procedimiento ambulatorio. Muestra qué hacer, cuándo y dónde, con día y hora exactos. Está pensada para celular y para personas de 65 años o más.

> **Es una demo.** El centro médico, los pacientes y los mensajes son ficticios. Las instrucciones son ejemplos, no indicaciones médicas.

## Qué puedes explorar

- **Paciente:** su siguiente paso, sus recomendaciones y la información del día.
- **Acompañante:** una vista de solo lectura con lo que necesita saber.
- **Enfermería:** el seguimiento de sus pacientes.
- **WhatsApp:** el mensaje inicial y el recordatorio automático, ambos simulados.

La barra negra de arriba no es parte del producto. Desde **Panel de demo** cambias de vista y de paciente, y con **Reiniciar** vuelves a la portada.

## Usarlo en tu computador

Necesitas Node.js 22.12 o posterior.

```bash
npm ci
npm run dev
```

Se abre en http://localhost:3000.

| Comando | Para qué sirve |
|---|---|
| `npm run build` | Genera el sitio en `dist/` |
| `npm test` | Corre las pruebas de aceptación |
| `npm run lint` | Revisa los tipos |

## Tecnología

React, TypeScript, Vite y Tailwind CSS. No tiene servidor: los datos vienen de archivos JSON y los cambios se guardan solo en el navegador.

## Autoría

Diseño de producto: Beatriz Abreu.
