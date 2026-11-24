'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { settingResponseSchema, type Setting } from '@cpgmae/contracts/content'
import {
  Alert,
  Button,
  Checkbox,
  TextField,
  Textarea,
  useToast,
} from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { toUserMessage } from '@/lib/api/errors'

const LABELS: Record<string, string> = {
  'site.name': 'Nombre del sitio',
  'site.contact.email': 'Correo de contacto',
  'site.contact.phone': 'Teléfono principal',
  'site.contact.phoneSecondary': 'Teléfono secundario',
  'site.contact.judicialEmail': 'Correo para notificaciones judiciales',
  'site.contact.schedule': 'Horario de atención',
  'site.contact.corruptionLine': 'Línea anticorrupción',
  'site.contact.address': 'Dirección',
  'site.social.links': 'Redes sociales (una URL por línea)',
  'site.footer.text': 'Texto del pie de página',
  'site.policies.terms': 'URL de términos y condiciones',
  'site.policies.privacy': 'URL de política de privacidad',
  'site.policies.copyright': 'URL de derechos de autor',
  'site.policies.accessibility': 'URL de accesibilidad',
  'site.maintenance.enabled': 'Modo mantenimiento',
  'pqrsd.retention_years': 'Años de retención de PQRSD',
}

const GROUPS: Array<{ title: string; keys: string[] }> = [
  { title: 'Sitio', keys: ['site.name'] },
  {
    title: 'Contacto',
    keys: [
      'site.contact.email',
      'site.contact.phone',
      'site.contact.phoneSecondary',
      'site.contact.judicialEmail',
      'site.contact.schedule',
      'site.contact.corruptionLine',
      'site.contact.address',
    ],
  },
  { title: 'Redes sociales', keys: ['site.social.links'] },
  { title: 'Pie de página', keys: ['site.footer.text'] },
  {
    title: 'Políticas',
    keys: [
      'site.policies.terms',
      'site.policies.privacy',
      'site.policies.copyright',
      'site.policies.accessibility',
    ],
  },
  { title: 'Mantenimiento', keys: ['site.maintenance.enabled'] },
  { title: 'PQRSD', keys: ['pqrsd.retention_years'] },
]

type FormState = {
  text: Record<string, string>
  bool: Record<string, boolean>
}

function buildInitial(settings: Setting[]): FormState {
  const text: Record<string, string> = {}
  const bool: Record<string, boolean> = {}
  for (const setting of settings) {
    if (typeof setting.value === 'boolean') {
      bool[setting.key] = setting.value
    } else if (Array.isArray(setting.value)) {
      text[setting.key] = setting.value.map((item) => String(item)).join('\n')
    } else if (typeof setting.value === 'number') {
      text[setting.key] = String(setting.value)
    } else if (typeof setting.value === 'string') {
      text[setting.key] = setting.value
    } else {
      text[setting.key] = JSON.stringify(setting.value)
    }
  }
  return { text, bool }
}

function serialize(key: string, state: FormState): unknown {
  if (key === 'site.maintenance.enabled') return state.bool[key] ?? false
  const raw = state.text[key] ?? ''
  if (key === 'site.social.links') {
    return raw
      .split('\n')
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
  }
  if (key === 'pqrsd.retention_years') {
    return raw.trim().length === 0 ? Number.NaN : Number(raw)
  }
  return raw
}

export function SettingsForm({ settings }: { settings: Setting[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [state, setState] = useState<FormState>(() => buildInitial(settings))
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const initial = useMemo(() => buildInitial(settings), [settings])

  const knownKeys = new Set(GROUPS.flatMap((group) => group.keys))
  const extraKeys = settings
    .map((setting) => setting.key)
    .filter((key) => !knownKeys.has(key))
  const groups =
    extraKeys.length === 0
      ? GROUPS
      : [...GROUPS, { title: 'Otras configuraciones', keys: extraKeys }]

  function setText(key: string, value: string) {
    setState((current) => ({ ...current, text: { ...current.text, [key]: value } }))
  }

  function setBool(key: string, value: boolean) {
    setState((current) => ({ ...current, bool: { ...current.bool, [key]: value } }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const changed = settings.filter((setting) => {
      const next = serialize(setting.key, state)
      return JSON.stringify(next) !== JSON.stringify(serialize(setting.key, initial))
    })

    if (changed.some((setting) => setting.key === 'pqrsd.retention_years')) {
      const value = serialize('pqrsd.retention_years', state)
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        setFormError('Los años de retención deben ser un número positivo.')
        return
      }
    }

    if (changed.length === 0) {
      toast({ title: 'No hay cambios por guardar', variant: 'info' })
      return
    }

    try {
      setLoading(true)
      for (const setting of changed) {
        const value = serialize(setting.key, state)
        await adminMutate((api, headers) =>
          api.put(
            `/admin/settings/${setting.key}`,
            { value },
            settingResponseSchema,
            { headers },
          ),
        )
      }
      toast({ title: 'Configuración guardada', variant: 'success' })
      router.refresh()
    } catch (error) {
      setFormError(toUserMessage(error))
    } finally {
      setLoading(false)
    }
  }

  function fieldFor(setting: Setting) {
    const label = LABELS[setting.key] ?? setting.key
    const description = setting.description ?? undefined

    if (setting.key === 'site.maintenance.enabled') {
      return (
        <Checkbox
          key={setting.key}
          name={setting.key}
          label={label}
          description={description}
          checked={state.bool[setting.key] ?? false}
          onChange={(event) => setBool(setting.key, event.target.checked)}
        />
      )
    }

    if (setting.key === 'site.social.links' || setting.key === 'site.footer.text') {
      return (
        <Textarea
          key={setting.key}
          name={setting.key}
          label={label}
          description={description}
          value={state.text[setting.key] ?? ''}
          onChange={(event) => setText(setting.key, event.target.value)}
        />
      )
    }

    return (
      <TextField
        key={setting.key}
        name={setting.key}
        label={label}
        description={description}
        type={
          setting.key === 'site.contact.email' || setting.key === 'site.contact.judicialEmail'
            ? 'email'
            : setting.key === 'pqrsd.retention_years'
              ? 'number'
              : setting.key.startsWith('site.policies.')
                ? 'url'
                : 'text'
        }
        value={state.text[setting.key] ?? ''}
        onChange={(event) => setText(setting.key, event.target.value)}
      />
    )
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-6">
      {formError === null ? null : <Alert variant="error" title={formError} />}
      {groups.map((group) => {
        const groupSettings = group.keys
          .map((key) => settings.find((setting) => setting.key === key))
          .filter((setting): setting is Setting => setting !== undefined)
        if (groupSettings.length === 0) return null
        return (
          <fieldset
            key={group.title}
            className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
          >
            <legend className="px-2 font-heading text-h3 font-bold text-foreground">
              {group.title}
            </legend>
            {groupSettings.map((setting) => fieldFor(setting))}
          </fieldset>
        )
      })}
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        Guardar cambios
      </Button>
    </form>
  )
}
