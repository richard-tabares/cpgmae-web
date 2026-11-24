'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  contractResponseSchema,
  createContractSchema,
  updateContractSchema,
  type Contract,
  type ContractStatus,
  type ContractType,
} from '@cpgmae/contracts/mission'
import { Alert, Button, Select, Textarea, TextField, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/normatividad/contratos'

const TYPE_LABELS: Record<ContractType, string> = {
  contrato: 'Contrato',
  convenio: 'Convenio',
}

const STATUS_LABELS: Record<ContractStatus, string> = {
  celebrado: 'Celebrado',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  liquidado: 'Liquidado',
  otro: 'Otro',
}

export function ContractForm({ contract }: { contract?: Contract }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    contractType: contract?.contractType ?? 'contrato',
    number: contract?.number ?? '',
    object: contract?.object ?? '',
    contractor: contract?.contractor ?? '',
    contractorDocument: contract?.contractorDocument ?? '',
    value: contract?.value ?? '',
    modality: contract?.modality ?? '',
    startDate: contract?.startDate ?? '',
    endDate: contract?.endDate ?? '',
    status: contract?.status ?? 'celebrado',
    secopUrl: contract?.secopUrl ?? '',
    slug: contract?.slug ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function basePayload() {
    return {
      contractType: form.contractType,
      number: form.number.trim(),
      object: form.object.trim(),
      contractor: form.contractor.trim(),
      value: form.value.trim(),
      status: form.status,
      slug: form.slug.trim(),
      ...(form.contractorDocument.trim().length === 0
        ? {}
        : { contractorDocument: form.contractorDocument.trim() }),
      ...(form.modality.trim().length === 0 ? {} : { modality: form.modality.trim() }),
      ...(form.startDate.length === 0 ? {} : { startDate: form.startDate }),
      ...(form.endDate.length === 0 ? {} : { endDate: form.endDate }),
      ...(form.secopUrl.trim().length === 0 ? {} : { secopUrl: form.secopUrl.trim() }),
    }
  }

  function editPayload() {
    return {
      ...basePayload(),
      contractorDocument:
        form.contractorDocument.trim().length === 0 ? null : form.contractorDocument.trim(),
      modality: form.modality.trim().length === 0 ? null : form.modality.trim(),
      startDate: form.startDate.length === 0 ? null : form.startDate,
      endDate: form.endDate.length === 0 ? null : form.endDate,
      secopUrl: form.secopUrl.trim().length === 0 ? null : form.secopUrl.trim(),
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (form.startDate.length > 0 && form.endDate.length > 0 && form.endDate < form.startDate) {
      setErrors({ endDate: 'La fecha fin debe ser posterior al inicio.' })
      return
    }

    const parsed =
      contract === undefined
        ? createContractSchema.safeParse(basePayload())
        : updateContractSchema.safeParse(editPayload())
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setErrors(next)
      return
    }

    try {
      setLoading(true)
      if (contract === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post('/admin/contracts', parsed.data, contractResponseSchema, { headers }),
        )
        toast({ title: 'Contrato creado', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/contracts/${contract.id}`, parsed.data, contractResponseSchema, {
          headers,
        }),
      )
      toast({ title: 'Cambios guardados', variant: 'success' })
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
    >
      {formError === null ? null : <Alert variant="error" title={formError} />}

      <div className="grid gap-4 md:grid-cols-2">
        <Select
          name="contractType"
          label="Tipo"
          required
          value={form.contractType}
          onChange={(event) => update('contractType', event.target.value as ContractType)}
          error={errors.contractType}
        >
          {CONTRACT_TYPES.map((value) => (
            <option key={value} value={value}>
              {TYPE_LABELS[value]}
            </option>
          ))}
        </Select>
        <TextField
          name="number"
          label="Número"
          required
          value={form.number}
          onChange={(event) => update('number', event.target.value)}
          error={errors.number}
        />
        <TextField
          name="contractor"
          label="Contratista"
          required
          value={form.contractor}
          onChange={(event) => update('contractor', event.target.value)}
          error={errors.contractor}
        />
        <TextField
          name="contractorDocument"
          label="Documento del contratista"
          value={form.contractorDocument}
          onChange={(event) => update('contractorDocument', event.target.value)}
          error={errors.contractorDocument}
        />
        <TextField
          name="value"
          label="Valor"
          description="Solo números y hasta dos decimales. Ej.: 1250000.00"
          required
          value={form.value}
          onChange={(event) => update('value', event.target.value)}
          error={errors.value}
        />
        <TextField
          name="modality"
          label="Modalidad"
          value={form.modality}
          onChange={(event) => update('modality', event.target.value)}
          error={errors.modality}
        />
        <TextField
          name="startDate"
          type="date"
          label="Fecha de inicio"
          value={form.startDate}
          onChange={(event) => update('startDate', event.target.value)}
          error={errors.startDate}
        />
        <TextField
          name="endDate"
          type="date"
          label="Fecha de fin"
          value={form.endDate}
          onChange={(event) => update('endDate', event.target.value)}
          error={errors.endDate}
        />
        <Select
          name="status"
          label="Estado"
          required
          value={form.status}
          onChange={(event) => update('status', event.target.value as ContractStatus)}
          error={errors.status}
        >
          {CONTRACT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </Select>
        <TextField
          name="secopUrl"
          type="url"
          label="URL SECOP"
          value={form.secopUrl}
          onChange={(event) => update('secopUrl', event.target.value)}
          error={errors.secopUrl}
        />
      </div>

      <Textarea
        name="object"
        label="Objeto"
        required
        value={form.object}
        onChange={(event) => update('object', event.target.value)}
        error={errors.object}
      />

      <div className="flex flex-col gap-2">
        <TextField
          name="slug"
          label="Slug"
          description="Minúsculas, números y guiones."
          required
          value={form.slug}
          onChange={(event) => update('slug', event.target.value)}
          error={errors.slug}
        />
        <Button variant="secondary" onClick={() => update('slug', slugify(form.number))}>
          Generar desde el número
        </Button>
      </div>

      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {contract === undefined ? 'Crear contrato' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
