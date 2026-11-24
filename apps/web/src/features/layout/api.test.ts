import { describe, expect, it } from 'vitest'
import { menuToNavItems, readStringArraySetting, readStringSetting } from './api'

describe('menuToNavItems', () => {
  it('filtra elementos no visibles y conserva hijos', () => {
    const items = menuToNavItems([
      {
        id: '1',
        menuId: 'm',
        parentId: null,
        label: 'Visible',
        linkType: 'internal',
        url: '/visible',
        target: '_self',
        position: 0,
        visible: true,
        warnings: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        deletedAt: null,
        children: [
          {
            id: '2',
            menuId: 'm',
            parentId: '1',
            label: 'Hijo',
            linkType: 'internal',
            url: '/hijo',
            target: '_self',
            position: 0,
            visible: true,
            warnings: [],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
            deletedAt: null,
            children: [],
          },
        ],
      },
      {
        id: '3',
        menuId: 'm',
        parentId: null,
        label: 'Oculto',
        linkType: 'internal',
        url: '/oculto',
        target: '_self',
        position: 1,
        visible: false,
        warnings: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        deletedAt: null,
        children: [],
      },
    ])

    expect(items).toHaveLength(1)
    expect(items[0]?.children?.[0]?.label).toBe('Hijo')
  })
})

describe('settings helpers', () => {
  it('lee cadenas y arreglos con validación', () => {
    expect(readStringSetting({ 'site.name': 'CPGMAE' }, 'site.name')).toBe('CPGMAE')
    expect(readStringSetting({ 'site.name': '' }, 'site.name')).toBeUndefined()
    expect(
      readStringArraySetting({ 'site.social.links': ['https://a.test', 1] }, 'site.social.links'),
    ).toEqual(['https://a.test'])
  })
})
