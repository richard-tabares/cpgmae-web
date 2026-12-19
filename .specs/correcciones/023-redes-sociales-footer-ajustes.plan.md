# Plan de Implementación: 023 — Redes sociales en el footer y ajustes individuales

**Espec de referencia:** `.specs/correcciones/023-redes-sociales-footer-ajustes.spec.md`

## 1. Arquitectura Técnica y Stack

- **Contratos:** `packages/contracts/src/content/settings.ts`
  - Cambiar el valor de `site.social.links` de arreglo de URLs a objeto con cinco campos opcionales.
  - Reutilizar `emptyOrHttpUrlSchema` para cada red.
  - Mantener la clave `site.social.links` para evitar migraciones y cambios en el enum de claves.
- **Seed:** `apps/api/src/db/seed/catalogs/settings.ts`
  - Valor inicial con las cinco URLs vacías.
- **Utilidades web:** `apps/web/src/lib/social-links.ts`
  - Registro canónico de redes, lectura tolerante de configuraciones previas y generación de entradas visibles.
- **Iconos:** `apps/web/src/components/ui/social-network-icon.tsx`
  - SVG inline para Facebook, Instagram, LinkedIn, YouTube y X, ya que `lucide-react` 1.76.0 no incluye iconos de marca.
- **Footer:** `apps/web/src/components/layout/site-footer.tsx`
- **Administración:** `apps/web/src/features/admin/settings/settings-form.tsx` y `social-links-fields.tsx`
- **API:** sin cambios de endpoints; `settings.service.ts` ya valida con `SETTING_VALUE_SCHEMAS`.
- **Base de datos:** sin migración de esquema.

## 2. Contratos de Datos y Esquemas

```ts
const socialLinksSettingSchema = z
  .object({
    facebook: emptyOrHttpUrlSchema,
    instagram: emptyOrHttpUrlSchema,
    linkedin: emptyOrHttpUrlSchema,
    youtube: emptyOrHttpUrlSchema,
    twitter: emptyOrHttpUrlSchema,
  })
  .strict()

// En SETTING_VALUE_SCHEMAS:
'site.social.links': socialLinksSettingSchema
```

Valor inicial:

```ts
{
  key: 'site.social.links',
  value: {
    facebook: '',
    instagram: '',
    linkedin: '',
    youtube: '',
    twitter: '',
  },
  scope: 'public',
  description: 'Redes sociales oficiales.',
}
```

Tipos de apoyo en `apps/web/src/lib/social-links.ts`:

```ts
export const SOCIAL_NETWORKS = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'twitter', label: 'X' },
] as const

export type SocialNetworkId = (typeof SOCIAL_NETWORKS)[number]['id']
export type SocialLinksValue = Record<SocialNetworkId, string>
```

`readSocialLinks(value: unknown): SocialLinksValue` devolverá los campos vacíos para valores ausentes, arreglos previos u objetos incompletos. `socialLinkEntries(value)` devolverá solo las redes con URL no vacía y válida, en el orden canónico.

## 3. Estrategia de Componentes y UI (React)

- **Jerarquía de Componentes:**
  - `SiteFooter`
    - `SocialNetworkIcon` (decorativo)
    - Enlaces con icono + nombre visible
  - `SettingsForm`
    - `SocialLinksFields` con cinco `TextField` de tipo `url`, etiqueta visible y error por campo
- **Manejo de la Matriz de Estados:**
  - `Inicial`: `readSocialLinks` inicializa los campos; el footer renderiza solo entradas no vacías.
  - `Cargando`: `Button` con `isLoading` ya existente.
  - `Éxito`: toast y `router.refresh()` ya existentes.
  - `Vacío`: campos vacíos permitidos; footer omite la lista si no hay entradas.
  - `Error`: validación con `SETTING_VALUE_SCHEMAS['site.social.links']` antes del envío y errores de API mediante `formError`.
