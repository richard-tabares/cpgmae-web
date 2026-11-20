import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Info } from 'lucide-react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  CheckboxGroup,
  EmptyState,
  ErrorState,
  Icon,
  Link,
  LoadingState,
  Radio,
  RadioGroup,
  Select,
  Skeleton,
  Spinner,
  TextField,
  Textarea,
  ToastProvider,
  useToast,
} from './index'

const axeOptions = {
  runOnly: {
    type: 'tag' as const,
    values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
  },
  rules: {
    'color-contrast': { enabled: false },
  },
}

function ToastHarness() {
  const { toast } = useToast()

  return (
    <button type="button" onClick={() => toast({ title: 'Guardado', variant: 'success' })}>
      Mostrar
    </button>
  )
}

const cases: Array<[string, () => ReactElement]> = [
  ['botón', () => <Button>Guardar</Button>],
  ['enlace', () => <Link href="/inicio">Inicio</Link>],
  ['campo de texto', () => <TextField label="Correo" name="correo" type="email" />],
  ['área de texto', () => <Textarea label="Comentario" name="comentario" />],
  [
    'selector',
    () => (
      <Select label="Dependencia" name="dependencia">
        <option value="uno">Uno</option>
      </Select>
    ),
  ],
  ['casilla', () => <Checkbox label="Acepto" name="acepto" />],
  [
    'grupo de casillas',
    () => (
      <CheckboxGroup legend="Canales">
        <Checkbox label="Correo" name="canal-correo" />
      </CheckboxGroup>
    ),
  ],
  [
    'grupo de opciones',
    () => (
      <RadioGroup legend="Tipo">
        <Radio label="Petición" name="tipo" value="peticion" />
        <Radio label="Queja" name="tipo" value="queja" />
      </RadioGroup>
    ),
  ],
  [
    'alerta',
    () => (
      <Alert title="Información" action={<Button>Ver detalle</Button>}>
        Contenido
      </Alert>
    ),
  ],
  ['insignia', () => <Badge variant="success">Publicado</Badge>],
  [
    'estado vacío',
    () => <EmptyState title="Sin resultados" action={<Button>Reintentar</Button>} />,
  ],
  ['estado de error', () => <ErrorState title="Error" action={<Button>Reintentar</Button>} />],
  ['carga', () => <LoadingState />],
  ['spinner', () => <Spinner />],
  ['esqueleto', () => <Skeleton />],
  ['icono informativo', () => <Icon icon={Info} label="Información" />],
]

describe('accesibilidad de componentes', () => {
  it.each(cases)('%s no presenta violaciones', async (_name, renderCase) => {
    const { container } = render(renderCase())
    const results = await axe(container, axeOptions)

    expect(results.violations).toEqual([])
  })

  it('la notificación no presenta violaciones', async () => {
    const user = userEvent.setup()

    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Mostrar' }))
    await screen.findByRole('group', { name: 'Guardado' })

    const results = await axe(document.body, axeOptions)

    expect(results.violations).toEqual([])
  })
})
