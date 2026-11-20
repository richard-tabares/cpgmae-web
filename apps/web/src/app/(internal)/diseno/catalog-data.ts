export type CatalogEntry = {
  id: string
  title: string
  description: string
  variants: readonly string[]
  states: readonly string[]
  keyboard: readonly string[]
  accessibility: readonly string[]
}

export const catalogEntries: readonly CatalogEntry[] = [
  {
    id: 'button',
    title: 'Botón',
    description: 'Acción primaria, secundaria, terciaria o destructiva.',
    variants: ['primario', 'secundario', 'terciario', 'peligro'],
    states: ['por defecto', 'hover', 'foco', 'activo', 'deshabilitado', 'cargando'],
    keyboard: ['Tab para enfocar', 'Enter o Espacio para activar'],
    accessibility: [
      'Usa un <button> nativo.',
      'El estado de carga usa aria-busy y un texto oculto.',
      'El foco inverso se usa sobre fondos verdes o rojos.',
    ],
  },
  {
    id: 'link',
    title: 'Enlace',
    description: 'Navegación en línea o independiente.',
    variants: ['en línea', 'independiente'],
    states: ['por defecto', 'hover', 'foco'],
    keyboard: ['Tab para enfocar', 'Enter para navegar'],
    accessibility: [
      'Usa un <a> nativo con href.',
      'El enlace en línea se distingue por color y subrayado.',
    ],
  },
  {
    id: 'field',
    title: 'Campo y grupo de campo',
    description: 'Etiqueta, ayuda, error y estado obligatorio.',
    variants: ['campo simple', 'fieldset'],
    states: ['por defecto', 'obligatorio', 'error'],
    keyboard: ['No aplica; el control interno recibe el foco.'],
    accessibility: [
      'Etiqueta visible asociada con htmlFor.',
      'La ayuda y el error se asocian con aria-describedby.',
      'El error usa role="alert".',
    ],
  },
  {
    id: 'text-field',
    title: 'Campo de texto',
    description: 'Entrada de texto, correo, búsqueda o contraseña.',
    variants: ['texto', 'correo', 'búsqueda', 'contraseña'],
    states: [
      'por defecto',
      'con ayuda',
      'con error',
      'obligatorio',
      'deshabilitado',
      'solo lectura',
    ],
    keyboard: ['Tab para enfocar', 'Escribir para introducir texto'],
    accessibility: [
      'Etiqueta visible y asociada.',
      'aria-invalid y aria-describedby cuando hay error.',
    ],
  },
  {
    id: 'textarea',
    title: 'Área de texto',
    description: 'Entrada de texto de varias líneas.',
    variants: ['simple'],
    states: [
      'por defecto',
      'con ayuda',
      'con error',
      'obligatorio',
      'deshabilitado',
      'solo lectura',
    ],
    keyboard: ['Tab para enfocar', 'Escribir para introducir texto'],
    accessibility: ['Comparte el patrón accesible de Field.'],
  },
  {
    id: 'select',
    title: 'Selector',
    description: 'Selección de una opción de una lista nativa.',
    variants: ['simple'],
    states: ['por defecto', 'con ayuda', 'con error', 'obligatorio', 'deshabilitado'],
    keyboard: [
      'Tab para enfocar',
      'Flechas para cambiar de opción',
      'Enter para abrir o confirmar',
    ],
    accessibility: [
      'Usa un <select> nativo.',
      'El icono decorativo queda oculto a tecnologías de asistencia.',
    ],
  },
  {
    id: 'checkbox',
    title: 'Casilla de verificación',
    description: 'Selección booleana o parcial dentro de un grupo.',
    variants: ['simple', 'grupo'],
    states: ['por defecto', 'marcado', 'indeterminado', 'foco', 'deshabilitado', 'error'],
    keyboard: ['Tab para enfocar', 'Espacio para marcar o desmarcar'],
    accessibility: [
      'Usa un <input type="checkbox"> nativo.',
      'El estado indeterminado se refleja en el DOM.',
    ],
  },
  {
    id: 'radio',
    title: 'Botón de opción',
    description: 'Selección exclusiva dentro de un grupo.',
    variants: ['grupo'],
    states: ['por defecto', 'seleccionado', 'foco', 'deshabilitado', 'error'],
    keyboard: ['Tab para entrar al grupo', 'Flechas para cambiar de opción'],
    accessibility: ['Usa <fieldset>, <legend> e inputs nativos.'],
  },
  {
    id: 'alert',
    title: 'Alerta',
    description: 'Mensaje persistente de información, éxito, advertencia o error.',
    variants: ['información', 'éxito', 'advertencia', 'error'],
    states: ['por defecto', 'con acción'],
    keyboard: ['Tab para alcanzar la acción, si existe'],
    accessibility: [
      'role="status" para información y éxito.',
      'role="alert" para advertencia y error.',
      'El icono es decorativo y el color no es el único indicador.',
    ],
  },
  {
    id: 'badge',
    title: 'Insignia',
    description: 'Etiqueta breve de estado.',
    variants: ['neutral', 'información', 'éxito', 'advertencia', 'error'],
    states: ['por defecto'],
    keyboard: ['No aplica.'],
    accessibility: ['El texto de la insignia comunica el estado; no depende solo del color.'],
  },
  {
    id: 'loading',
    title: 'Carga',
    description: 'Indicadores de spinner, esqueleto y estado de carga.',
    variants: ['spinner', 'esqueleto', 'estado de carga'],
    states: ['por defecto', 'con alternativa textual'],
    keyboard: ['No aplica.'],
    accessibility: [
      'Spinner y LoadingState usan role="status" y aria-live="polite".',
      'El esqueleto es decorativo y queda oculto.',
    ],
  },
  {
    id: 'empty-state',
    title: 'Estado vacío',
    description: 'Mensaje cuando no existen datos.',
    variants: ['simple', 'con acción'],
    states: ['por defecto', 'con acción'],
    keyboard: ['Tab para alcanzar la acción, si existe'],
    accessibility: [
      'Usa una sección con aria-labelledby.',
      'Siempre incluye título y descripción.',
    ],
  },
  {
    id: 'error-state',
    title: 'Estado de error',
    description: 'Mensaje cuando una operación falla y puede reintentarse.',
    variants: ['simple', 'con reintento'],
    states: ['por defecto', 'con reintento'],
    keyboard: ['Tab para alcanzar la acción de reintento'],
    accessibility: ['role="alert" y título asociado con aria-labelledby.'],
  },
  {
    id: 'toast',
    title: 'Notificación',
    description: 'Mensaje no bloqueante que no mueve el foco.',
    variants: ['información', 'éxito', 'advertencia', 'error'],
    states: ['entrada', 'visible', 'pausada', 'cierre'],
    keyboard: [
      'Tab para alcanzar el botón de cierre',
      'Enter o Espacio para cerrar',
      'Escape para cerrar la notificación enfocada',
    ],
    accessibility: [
      'Regiones vivas polite y assertive separadas.',
      'Máximo tres visibles y cola para las restantes.',
      'El temporizador se pausa con foco o puntero.',
      'Éxito e información se cierran a los 8 s; advertencia y error permanecen.',
    ],
  },
  {
    id: 'icon',
    title: 'Icono',
    description: 'Iconografía decorativa o informativa.',
    variants: ['decorativo', 'informativo'],
    states: ['por defecto'],
    keyboard: ['No aplica.'],
    accessibility: [
      'El icono decorativo usa aria-hidden.',
      'El icono informativo usa role="img" y aria-label.',
    ],
  },
]