- **Footer:** agregar una columna independiente llamada "Redes" con la lista de redes sociales. Mantener `aria-label="Redes sociales oficiales"` y `aria-hidden` en iconos.
- **Ajustes:** mantener el grupo "Redes sociales" con la clave `site.social.links`, pero renderizar cinco inputs independientes. Un cambio en cualquier campo envía un único `PUT /admin/settings/site.social.links` con el objeto completo.

## 4. Matriz de Cobertura EARS (Trazabilidad)

| Requisito Spec | Componente / Hook que lo resuelve | Estrategia de Implementación |
| :--- | :--- | :--- |
| **RF-01**, **RF-03** | `settings.ts` / `socialLinksSettingSchema` | Contrato Zod con cinco campos `emptyOrHttpUrlSchema`. |
| **RF-02** | `SocialLinksFields` | Cinco `TextField` en orden canónico. |
| **RF-04**, **RF-05**, **RF-06**, **RF-07** | `SiteFooter` + `socialLinkEntries` | Lista en columna "Redes"; solo entradas no vacías con icono y nombre. |
| **RF-08**, **RF-09** | `SiteFooter` + `SocialNetworkIcon` | Enlaces con `target="_blank"`, `rel="noopener noreferrer"` e icono decorativo. |
| **RF-10** | `SettingsForm` | Serialización del objeto y `PUT` existente. |
| **RF-11** | `SettingsForm` + contrato compartido | Validación previa al envío y mensajes por campo. |
| **RF-12** | `SettingsForm` | Estado `loading` y botón deshabilitado. |
| **RF-13** | `SettingsForm` | Captura de error con `toUserMessage` sin resetear el estado. |
| **RF-14**, **RF-15** | `readSocialLinks` | Valores previos no soportados y cadenas con espacios se normalizan a vacío. |

## 5. Lista de Tareas de Código (Checklist Atómico)

- [x] **Fase 1: Contratos y seed**
  - [x] Actualizar `site.social.links` en `packages/contracts/src/content/settings.ts`.
  - [x] Actualizar el valor inicial en `apps/api/src/db/seed/catalogs/settings.ts`.
  - [x] Agregar pruebas en `packages/contracts/src/content/content.test.ts` para URL válida, vacía e inválida.
  - [x] Agregar prueba en `apps/api/src/modules/settings/settings.service.test.ts` para guardar el objeto de redes.

- [x] **Fase 2: Utilidades e iconos**
  - [x] Reescribir `apps/web/src/lib/social-links.ts` con el registro canónico y lectura tolerante.
  - [x] Actualizar `apps/web/src/lib/social-links.test.ts`.
  - [x] Crear `apps/web/src/components/ui/social-network-icon.tsx` con SVG inline para las cinco redes.

- [x] **Fase 3: Footer**
  - [x] Agregar una columna independiente "Redes" con la lista de redes sociales.
  - [x] Renderizar icono a la izquierda y nombre visible.
  - [x] Eliminar el manejo de URLs duplicadas y redes no soportadas.
  - [x] Actualizar `apps/web/src/components/layout/site-footer.test.tsx` para ubicación, iconos, ocultamiento y estado vacío.

- [x] **Fase 4: Formulario de Ajustes**
  - [x] Crear `apps/web/src/features/admin/settings/social-links-fields.tsx`.
  - [x] Integrar el estado de redes en `SettingsForm`.
  - [x] Serializar y validar el objeto con el contrato compartido.
  - [x] Enviar un único `PUT` cuando cambie cualquier red.
  - [x] Actualizar `apps/web/src/features/admin/settings/settings-form.test.tsx`.

- [x] **Fase 5: Verificación**
  - [x] Ejecutar `pnpm --filter @cpgmae/contracts test`.
  - [x] Ejecutar `pnpm --filter @cpgmae/web test`.
  - [x] Ejecutar `pnpm --filter @cpgmae/api test`.
  - [x] Ejecutar lint y typecheck de los paquetes afectados.
  - [ ] Verificar manualmente Ajustes y el footer con redes parciales y sin redes.
