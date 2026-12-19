import { describe, expect, it } from 'vitest'
import { readSocialLinks, socialLinkEntries } from './social-links'

describe('readSocialLinks', () => {
  it('normaliza las cinco redes y recorta espacios', () => {
    expect(
      readSocialLinks({
        facebook: ' https://www.facebook.com/cpgmae ',
        instagram: 'https://www.instagram.com/cpgmae',
        linkedin: '',
        youtube: '   ',
        twitter: 'https://x.com/cpgmae',
      }),
    ).toEqual({
      facebook: 'https://www.facebook.com/cpgmae',
      instagram: 'https://www.instagram.com/cpgmae',
      linkedin: '',
      youtube: '',
      twitter: 'https://x.com/cpgmae',
    })
  })

  it('completa con vacíos los objetos parciales y valores no soportados', () => {
    const empty = {
      facebook: '',
      instagram: '',
      linkedin: '',
      youtube: '',
      twitter: '',
    }
    expect(readSocialLinks({ facebook: 'https://facebook.com/cpgmae' })).toEqual({
      ...empty,
      facebook: 'https://facebook.com/cpgmae',
    })
    expect(readSocialLinks(['https://facebook.com/cpgmae'])).toEqual(empty)
    expect(readSocialLinks(undefined)).toEqual(empty)
    expect(readSocialLinks({ tiktok: 'https://tiktok.com/@cpgmae' })).toEqual(empty)
  })
})

describe('socialLinkEntries', () => {
  it('devuelve solo redes configuradas en el orden canónico', () => {
    const entries = socialLinkEntries({
      twitter: 'https://x.com/cpgmae',
      youtube: 'https://www.youtube.com/@cpgmae',
      facebook: 'https://www.facebook.com/cpgmae',
      instagram: '',
      linkedin: 'https://www.linkedin.com/company/cpgmae',
    })

    expect(entries.map((entry) => entry.label)).toEqual(['Facebook', 'LinkedIn', 'YouTube', 'X'])
    expect(entries.map((entry) => entry.network)).toEqual([
      'facebook',
      'linkedin',
      'youtube',
      'twitter',
    ])
  })

  it('oculta redes vacías, con solo espacios o con URLs no válidas', () => {
    const entries = socialLinkEntries({
      facebook: 'https://www.facebook.com/cpgmae',
      instagram: '   ',
      linkedin: 'no-es-una-url',
      youtube: 'ftp://youtube.com/cpgmae',
      twitter: '',
    })

    expect(entries).toEqual([
      {
        network: 'facebook',
        label: 'Facebook',
        url: 'https://www.facebook.com/cpgmae',
      },
    ])
  })
})
