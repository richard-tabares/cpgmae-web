import type { Database } from '../client.js'
import * as schema from '../schema/index.js'
import { NAVIGATION_MENUS, navigationItemsFor } from './catalogs/navigation.js'

export type NavigationSeedResult = {
  menus: number
  items: number
}

export async function seedNavigationWithDrizzle(database: Database): Promise<NavigationSeedResult> {
  return database.db.transaction(async (transaction) => {
    let items = 0

    for (const menu of NAVIGATION_MENUS) {
      await transaction
        .insert(schema.menus)
        .values({
          id: menu.id,
          name: menu.name,
          slug: menu.slug,
          location: menu.location,
        })
        .onConflictDoUpdate({
          target: schema.menus.id,
          set: {
            name: menu.name,
            slug: menu.slug,
            location: menu.location,
            deletedAt: null,
            updatedAt: new Date(),
          },
        })

      for (const item of navigationItemsFor(menu)) {
        await transaction
          .insert(schema.menuItems)
          .values(item)
          .onConflictDoUpdate({
            target: schema.menuItems.id,
            set: {
              menuId: item.menuId,
              parentId: item.parentId,
              label: item.label,
              linkType: 'internal',
              url: item.url,
              target: '_self',
              position: item.position,
              visible: item.visible,
              deletedAt: null,
              updatedAt: new Date(),
            },
          })
        items += 1
      }
    }

    return { menus: NAVIGATION_MENUS.length, items }
  })
}
