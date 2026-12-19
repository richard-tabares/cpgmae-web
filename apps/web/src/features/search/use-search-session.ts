'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { SearchResponse } from '@cpgmae/contracts/search'
import { searchPortal } from './search-api'
import {
  buildSearchQuery,
  EMPTY_SEARCH_FORM_VALUES,
  validateSearchForm,
  type SearchFieldErrors,
  type SearchFormField,
  type SearchFormValues,
} from './search-query'

export type SearchStatus = 'idle' | 'loading' | 'success' | 'error'

export type SearchSession = {
  values: SearchFormValues
  page: number
  status: SearchStatus
  response: SearchResponse | null
  fieldErrors: SearchFieldErrors
  validationMessage: string | null
  error: string | null
  updateValue: (field: SearchFormField, value: string) => void
  search: (values?: SearchFormValues, page?: number) => Promise<void>
  goToPage: (page: number) => Promise<void>
  reset: () => void
  syncFromUrl: () => void
}

const SEARCH_ERROR_MESSAGE = 'No fue posible completar la búsqueda. Reintenta en unos minutos.'

export function useSearchSession(urlValues: SearchFormValues): SearchSession {
  const [values, setValues] = useState<SearchFormValues>(EMPTY_SEARCH_FORM_VALUES)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [response, setResponse] = useState<SearchResponse | null>(null)
  const [fieldErrors, setFieldErrors] = useState<SearchFieldErrors>({})
  const [validationMessage, setValidationMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const appliedValuesRef = useRef<SearchFormValues | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const initializedRef = useRef(false)

  useEffect(
    () => () => {
      controllerRef.current?.abort()
      document.body.style.overflow = ''
    },
    [],
  )

  const search = useCallback(async (nextValues?: SearchFormValues, targetPage = 1) => {
    const target = nextValues ?? values
    const validation = validateSearchForm(target)
    if (!validation.success) {
      setFieldErrors(validation.fieldErrors)
      setValidationMessage(validation.message)
      setError(null)
      return
    }

    setFieldErrors({})
    setValidationMessage(null)
    setError(null)
    appliedValuesRef.current = target
    setValues(target)
    setPage(targetPage)

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setStatus('loading')

    try {
      const result = await searchPortal(buildSearchQuery(target, targetPage), controller.signal)
      if (controller.signal.aborted) return
      setResponse(result)
      setStatus('success')
    } catch {
      if (controller.signal.aborted) return
      setResponse(null)
      setError(SEARCH_ERROR_MESSAGE)
      setStatus('error')
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
    }
  }, [values])

  const goToPage = useCallback(
    async (targetPage: number) => {
      const applied = appliedValuesRef.current
      if (applied === null) return
      await search(applied, targetPage)
    },
    [search],
  )

  const updateValue = useCallback((field: SearchFormField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => {
      if (!(field in current)) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setValidationMessage(null)
  }, [])

  const reset = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    appliedValuesRef.current = null
    initializedRef.current = true
    setValues(EMPTY_SEARCH_FORM_VALUES)
    setPage(1)
    setStatus('idle')
    setResponse(null)
    setFieldErrors({})
    setValidationMessage(null)
    setError(null)
  }, [])

  const syncFromUrl = useCallback(() => {
    if (initializedRef.current) return
    initializedRef.current = true
    setValues(urlValues)
    setFieldErrors({})
    setValidationMessage(null)
  }, [urlValues])

  return {
    values,
    page,
    status,
    response,
    fieldErrors,
    validationMessage,
    error,
    updateValue,
    search,
    goToPage,
    reset,
    syncFromUrl,
  }
}
