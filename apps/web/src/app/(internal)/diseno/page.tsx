import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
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
  ThemeToggle,
} from '@/components/ui'
import { isCatalogEnabled } from '@/lib/catalog-access'
import { TOKENS, TOKENS_DATE, TOKENS_VERSION } from '@/lib/design-tokens/tokens.generated'
import { catalogEntries } from './catalog-data'
import { LoadingButtonDemo } from './demos/interactive-demos'
import { ToastDemo } from './demos/toast-demo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Catálogo del sistema de diseño',
  description: 'Catálogo interno de tokens y componentes accesibles de CPGMAE.',
  robots: {
    index: false,
    follow: false,
  },
}

const colorTokens = TOKENS.filter(
  (token) => token.cssVar.startsWith('--color-') && token.theme === 'light',
)
const darkColorTokens = TOKENS.filter(
  (token) => token.cssVar.startsWith('--color-') && token.theme === 'dark',
)
const typographyTokens = TOKENS.filter((token) => token.path.startsWith('typography.'))
const spacingTokens = TOKENS.filter((token) => token.path.startsWith('spacing.'))
const radiusTokens = TOKENS.filter((token) => token.path.startsWith('radius.'))
const shadowTokens = TOKENS.filter((token) => token.path.startsWith('shadow.'))
const focusTokens = TOKENS.filter((token) => token.path.startsWith('focus.'))
const motionTokens = TOKENS.filter((token) => token.path.startsWith('motion.'))
const breakpointTokens = TOKENS.filter((token) => token.path.startsWith('breakpoint.'))

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section id={id} className="flex scroll-mt-8 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="font-heading text-h2 font-bold text-foreground">{title}</h2>
        <p className="max-w-measure font-body text-lead text-muted">{description}</p>
      </div>
      {children}
    </section>
  )
}

function Example({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
      <h3 className="font-body text-body font-semibold text-foreground">{title}</h3>
      {children}
    </div>
  )
}

