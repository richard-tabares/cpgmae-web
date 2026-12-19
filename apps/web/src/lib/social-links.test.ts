import { describe, expect, it } from 'vitest'
import { socialLinkEntries, socialLinkLabel } from './social-links'

describe('socialLinkLabel', () => {
  it('resuelve nombres de redes conocidas ignorando www y mayúsculas', () => {
    expect(socialLinkLabel('https://www.facebook.com/CPGMAE')).toBe('Facebook')
    expect(socialLinkLabel('https://Instagram.com/cpgmae')).toBe('Instagram')
    expect(socialLinkLabel('https://twitter.com/cpgmae')).toBe('X')
    expect(socialLinkLabel('https://www.youtube.com/@cpgmae')).toBe('YouTube')
  })

  it('usa el hostname cuando la red no está en el catálogo', () => {
    expect(socialLinkLabel('https://red-social.example.org/cpgmae')).toBe(
      'red-social.example.org',
    )
  })

  it('devuelve una etiqueta alternativa para URLs inválidas o protocolos no web', () => {
    expect(socialLinkLabel('no-es-una-url')).toBe('Red social oficial')
    expect(socialLinkLabel('ftp://facebook.com/cpgmae')).toBe('Red social oficial')
  })
})

describe('socialLinkEntries', () => {
  it('conserva la etiqueta visible cuando no hay destinos repetidos', () => {
    const entries = socialLinkEntries([
      'https://www.facebook.com/cpgmae',
      'https://www.instagram.com/cpgmae',
    ])

    expect(entries.map((entry) => entry.label)).toEqual(['Facebook', 'Instagram'])
    expect(entries.map((entry) => entry.accessibleName)).toEqual(['Facebook', 'Instagram'])
  })

  it('genera nombres accesibles distintos para enlaces con la misma red', () => {
    const entries = socialLinkEntries([
      'https://facebook.com/cpgmae',
      'https://facebook.com/cpgmae/eventos',
    ])

    expect(entries.map((entry) => entry.label)).toEqual(['Facebook', 'Facebook'])
    expect(entries.map((entry) => entry.accessibleName)).toEqual([
      'Facebook (facebook.com/cpgmae)',
      'Facebook (facebook.com/cpgmae/eventos)',
    ])
  })

  it('garantiza nombres únicos incluso con URLs duplicadas', () => {
    const entries = socialLinkEntries([
      'https://facebook.com/cpgmae',
      'https://facebook.com/cpgmae',
    ])

    expect(new Set(entries.map((entry) => entry.accessibleName)).size).toBe(2)
  })
})
