'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Info, Upload, X } from 'lucide-react'
import {
  PQRSD_TYPES,
  pqrsdSubmissionSchema,
  type PqrsdReceipt,
  type PqrsdType,
} from '@cpgmae/contracts/pqrsd'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Icon } from '@/components/ui/icon'
import { Select } from '@/components/ui/select'
import { TextField } from '@/components/ui/text-field'
import { Textarea } from '@/components/ui/textarea'
import { toUserMessage } from '@/lib/api/errors'
import { formatDateTime } from '@/lib/dates'
import { submitPqrsd, type PqrsdPayload } from './api'

const TYPE_LABELS: Record<PqrsdType, string> = {
  peticion: 'Petición',
  queja: 'Queja',
  reclamo: 'Reclamo',
  solicitud_informacion: 'Solicitud de información',
  denuncia: 'Denuncia',
  sugerencia: 'Sugerencia o propuesta',
}

const TYPE_EXAMPLES: Record<PqrsdType, string> = {
  peticion:
    'Solicito que se me informe el estado de un trámite o se expida una copia de un documento.',
  queja:
    'Presento una inconformidad por el trato recibido o por la forma en que se prestó un servicio.',
  reclamo:
    'Reclamo porque no se respondió una solicitud dentro del término o porque se presentó un error en la atención.',
  solicitud_informacion:
    'Solicito conocer el presupuesto ejecutado, los contratos o la información pública de la entidad.',
  denuncia: 'Denuncio una posible irregularidad o conducta que afecta el interés público.',
  sugerencia:
    'Sugiero una mejora en los servicios, canales de atención o contenidos del portal.',
}

const MAX_FILES = 3
const MAX_FILE_BYTES = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png']

type FieldErrors = Record<string, string>

function formValue(data: FormData, key: string): string {
  const value = data.get(key)
  return typeof value === 'string' ? value : ''
}

function fileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`
}

function validateFiles(files: File[]): string | null {
  if (files.length > MAX_FILES) return 'Puedes adjuntar máximo tres archivos.'
  for (const file of files) {
    if (file.size > MAX_FILE_BYTES) return 'Cada archivo debe pesar máximo 10 MB.'
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return 'Solo se permiten PDF, JPG o PNG.'
    }
  }
  return null
}

export function PqrsdForm() {
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<PqrsdReceipt | null>(null)
  const startedAt = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  function onFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = [...(event.target.files ?? [])]
    event.target.value = ''
    if (selected.length === 0) return

    const error = validateFiles(selected)
    if (error !== null) {
      setErrors((current) => ({ ...current, attachments: error }))
      return
    }

    const seen = new Set(files.map(fileKey))
    const next = [...files]
    for (const file of selected) {
      const key = fileKey(file)
      if (seen.has(key)) continue
      seen.add(key)
      next.push(file)
    }

    if (next.length > MAX_FILES) {
      setErrors((current) => ({
        ...current,
        attachments: 'Puedes adjuntar máximo tres archivos.',
      }))
      return
    }

    setErrors((current) => ({ ...current, attachments: '' }))
    setFiles(next)
  }

  function removeFile(key: string) {
    setFiles((current) => current.filter((file) => fileKey(file) !== key))
    setErrors((current) => ({ ...current, attachments: '' }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    const form = event.currentTarget
    const data = new FormData(form)

    if (formValue(data, 'website').length > 0) {
      setStatus('error')
      setMessage('No fue posible procesar la solicitud. Inténtalo de nuevo.')
      return
    }
    if (Date.now() - (startedAt.current ?? Date.now()) < 3000) {
      setStatus('error')
      setMessage('Espera unos segundos antes de enviar el formulario.')
      return
    }

    const payload: PqrsdPayload = {
      type: formValue(data, 'type'),
      isAnonymous,
      subject: formValue(data, 'subject'),
      body: formValue(data, 'body'),
      consent: data.get('consent') === 'on',
      ...(isAnonymous
        ? {}
        : {
            requesterName: formValue(data, 'requesterName'),
            requesterDocumentType: formValue(data, 'requesterDocumentType'),
            requesterDocumentNumber: formValue(data, 'requesterDocumentNumber'),
            requesterEmail: formValue(data, 'requesterEmail'),
            requesterPhone: formValue(data, 'requesterPhone'),
            requesterAddress: formValue(data, 'requesterAddress'),
          }),
    }

    const parsed = pqrsdSubmissionSchema.safeParse(payload)
    if (!parsed.success) {
      const nextErrors: FieldErrors = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        nextErrors[key] = issue.message
      }
      setErrors(nextErrors)
      setStatus('idle')
      const first = Object.keys(nextErrors)[0]
      if (first !== undefined) {
        const field = form.querySelector<HTMLElement>(`[name="${first}"]`)
        field?.focus()
      }
      return
    }

    const fileError = validateFiles(files)
    if (fileError !== null) {
      setErrors({ attachments: fileError })
      return
    }

    setErrors({})
    setStatus('sending')
    try {
      const result = await submitPqrsd(payload, files)
      setReceipt(result)
      setStatus('sent')
      form.reset()
      setFiles([])
      setIsAnonymous(false)
      startedAt.current = Date.now()
    } catch (error) {
      setStatus('error')
      setMessage(toUserMessage(error))
    }
  }

  if (receipt !== null) {
    return (
      <section
        aria-live="polite"
        className="flex flex-col gap-4 rounded-md border border-success bg-success-bg p-6"
      >
        <h2 className="font-heading text-h2 font-bold text-foreground">PQRSD radicada</h2>
        <p className="font-body text-body text-foreground">
          Conserva el radicado y el código de consulta. Los necesitarás para hacer seguimiento.
        </p>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Radicado</dt>
            <dd>{receipt.radicado}</dd>
          </div>
          <div>
            <dt className="font-semibold">Código de consulta</dt>
            <dd>{receipt.consultCode}</dd>
          </div>
          <div>
            <dt className="font-semibold">Fecha límite</dt>
            <dd>{formatDateTime(receipt.dueAt)}</dd>
          </div>
          <div>
            <dt className="font-semibold">Estado</dt>
            <dd>{receipt.status}</dd>
          </div>
        </dl>
        <Link
          href="/pqrsd/consulta"
          className="inline-flex min-h-11 items-center font-body text-body font-semibold text-link hover:underline"
        >
          Consultar el estado de la PQRSD
        </Link>
      </section>
    )
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-5">
      {Object.keys(errors).length > 0 ? (
        <Alert variant="error" title="Revisa los campos marcados">
          Corrige los errores antes de enviar la solicitud.
        </Alert>
      ) : null}

      <div className="hidden" aria-hidden="true">
        <label htmlFor="pqrsd-website">No completar</label>
        <input id="pqrsd-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <Select
        name="type"
        label="Tipo de PQRSD"
        description="Usa el icono de ayuda junto al título para ver ejemplos de cada tipología."
        required
        defaultValue=""
        error={errors.type}
        labelAction={
          <div
            onMouseEnter={() => setHelpOpen(true)}
            onMouseLeave={() => setHelpOpen(false)}
          >
            <Button
              type="button"
              variant="tertiary"
              aria-label="Ayuda para elegir el tipo de PQRSD"
              title="Ayuda para elegir el tipo de PQRSD"
              aria-expanded={helpOpen}
              aria-controls="pqrsd-type-help"
              onFocus={() => setHelpOpen(true)}
              onBlur={() => setHelpOpen(false)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setHelpOpen(false)
              }}
              className="min-h-11 min-w-11 px-2"
            >
              <Icon icon={Info} decorative size="md" />
            </Button>
            {helpOpen ? (
              <div className="absolute left-0 top-full z-30 w-[28rem] max-w-full pt-2">
                <section
                  id="pqrsd-type-help"
                  aria-labelledby="pqrsd-type-help-title"
                  className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4 shadow-md"
                >
                  <h2
                    id="pqrsd-type-help-title"
                    className="font-heading text-h2 font-bold text-foreground"
                  >
                    Ayuda para elegir el tipo de PQRSD
                  </h2>
                  <p className="font-body text-body text-muted">
                    Selecciona la tipología que mejor describa tu solicitud. Estos son algunos
                    ejemplos:
                  </p>
                  <dl className="flex flex-col gap-2 font-body text-body">
                    {PQRSD_TYPES.map((type) => (
                      <div key={type}>
                        <dt className="font-semibold text-foreground">{TYPE_LABELS[type]}</dt>
                        <dd className="text-muted">{TYPE_EXAMPLES[type]}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
            ) : null}
          </div>
        }
      >
        <option value="" disabled>
          Selecciona una opción
        </option>
        {PQRSD_TYPES.map((type) => (
          <option key={type} value={type}>
            {TYPE_LABELS[type]}
          </option>
        ))}
      </Select>

      <Checkbox
        name="isAnonymous"
        label="Radicar de forma anónima"
        description="Si marcas esta opción no se solicitan datos personales."
        checked={isAnonymous}
        onChange={(event) => setIsAnonymous(event.target.checked)}
      />

      {isAnonymous ? null : (
        <>
          <TextField
            name="requesterName"
            label="Nombre o razón social"
            required
            autoComplete="name"
            error={errors.requesterName}
          />
          <TextField
            name="requesterDocumentType"
            label="Tipo de documento"
            error={errors.requesterDocumentType}
          />
          <TextField
            name="requesterDocumentNumber"
            label="Número de documento"
            error={errors.requesterDocumentNumber}
          />
          <TextField
            name="requesterEmail"
            label="Correo electrónico"
            type="email"
            required
            autoComplete="email"
            error={errors.requesterEmail}
          />
          <TextField
            name="requesterPhone"
            label="Teléfono"
            type="tel"
            autoComplete="tel"
            error={errors.requesterPhone}
          />
          <TextField
            name="requesterAddress"
            label="Dirección"
            autoComplete="street-address"
            error={errors.requesterAddress}
          />
        </>
      )}

      <TextField
        name="subject"
        label="Asunto"
        required
        minLength={5}
        maxLength={150}
        error={errors.subject}
      />
      <Textarea
        name="body"
        label="Descripción de la solicitud"
        required
        minLength={20}
        maxLength={5000}
        description="Incluye hechos, fechas y cualquier detalle que ayude a atender tu solicitud."
        error={errors.body}
      />

      <div className="flex flex-col gap-2">
        <label htmlFor="pqrsd-attachments" className="font-body text-body font-semibold">
          Adjuntos (opcional)
        </label>
        <p id="pqrsd-attachments-help" className="font-body text-body text-muted">
          Máximo 3 archivos de 10 MB. Formatos: PDF, JPG o PNG.
        </p>
        <input
          ref={fileInputRef}
          id="pqrsd-attachments"
          name="attachments"
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          aria-describedby="pqrsd-attachments-help"
          tabIndex={-1}
          onChange={onFilesChange}
          className="sr-only"
        />
        <Button
          type="button"
          variant="secondary"
          onClick={() => fileInputRef.current?.click()}
          aria-controls="pqrsd-attachments"
          aria-describedby="pqrsd-attachments-help"
          className="self-start"
        >
          <span className="inline-flex items-center gap-2">
            <Icon icon={Upload} decorative size="sm" />
            Cargar archivos
          </span>
        </Button>
        {files.length > 0 ? (
          <ul className="flex flex-col gap-1 font-body text-body text-muted">
            {files.map((file) => {
              const key = fileKey(file)
              return (
                <li key={key} className="flex items-center justify-between gap-2">
                  <span className="break-all">{file.name}</span>
                  <Button
                    type="button"
                    variant="tertiary"
                    onClick={() => removeFile(key)}
                    aria-label={`Quitar archivo ${file.name}`}
                    className="min-h-11 min-w-11 shrink-0 px-2"
                  >
                    <Icon icon={X} decorative size="sm" />
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : null}
        {errors.attachments ? (
          <p role="alert" className="font-body text-body font-semibold text-error">
            {errors.attachments}
          </p>
        ) : null}
      </div>

      <Checkbox
        name="consent"
        label="Acepto el tratamiento de mis datos personales"
        required
        error={errors.consent}
      />
      <p className="font-body text-body text-muted">
        Los datos se tratarán conforme a la Ley 1581 de 2012 y la política de privacidad de la
        entidad.
      </p>

      {message === null ? null : <Alert variant="error" title={message} />}
      <div aria-live="polite" className="sr-only">
        {status === 'sending' ? 'Enviando PQRSD' : ''}
      </div>
      <Button type="submit" isLoading={status === 'sending'} loadingLabel="Enviando PQRSD">
        Radicar PQRSD
      </Button>
    </form>
  )
}