function TokenTable({ caption, tokens }: { caption: string; tokens: typeof TOKENS }) {
  return (
    <div
      className="overflow-x-auto focus-visible:focus-ring"
      role="region"
      aria-label={`Tabla de tokens: ${caption}`}
      tabIndex={0}
    >
      <table className="w-full border-collapse text-left">
        <caption className="pb-3 text-left font-body text-body font-semibold text-foreground">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
              Token
            </th>
            <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
              Variable CSS
            </th>
            <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
              Valor
            </th>
            <th scope="col" className="py-2 font-body text-body text-foreground">
              Uso
            </th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((token) => (
            <tr key={token.path} className="border-b border-border">
              <th scope="row" className="py-2 pr-4 font-body text-body font-normal">
                {token.path}
              </th>
              <td className="py-2 pr-4 font-mono text-body">{token.cssVar}</td>
              <td className="py-2 pr-4 font-mono text-body">{String(token.value)}</td>
              <td className="py-2 font-body text-body text-muted">
                {token.description ?? 'Token de identidad.'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function CatalogPage() {
  const enabled = isCatalogEnabled({
    NODE_ENV: process.env.NODE_ENV,
    DESIGN_SYSTEM_CATALOG: process.env.DESIGN_SYSTEM_CATALOG,
  })

  if (!enabled) {
    notFound()
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-12">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-2">
            <p className="font-body text-body font-semibold text-link">Sistema de diseño</p>
            <h1 className="font-heading text-h1 font-black text-foreground">
              Catálogo de componentes accesibles
            </h1>
          </div>
          <ThemeToggle />
        </div>
        <p className="max-w-measure font-body text-lead text-muted">
          Catálogo interno de tokens, componentes base y estados accesibles. No se enlaza desde la
          navegación pública y no se indexa en motores de búsqueda.
        </p>
        <p className="font-body text-body text-muted">
          Tokens {TOKENS_VERSION} · {TOKENS_DATE} · Temas claro y oscuro
        </p>
      </header>

      <nav aria-label="Secciones del catálogo" className="rounded-md border border-border p-4">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {[
            ['tokens', 'Tokens'],
            ['acciones', 'Acciones'],
            ['formularios', 'Formularios'],
            ['feedback', 'Feedback'],
            ['estados', 'Estados'],
            ['notificaciones', 'Notificaciones'],
            ['documentacion', 'Documentación'],
            ['matriz', 'Matriz de estados'],
          ].map(([id, label]) => (
            <li key={id}>
              <Link href={`#${id}`} variant="standalone">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Section
        id="tokens"
        title="Tokens"
        description="La fuente única es tokens.json de T0.3. Los valores se generan automáticamente y no se editan a mano en la aplicación."
      >
        <div className="flex flex-col gap-8">
          <div>
            <h3 className="mb-3 font-body text-body font-semibold text-foreground">
              Colores del tema claro
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {colorTokens.map((token) => (
                <div
                  key={token.path}
                  className="flex min-w-0 items-center gap-3 rounded-md border border-border p-3"
                >
                  <span
                    aria-hidden="true"
                    className="size-10 shrink-0 rounded-sm border border-border"
                    style={{ backgroundColor: String(token.value) }}
                  />
                  <span className="flex min-w-0 flex-col break-words">
                    <span className="font-body text-body font-semibold">{token.path}</span>
                    <span className="font-mono text-body text-muted">{String(token.value)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-body text-body font-semibold text-foreground">
              Colores del tema oscuro
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {darkColorTokens.map((token) => (
                <div
                  key={token.path}
                  className="flex min-w-0 items-center gap-3 rounded-md border border-border p-3"
                >
                  <span
                    aria-hidden="true"
                    className="size-10 shrink-0 rounded-sm border border-border"
                    style={{ backgroundColor: String(token.value) }}
                  />
                  <span className="flex min-w-0 flex-col break-words">
                    <span className="font-body text-body font-semibold">{token.path}</span>
                    <span className="font-mono text-body text-muted">{String(token.value)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <TokenTable caption="Tipografía" tokens={typographyTokens} />

          <div className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6">
            <p className="font-body text-body">Cuerpo: Source Sans 3, 16 px, interlineado 1.5.</p>
            <p className="font-body text-lead">Entradilla: Source Sans 3, 18 px.</p>
            <p className="font-heading text-h4 font-bold">Título H4: Lato, 20 px.</p>
            <p className="font-heading text-h3 font-bold">Título H3: Lato, 24 px.</p>
            <p className="font-heading text-h2 font-bold">Título H2: Lato, 30 px.</p>
            <p className="font-heading text-h1 font-black">Título H1: Lato, 36 px.</p>
            <p className="font-heading text-display font-black">Display: Lato, 48 px.</p>
          </div>

          <div>
            <h3 className="mb-3 font-body text-body font-semibold text-foreground">Espaciado</h3>
            <div className="flex flex-col gap-2">
              {spacingTokens.map((token) => (
                <div key={token.path} className="flex items-center gap-3">
                  <span className="w-28 font-mono text-body">{token.path}</span>
                  <span
                    aria-hidden="true"
                    className="h-2 rounded-full bg-action"
                    style={{ width: String(token.value) }}
                  />
                  <span className="font-mono text-body text-muted">{String(token.value)}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-body text-body font-semibold text-foreground">Radios</h3>
            <div className="flex flex-wrap gap-4">
              {radiusTokens.map((token) => (
                <div key={token.path} className="flex flex-col items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-16 border border-border-control bg-surface"
                    style={{ borderRadius: String(token.value) }}
                  />
                  <span className="font-mono text-body">{token.path}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-body text-body font-semibold text-foreground">Sombras</h3>
            <div className="flex flex-wrap gap-6">
              {shadowTokens.map((token) => (
                <div key={token.path} className="flex flex-col items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-20 rounded-md bg-background"
                    style={{ boxShadow: String(token.value) }}
                  />
                  <span className="font-mono text-body">{token.path}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-body text-body font-semibold text-foreground">Foco</h3>
            <div className="flex flex-wrap items-center gap-4">
              <span className="focus-ring inline-flex min-h-11 items-center rounded-md bg-background px-4 font-body text-body">
                Anillo de foco
              </span>
              <span className="font-mono text-body text-muted">
                {focusTokens.map((token) => `${token.cssVar}=${String(token.value)}`).join(' · ')}
              </span>
            </div>
          </div>

          <TokenTable caption="Movimiento" tokens={motionTokens} />
          <TokenTable caption="Breakpoints" tokens={breakpointTokens} />
        </div>
      </Section>

      <Section
        id="acciones"
        title="Acciones"
        description="Botones y enlaces con variantes, foco visible y estados de carga."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Example title="Botones">
            <div className="flex flex-wrap gap-3">
              <Button>Acción primaria</Button>
              <Button variant="secondary">Acción secundaria</Button>
              <Button variant="tertiary">Acción terciaria</Button>
              <Button variant="danger">Acción destructiva</Button>
              <Button disabled>Deshabilitado</Button>
            </div>
          </Example>
          <Example title="Carga">
            <LoadingButtonDemo />
          </Example>
          <Example title="Enlaces">
            <div className="flex flex-col gap-3">
              <p className="font-body text-body">
                Un enlace <Link href="#tokens">en línea</Link> dentro de un párrafo.
              </p>
              <Link href="#formularios" variant="standalone">
                Enlace independiente
              </Link>
            </div>
          </Example>
          <Example title="Iconos">
            <div className="flex items-center gap-4">
              <Icon icon={Info} label="Información" />
              <span className="font-body text-body">Icono informativo con nombre accesible.</span>
              <Icon icon={Info} decorative />
              <span className="font-body text-body">Icono decorativo oculto.</span>
            </div>
          </Example>
        </div>
      </Section>

      <Section
        id="formularios"
        title="Formularios"
        description="Los componentes presentan etiquetas, ayuda, errores y estados sin ejecutar validaciones propias."
      >
        <div className="grid gap-6 md:grid-cols-2">
          <TextField
            id="catalogo-nombre"
            label="Nombre"
            description="Nombre completo de la persona."
            required
          />
          <TextField
            id="catalogo-correo"
            label="Correo"
            type="email"
            error="El correo no es válido."
            required
          />
          <TextField id="catalogo-documento" label="Documento" readOnly defaultValue="12345678" />
          <TextField id="catalogo-deshabilitado" label="Campo deshabilitado" disabled />
          <Textarea
            id="catalogo-mensaje"
            label="Mensaje"
            description="Máximo 500 caracteres."
            rows={4}
          />
          <Select id="catalogo-departamento" label="Departamento" defaultValue="">
            <option value="">Seleccione</option>
            <option value="antioquia">Antioquia</option>
            <option value="cordoba">Córdoba</option>
          </Select>
          <Checkbox id="catalogo-acepto" label="Acepto los términos" />
          <Checkbox id="catalogo-parcial" label="Selección parcial" indeterminate />
          <Checkbox id="catalogo-error" label="Con error" error="Debes aceptar para continuar." />
          <Checkbox id="catalogo-check-disabled" label="Deshabilitada" disabled />
          <CheckboxGroup
            id="catalogo-intereses"
            legend="Intereses"
            description="Selecciona al menos uno."
          >
            <Checkbox label="Noticias" />
            <Checkbox label="Proyectos" />
          </CheckboxGroup>
          <RadioGroup
            id="catalogo-canal"
            legend="Canal de contacto"
            description="Elige una opción."
          >
            <Radio name="catalogo-canal" label="Correo electrónico" />
            <Radio name="catalogo-canal" label="Teléfono" />
          </RadioGroup>
        </div>
      </Section>

      <Section
        id="feedback"
        title="Feedback"
        description="Alertas, insignias e indicadores de carga con roles y contraste validado."
      >
        <div className="grid gap-4">
          <Alert variant="info" title="Información">
            La información está disponible para consulta.
          </Alert>
          <Alert variant="success" title="Éxito">
            Los cambios se guardaron correctamente.
          </Alert>
          <Alert variant="warning" title="Advertencia">
            Revisa los campos antes de continuar.
          </Alert>
          <Alert variant="error" title="Error">
            No fue posible completar la operación.
          </Alert>
          <div className="flex flex-wrap items-center gap-3">
            <Badge>Neutral</Badge>
            <Badge variant="info">Información</Badge>
            <Badge variant="success">Vigente</Badge>
            <Badge variant="warning">Por vencer</Badge>
            <Badge variant="error">Vencido</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Spinner label="Cargando" />
            <LoadingState label="Cargando documentos">
              <div className="flex w-full max-w-md flex-col gap-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </LoadingState>
          </div>
        </div>
      </Section>

      <Section
        id="estados"
        title="Estados"
        description="Estados vacíos y de error con título, descripción y acción."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <EmptyState
            title="Sin resultados"
            description="No se encontraron documentos con los filtros seleccionados."
            action={<Button variant="secondary">Limpiar filtros</Button>}
          />
          <ErrorState
            title="No se pudo cargar"
            description="Revisa la conexión e inténtalo de nuevo."
            action={<Button variant="secondary">Reintentar</Button>}
          />
        </div>
      </Section>

      <Section
        id="notificaciones"
        title="Notificaciones"
        description="Notificaciones no bloqueantes con anuncio en región viva, cierre por teclado, pausa y cola máxima de tres."
      >
        <ToastDemo />
      </Section>

      <Section
        id="documentacion"
        title="Documentación y accesibilidad"
        description="Contrato de cada componente: variantes, estados, teclado y notas de accesibilidad."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          {catalogEntries.map((entry) => (
            <article
              key={entry.id}
              className="flex flex-col gap-3 rounded-md border border-border p-4"
            >
              <h3 className="font-heading text-h4 font-bold text-foreground">{entry.title}</h3>
              <p className="font-body text-body text-muted">{entry.description}</p>
              <dl className="grid gap-2 font-body text-body">
                <div>
                  <dt className="font-semibold text-foreground">Variantes</dt>
                  <dd className="text-muted">{entry.variants.join(', ')}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Estados</dt>
                  <dd className="text-muted">{entry.states.join(', ')}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Teclado</dt>
                  <dd className="text-muted">{entry.keyboard.join(' · ')}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-foreground">Accesibilidad</dt>
                  <dd className="text-muted">{entry.accessibility.join(' · ')}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </Section>

      <Section
        id="matriz"
        title="Matriz de estados"
        description="Resumen de los estados aplicables y cómo verificarlos en el catálogo."
      >
        <div
          className="overflow-x-auto focus-visible:focus-ring"
          role="region"
          aria-label="Tabla de estados por componente"
          tabIndex={0}
        >
          <table className="w-full border-collapse text-left">
            <caption className="pb-3 text-left font-body text-body font-semibold text-foreground">
              Estados por componente
            </caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
                  Componente
                </th>
                <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
                  Por defecto
                </th>
                <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
                  Foco y teclado
                </th>
                <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
                  Deshabilitado
                </th>
                <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
                  Cargando
                </th>
                <th scope="col" className="py-2 pr-4 font-body text-body text-foreground">
                  Error
                </th>
                <th scope="col" className="py-2 font-body text-body text-foreground">
                  Vacío
                </th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['Botón', 'Sí', 'Tab, Enter, Espacio', 'Sí', 'Sí', 'No aplica', 'No aplica'],
                  ['Campos', 'Sí', 'Tab y escritura', 'Sí', 'No aplica', 'Sí', 'No aplica'],
                  [
                    'Checkbox y radio',
                    'Sí',
                    'Tab, Espacio, flechas',
                    'Sí',
                    'No aplica',
                    'Sí',
                    'No aplica',
                  ],
                  [
                    'Alerta',
                    'Sí',
                    'Acción con Tab',
                    'No aplica',
                    'No aplica',
                    'Variante',
                    'No aplica',
                  ],
                  [
                    'Notificación',
                    'Sí',
                    'Tab y Escape',
                    'No aplica',
                    'No aplica',
                    'Variante',
                    'No aplica',
                  ],
                  ['Estado vacío', 'Sí', 'Acción con Tab', 'No aplica', 'No aplica', 'No', 'Sí'],
                  [
                    'Estado de error',
                    'Sí',
                    'Reintento con Tab',
                    'No aplica',
                    'No aplica',
                    'Sí',
                    'No',
                  ],
                ] as const
              ).map(([component, defaultState, keyboard, disabled, loading, error, empty]) => (
                <tr key={component} className="border-b border-border">
                  <th scope="row" className="py-2 pr-4 font-body text-body font-normal">
                    {component}
                  </th>
                  <td className="py-2 pr-4 font-body text-body text-muted">{defaultState}</td>
                  <td className="py-2 pr-4 font-body text-body text-muted">{keyboard}</td>
                  <td className="py-2 pr-4 font-body text-body text-muted">{disabled}</td>
                  <td className="py-2 pr-4 font-body text-body text-muted">{loading}</td>
                  <td className="py-2 pr-4 font-body text-body text-muted">{error}</td>
                  <td className="py-2 font-body text-body text-muted">{empty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </main>
  )
}
