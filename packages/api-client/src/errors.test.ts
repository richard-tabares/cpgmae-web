import { describe, expect, it } from 'vitest'
import {
  AbortApiError,
  ApiClientError,
  ConfigurationApiError,
  ContractApiError,
  HttpApiError,
  NetworkApiError,
  TimeoutApiError,
  isAbortError,
} from './errors.js'

describe('ApiClientError', () => {
  it('inicializa los campos comunes', () => {
    const error = new NetworkApiError('Sin red', {
      cause: new Error('root'),
      requestId: 'req-1',
      status: 502,
    })
    expect(error).toBeInstanceOf(ApiClientError)
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('NetworkApiError')
    expect(error.code).toBe('NETWORK_ERROR')
    expect(error.message).toBe('Sin red')
    expect(error.requestId).toBe('req-1')
    expect(error.traceable).toBe(true)
    expect(error.status).toBe(502)
    expect(error.details).toBeUndefined()
    expect(error.cause).toBeInstanceOf(Error)
  })

  it('marca como no trazable un error sin requestId', () => {
    const error = new ContractApiError()
    expect(error.requestId).toBeNull()
    expect(error.traceable).toBe(false)
    expect(error.code).toBe('CONTRACT_ERROR')
  })
})

describe('errores específicos', () => {
  it('crea HttpApiError con código del catálogo', () => {
    const error = new HttpApiError('NOT_FOUND', 'No encontrado', {
      status: 404,
      requestId: 'req-2',
    })
    expect(error.code).toBe('NOT_FOUND')
    expect(error.status).toBe(404)
    expect(error.requestId).toBe('req-2')
    expect(error.traceable).toBe(true)
  })

  it('crea errores de cliente con sus códigos', () => {
    expect(new TimeoutApiError().code).toBe('TIMEOUT')
    expect(new AbortApiError().code).toBe('ABORTED')
    expect(new ConfigurationApiError().code).toBe('CONFIGURATION_ERROR')
  })
})

describe('isAbortError', () => {
  it('reconoce un AbortError', () => {
    expect(isAbortError(new DOMException('Aborted', 'AbortError'))).toBe(true)
  })

  it('rechaza otros errores', () => {
    expect(isAbortError(new Error('otro'))).toBe(false)
    expect(isAbortError('texto')).toBe(false)
  })
})
