# Plan de Implementación: Fase 5 — Panel administrativo

**Espec de referencia:** [fase-5-panel-administrativo.spec.md](./fase-5-panel-administrativo.spec.md)
**Constitución:** [../constitution.md](../constitution.md)
**Tareas:** T5.1 a T5.10 (`TASKS.md`)

## Decisiones acordadas

1. T5.1 incluye ingreso, alta/verificación MFA, códigos de respaldo, cambio de contraseña obligatorio, recuperación y cierre de sesión.
2. Se permiten ajustes de API aditivos sin cambios destructivos de esquema ni tablas nuevas.
3. Editor de cuerpo: `textarea` HTML con ayudas y vista previa usando el render del portal.
4. Publicación: “Publicar” y “Programar” mapean a `publishedAt`; “Retirar de publicación” usa el borrado lógico existente con restauración. No se crea un estado `draft` nuevo porque `published_at` es `NOT NULL` y no se permiten migraciones en esta fase.
5. Se crean primitivas accesibles compartidas: `Table`, `Dialog`, `ConfirmDialog`, `Tabs` y `AdminShell`.
6. RBAC: solo rol `admin`; la UI navega por permisos y la API sigue siendo la autoridad.
7. T5.10 cubre PQRSD/vencimientos, enlaces rotos, contenido publicado y cobertura de Transparencia.
8. Implementación tarea por tarea con documento `T5.x-validacion.md` y pausa breve.

> **Nota de alcance:** la spec menciona “Despublicar”. Por la restricción de no migraciones, se implementa como “Retirar de publicación” (borrado lógico) con restauración. Si más adelante se requiere un estado borrador real, será una tarea con migración.

---

## 1. Análisis de Brecha y Arquitectura Técnica

### 1.1 Estado actual

- `apps/web/src/app/(admin)/gestion/layout.tsx` solo valida sesión y renderiza `children`; no hay login, MFA, shell ni dashboard.
- `requireAdminSession()` redirige a `/` cuando no hay sesión, falta MFA o hay cambio de contraseña pendiente.
- La API ya expone `/api/v1/admin/*` para todos los módulos con permisos `recurso:read|write`.
- Primitivas existentes: `Alert`, `Badge`, `Button`, `Checkbox`, `Select`, `TextField`, `Textarea`, `Fieldset`, `EmptyState`, `ErrorState`, `LoadingState`, `Spinner`, `Link`, `Icon`, `ToastProvider`.
- No existen `Table`, `Dialog`, `ConfirmDialog`, `Tabs`, shell administrativo ni hooks de datos admin.
- El portal público usa server components + `createServerApi({ withCookies: true })` y client components con `createBrowserApi()` + CSRF.
- Pruebas: Vitest (web/api), Playwright E2E. No hay pruebas del panel.

### 1.2 Hallazgos que condicionan el plan

- `published_at` es `NOT NULL` en páginas y noticias; no existe estado borrador.
- Medios no tiene endpoint de actualización ni restauración; la lista no admite `includeDeleted`.
- FAQ, redirecciones y menús no exponen restauración; FAQ y galería no exponen reordenamiento (galería tampoco actualización de ítem).
- Documentos no exponen `includeDeleted` en admin.
- `mustChangePassword` se activa al crear usuarios, pero ningún flujo lo limpia al cambiar contraseña.
- Solo el rol `admin` (`system:all`) está sembrado.
- La asignación de PQRSD requiere un usuario activo con `pqrsd:write`; no hay endpoint para listar candidatos.
- El verificador de enlaces existe como script (`scripts/check-links.mjs`) y no como servicio reutilizable.

### 1.3 Estructura objetivo (frontend)

```
apps/web/src/
  app/
    (auth)/
      layout.tsx
      ingresar/page.tsx
      restablecer-contrasena/page.tsx
    (admin)/gestion/
      layout.tsx                      # solo exige sesión
      seguridad/page.tsx              # MFA pendiente
      cambiar-contrasena/page.tsx     # cambio obligatorio
      (panel)/
        layout.tsx                    # requireAdminSession + AdminShell
        page.tsx                      # dashboard
        contenido/
          paginas/… noticias/… documentos/… medios/…
          galerias/… eventos/… faqs/…
        configuracion/
          menus/… ajustes/… redirecciones/…
        normatividad/…
        planeacion/…
        usuarios/… roles/… auditoria/…
        pqrsd/…
        reportes/…
        transparencia/…
  components/
    admin/
      filter-bar.tsx
      status-badge.tsx
      form-actions.tsx
      html-editor.tsx
      media-picker.tsx
      permission-gate.tsx
      admin-table.tsx
    layout/
      admin-shell.tsx
      admin-sidebar.tsx
      admin-header.tsx
      admin-nav.ts
    ui/
      table.tsx
      dialog.tsx
      confirm-dialog.tsx
      tabs.tsx
  features/
    admin/
      client.ts                       # mutaciones con CSRF
      permissions.ts
      use-*.ts                         # hooks por módulo si hacen falta
  lib/
    api/admin.ts                      # lecturas server admin
    auth/client.ts                    # Better Auth desde el navegador
    auth/redirects.ts                 # destinos de guardas
    reports/link-checker.ts           # verificador reutilizable
```

### 1.4 Estructura objetivo (API)

- `packages/contracts/src/media/index.ts`: `updateMediaSchema`, `includeDeleted` en list query.
- `packages/contracts/src/content/faqs.ts`: `reorderFaqsSchema`.
- `packages/contracts/src/content/galleries.ts`: `updateGalleryItemSchema`, `reorderGalleryItemsSchema`.
- `packages/contracts/src/content/documents.ts`: `includeDeleted` en list query.
- Rutas nuevas: media PATCH/restore, faqs restore/order, redirects restore, menus restore, gallery item PATCH/order, documents includeDeleted, pqrsd assignees.
- Hook de auth: limpiar `mustChangePassword` al cambiar contraseña.
- Se regenera `openapi.snapshot.json` con `pnpm openapi:generate`.

### 1.5 Convenciones

- Server components para lecturas; client components solo para interacción.
- Toda mutación usa `createBrowserApi()` + `getCsrfToken()` + `csrfHeaders()` con reintento por token vencido.
- Validación con esquemas de `@cpgmae/contracts` y `safeParse`.
- Mensajes de error con `toUserMessage()`.
- Confirmaciones con `ConfirmDialog`; feedback con `useToast()`.
- Listados con estado en `searchParams` (`page`, `q`, filtros).
- Acciones por permisos con `hasPermission(session, key)`.

---

## 2. Infraestructura Compartida

### 2.1 Rutas y guardas

- `app/(admin)/gestion/layout.tsx`: `requireSession()` (solo sesión) y `ToastProvider` ya global.
- `app/(admin)/gestion/(panel)/layout.tsx`: `requireAdminSession()` + `AdminShell`.
- `app/(admin)/gestion/seguridad/page.tsx`: requiere sesión; si `mfaRequired === false` redirige a `/gestion`.
- `app/(admin)/gestion/cambiar-contrasena/page.tsx`: requiere sesión; si `mustChangePassword === false` redirige a `/gestion`.
- `lib/auth/guards.ts`:
  - `requireSession()` → sin sesión redirige a `/ingresar`.
  - `requireAdminSession()` → sin sesión `/ingresar`; `mfaRequired` `/gestion/seguridad`; `mustChangePassword` `/gestion/cambiar-contrasena`.
- `lib/auth/redirects.ts` centraliza destinos para evitar cadenas dispersas.
- `middleware.ts`: mantener `/gestion`, `/ingresar` y `/restablecer-contrasena` fuera de la resolución de redirecciones públicas.

### 2.2 Cliente de autenticación

`lib/auth/client.ts` con `fetch` a `/api/auth/*` (`credentials: 'include'`):

```ts
type AuthError = { code?: string; message: string }

async function post<T>(path: string, body?: unknown): Promise<T>
export async function signInWithEmail(email: string, password: string)
export async function signOut()
export async function getSession()
export async function enableTwoFactor(password: string)
export async function verifyTotp(code: string)
export async function generateBackupCodes(password: string)
export async function disableTwoFactor(password: string)
export async function changePassword(currentPassword: string, newPassword: string)
export async function requestPasswordReset(email: string)
export async function resetPassword(token: string, newPassword: string)
```

- Normaliza errores a `{ message }` en español.
- Tras sign-in/verify/change, se consulta `/api/v1/auth/me` para decidir el destino.
- No se almacenan tokens ni contraseñas en estado global.

### 2.3 Cliente de mutaciones admin

`features/admin/client.ts`:

```ts
export async function adminMutate<T>(
  run: (api: ApiClient, headers: Record<string, string>) => Promise<T | null>,
): Promise<T>
```

- Obtiene CSRF, ejecuta, reintenta una vez si el error menciona CSRF.
- Lanza errores normalizados; los componentes usan `toUserMessage`.

### 2.4 Lecturas server admin

`lib/api/admin.ts`:

```ts
export async function readAdmin<T>(path: string, schema: z.ZodType<T>, query?: QueryParams)
export async function readAdminOrNull<T>(path: string, schema: z.ZodType<T>, query?: QueryParams)
```

- Usa `createServerApi({ withCookies: true, revalidate: 0, tags: ['admin', resource] })`.
- Nunca cachea datos administrativos entre usuarios.

### 2.5 Primitivas UI

- `table.tsx`: `Table`, `TableCaption`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell`, `TableCell`, envoltura con `role="region"` y `tabIndex={0}`.
- `dialog.tsx`: `<dialog>` nativo controlado; `aria-labelledby`, foco inicial, Escape, restauración de foco, bloqueo de scroll.
- `confirm-dialog.tsx`: compone `Dialog`, botón de confirmación `danger`, texto de consecuencia.
- `tabs.tsx`: patrón WAI-ARIA con `role="tablist"`, flechas, `aria-selected`, paneles.
- `admin-table.tsx`: composición de paginación, contador, vacío, carga y error.
- `filter-bar.tsx`: formulario GET con búsqueda y filtros, botón limpiar.
- `status-badge.tsx`: mapea estados a `Badge` y texto.
- `html-editor.tsx`: `textarea` + pestañas “Editar/Previsualizar” con `RichText`.
- `media-picker.tsx`: diálogo con búsqueda de medios públicos y selección.
- `permission-gate.tsx`: oculta children si falta permiso (solo UX).

### 2.6 Shell administrativo

- `admin-nav.ts`: grupos e ítems con `{ href, label, permission, icon }`.
- `admin-sidebar.tsx`: cliente, colapsable, `aria-expanded`, cierre con Escape, enlace activo con `usePathname`.
- `admin-header.tsx`: nombre, roles, enlace al portal y botón de salir.
- `admin-shell.tsx`: skip link, sidebar, header, `<main id="contenido-principal">`, breadcrumbs.
- Dashboard: tarjetas de conteo y accesos rápidos; lecturas tolerantes a permisos (si no hay permiso, no se consulta).

### 2.7 Roles y permisos en UI

`features/admin/permissions.ts`:

```ts
export function hasPermission(session: AuthMeData, permission: string): boolean
export function canAny(session: AuthMeData, permissions: string[]): boolean
```

- `system:all` concede todo.
- La navegación se filtra por `permission` de lectura.
- Las acciones de escritura se ocultan si falta el permiso de escritura.

---

## 3. Ajustes Mínimos de API (aditivos, sin tablas nuevas)

### 3.1 Medios

- Contratos:
  - `updateMediaSchema`: `altText` (≤300, nullable), `caption` (≤300, nullable), `credit` (≤200, nullable), `visibility` (`public|private`) — todos opcionales, al menos uno.
  - `mediaListQuerySchema`: `includeDeleted` booleano.
- Rutas:
  - `PATCH /v1/admin/media/:id` (`media:write`) → audita `media.updated`.
  - `POST /v1/admin/media/:id/restore` (`media:write`) → restaura y deja visibilidad privada por defecto; audita `media.restored`.
  - Lista admin acepta `includeDeleted`.
- Validaciones: si `visibility=public` y `kind=image`, `altText` no puede quedar vacío.

### 3.2 Preguntas frecuentes

- `reorderFaqsSchema`: `{ items: [{ id, position }] }`.
- `POST /v1/admin/faqs/:id/restore` (`faqs:write`).
- `PUT /v1/admin/faqs/order` (`faqs:write`) con verificación de pertenencia y posiciones únicas.
- Auditoría: `faq.restored`, `faq.reordered`.

### 3.3 Redirecciones

- `POST /v1/admin/redirects/:id/restore` (`redirects:write`), reutilizando el `restore` del repositorio si existe.
- Auditoría: `redirect.restored`.

### 3.4 Menús

- `POST /v1/admin/menus/:id/restore` (`menus:write`).
- `POST /v1/admin/menus/:id/items/:itemId/restore` (`menus:write`).
- Auditoría: `menu.restored`, `menu.item_restored`.

### 3.5 Galerías

- `updateGalleryItemSchema`: `altText`, `caption`, `position` opcionales.
- `reorderGalleryItemsSchema`: `{ items: [{ id, position }] }`.
- `PATCH /v1/admin/galleries/:id/items/:itemId` (`galleries:write`).
- `PUT /v1/admin/galleries/:id/items/order` (`galleries:write`).
- Auditoría: `gallery.item_updated`, `gallery.items_reordered`.

### 3.6 Documentos

- `documentListQuerySchema`: `includeDeleted` booleano.
- Reutiliza `POST /:id/restore` existente.

### 3.7 PQRSD

- `GET /v1/admin/pqrsd/assignees` (`pqrsd:assign`) → usuarios activos con `pqrsd:write` o `system:all`, con `{ id, name, email }`.

### 3.8 Cambio de contraseña

- En el hook de auditoría de `/change-password`, además de auditar, actualizar `users.must_change_password = false` del usuario autenticado.
- Cubrir con prueba de integración: usuario con `mustChangePassword` cambia contraseña y `/auth/me` devuelve `false`.

### 3.9 OpenAPI

- Regenerar y verificar con `pnpm openapi:generate` y `pnpm openapi:check`.

---

## 4. Tareas Técnicas por Tarea

### 4.1 T5.1 — Autenticación, shell y dashboard

**Objetivo:** acceso seguro y navegación base.

Archivos:
- `app/(auth)/layout.tsx`, `ingresar/page.tsx`, `restablecer-contrasena/page.tsx`.
- `app/(admin)/gestion/layout.tsx`, `(panel)/layout.tsx`, `(panel)/page.tsx`, `seguridad/page.tsx`, `cambiar-contrasena/page.tsx`.
- `lib/auth/client.ts`, `lib/auth/redirects.ts`, `lib/auth/guards.ts`.
- `components/layout/admin-*.tsx`, `components/layout/admin-nav.ts`.
- `components/ui/table.tsx`, `dialog.tsx`, `confirm-dialog.tsx`, `tabs.tsx`.
- `features/admin/client.ts`, `permissions.ts`.

Flujos:
- `IngresarForm`: email + password; al éxito consulta `/auth/me` y redirige según `mfaRequired` / `mustChangePassword`.
- Si Better Auth responde `twoFactorRedirect`, mostrar `TotpForm`.
- `SeguridadPage`: alta MFA con contraseña → `totpURI` (mostrar secreto y URI en texto/QR simple), verificar código, generar códigos de respaldo y descargarlos.
- `CambiarContrasenaPage`: contraseña actual + nueva + confirmación; al éxito redirige a `/gestion`.
- `RecuperarContrasenaPage`: solicitar enlace; `RestablecerContrasenaPage` lee `token` de la URL.
- Logout en `AdminHeader`.

Dashboard:
- Conteos: páginas, noticias, documentos, PQRSD abiertas y vencidas (solo si hay permiso).
- Últimos 5 registros de auditoría si `audit:read`.
- Accesos rápidos a crear contenido y bandeja PQRSD.

RF cubiertos: RF-U01–U10, RF-T5.1-01 a 14.

Pruebas:
- Componentes de formularios (validación, estados, foco).
- Guardas: redirecciones por sesión/MFA/contraseña.
- A11y de login y shell.

### 4.2 T5.2 — Páginas y noticias

Archivos:
- `app/(admin)/gestion/(panel)/contenido/paginas/` (lista, nueva, `[id]`, preview).
- `.../contenido/noticias/` (lista, nueva, `[id]`, preview, categorías, etiquetas).
- `features/admin/pages/`, `features/admin/news/`.

Funcionalidad:
- Lista con `q`, `section`/`category`, `includeDeleted`, paginación.
- Formulario compartido de contenido con `HtmlEditor`, metadatos SEO, imagen destacada (`MediaPicker`).
- Acciones: Guardar, Publicar ahora, Programar (date-time), Retirar (DELETE), Restaurar.
- Vista previa autenticada: server component que llama `GET /admin/.../:id/preview` y renderiza con `RichText`.
- Categorías/etiquetas de noticias: CRUD con confirmación y bloqueo si tienen noticias.

RF cubiertos: RF-T5.2-01 a 13.

### 4.3 T5.3 — Documentos y medios

Archivos:
- `.../contenido/documentos/` (lista, nuevo, `[id]` con versiones).
- `.../contenido/medios/` (biblioteca, subida, `[id]` metadatos).
- `features/admin/documents/`, `features/admin/media/`, `components/admin/media-picker.tsx`.

Funcionalidad:
- Subida multipart con `postForm` y CSRF; validación de tipo/tamaño en cliente.
- Documento: crear con archivo, editar metadatos, agregar versión, listar versiones, descargar.
- Medio: editar alt/caption/credit/visibilidad (nuevo PATCH), restaurar, eliminar; alt obligatorio si público.
- Selector de medios reutilizable por otros módulos.

RF cubiertos: RF-T5.3-01 a 12.

### 4.4 T5.4 — Menús, configuración y redirecciones

Archivos:
- `.../configuracion/menus/[id]`, `.../configuracion/ajustes`, `.../configuracion/redirecciones/`.
- `features/admin/menus/`, `features/admin/settings/`, `features/admin/redirects/`.

Funcionalidad:
- Menús: editar metadatos, agregar/editar ítems, mover arriba/abajo y anidar con `PUT /items/order`; restaurar.
- Ajustes: formulario agrupado por prefijo (`site.contact`, `site.social`, `site.footer`, `site.policies`, `site.maintenance`, `pqrsd`), control por tipo; sin crear/eliminar claves.
- Redirecciones: CRUD, validación de origen/destino/código, restaurar.

RF cubiertos: RF-T5.4-01 a 10.

### 4.5 T5.5 — Galerías, eventos, FAQ y participación

Archivos:
- `.../contenido/galerias/`, `.../contenido/eventos/`, `.../contenido/faqs/`.
- `.../contenido/participa/` (accesos a páginas/eventos/FAQ/documentos existentes).
- `features/admin/galleries/`, `events/`, `faqs/`.

Funcionalidad:
- Galería: CRUD, ítems con `MediaPicker`, edición de alt/caption, reorden (nuevo endpoint).
- Eventos: CRUD con validación de fechas y lugar.
- FAQ: CRUD, reorden (nuevo endpoint), restaurar.
- Participación: pantalla guía con enlaces a los módulos existentes; sin estructuras nuevas.

RF cubiertos: RF-T5.5-01 a 09.

### 4.6 T5.6 — Normatividad, contratación y convenios

Archivos:
- `.../normatividad/normas/`, `.../normatividad/comentarios/`, `.../normatividad/contratos/`.
- `features/admin/norms/`, `contracts/`.

Funcionalidad:
- Normas: CRUD, filtros por tipo/año/vigencia, restaurar.
- Proyectos normativos: crear y moderar comentarios pendientes (aprobar/rechazar).
- Contratos/convenios: CRUD, adjuntar/retirar documentos, restaurar.

RF cubiertos: RF-T5.6-01 a 08.

### 4.7 T5.7 — Planeación, presupuesto, informes, proyectos y datasets

Archivos:
- `.../planeacion/planes/`, `presupuestos/`, `informes/`, `proyectos/`, `datasets/`.
- `features/admin/plans/`, `budgets/`, `reports/`, `projects/`, `datasets/`.

Funcionalidad:
- CRUD con filtros por tipo/periodo/año y restauración.
- Presupuestos: ítems (agregar/editar/eliminar) con validación monetaria.
- Datasets: recursos (URL o medio) con formato.
- Reutiliza `ConfirmDialog`, `Table`, `FilterBar`.

RF cubiertos: RF-T5.7-01 a 08.

### 4.8 T5.8 — Usuarios, roles y auditoría

Archivos:
- `.../usuarios/`, `.../roles/`, `.../auditoria/`.
- `features/admin/users/`, `roles/`, `audit/`.

Funcionalidad:
- Usuarios: lista, creación con contraseña temporal mostrada una vez, edición, desactivar/reactivar, asignar roles, restablecer contraseña.
- Roles: CRUD, asignar permisos con `CheckboxGroup` agrupado por recurso; bloquear eliminación de rol de sistema.
- Auditoría: lista filtrable y detalle de solo lectura con `before/after` formateado.

RF cubiertos: RF-T5.8-01 a 11.

### 4.9 T5.9 — PQRSD bandeja y respuestas

Archivos:
- `.../pqrsd/` (bandeja), `.../pqrsd/[id]/`.
- `features/admin/pqrsd/`.

Funcionalidad:
- Bandeja con filtros y badges de vencimiento.
- Detalle con solicitante, relato, adjuntos, historial, asignaciones y mensajes.
- Acciones: asignar (candidatos desde `/assignees`), respuesta pública, nota interna, cambio de estado, prórroga.
- Exportar CSV con filtros actuales.
- Descarga autenticada de adjuntos.

RF cubiertos: RF-T5.9-01 a 15.

### 4.10 T5.10 — Reportes y Transparencia

Archivos:
- `.../reportes/` (dashboard de cumplimiento), `.../transparencia/`.
- `lib/reports/link-checker.ts`.
- `app/(admin)/gestion/(panel)/reportes/enlaces/route.ts` (POST autenticado que ejecuta el verificador con `SITE_URL`).

Funcionalidad:
- Resumen de contenido publicado con conteos por tipo.
- PQRSD: reporte agregado y vencimientos.
- Enlaces rotos: botón “Verificar enlaces” que ejecuta el checker server-side y muestra tabla origen/destino/estado.
- Transparencia: secciones, ítems por sección, reorden, marcar “no aplica” con justificación y cobertura.
- Exportación CSV de PQRSD reutilizada de T5.9.

El verificador se implementa en el frontend (no en la API) para reutilizar `SITE_URL` y evitar nuevos recorridos desde el backend. Se extrae la lógica de `scripts/check-links.mjs` a un módulo tipado con timeout y límite de páginas.

RF cubiertos: RF-T5.10-01 a 09.

---

## 5. Matriz de Cobertura EARS (resumen)

| Requisitos | Implementación principal | Verificación |
| :--- | :--- | :--- |
| RF-U01–U10 | Guardas, `adminMutate`, primitivas, auditoría | Unitarias + a11y + E2E |
| RF-T5.1-01–14 | `lib/auth/client.ts`, páginas `(auth)`, `AdminShell`, dashboard | Componentes + integración |
| RF-T5.2-01–13 | `features/admin/pages`, `news`, `HtmlEditor`, preview | Componentes + contrato |
| RF-T5.3-01–12 | `documents`, `media`, `MediaPicker`, API media | Unitarias + componentes |
| RF-T5.4-01–10 | `menus`, `settings`, `redirects` | Componentes + contrato |
| RF-T5.5-01–09 | `galleries`, `events`, `faqs` | Componentes + contrato |
| RF-T5.6-01–08 | `norms`, comments moderation, `contracts` | Componentes + integración |
| RF-T5.7-01–08 | `plans`, `budgets`, `reports`, `projects`, `datasets` | Componentes + contrato |
| RF-T5.8-01–11 | `users`, `roles`, `audit` | Integración + componentes |
| RF-T5.9-01–15 | `pqrsd` | Integración + E2E |
| RF-T5.10-01–09 | `reportes`, `transparencia`, link checker | Unitarias + E2E |

---

## 6. Pruebas y Cobertura

- **API (Vitest):** nuevas rutas/servicios de media, faqs, redirects, menus, galleries, documents includeDeleted, pqrsd assignees y limpieza de `mustChangePassword`. Pruebas de contrato con Zod.
- **Web (Vitest):** primitivas (`Table`, `Dialog`, `ConfirmDialog`, `Tabs`), `HtmlEditor`, `MediaPicker`, formularios de auth y guardas. Pruebas a11y con `vitest-axe`.
- **Integración API:** flujo de cambio de contraseña con `mustChangePassword`, permisos y auditoría.
- **E2E (Playwright):** redirección de `/gestion` a `/ingresar`, render de login, navegación pública intacta y, si hay credenciales de bootstrap, flujo login → MFA → dashboard. Los datos de bootstrap se documentan en la validación.
- **Comandos:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:a11y`, `pnpm openapi:check`, `pnpm test:e2e`.

---

## 7. Orden de Implementación (Checklist Atómico)

### Fase 0 — Preparación
- [ ] Crear `lib/auth/client.ts`, `lib/auth/redirects.ts` y ajustar guardas.
- [ ] Crear primitivas `Table`, `Dialog`, `ConfirmDialog`, `Tabs` y exportarlas.
- [ ] Crear `features/admin/client.ts`, `features/admin/permissions.ts`, `lib/api/admin.ts`.
- [ ] Implementar ajustes de API de la sección 3 con pruebas.
- [ ] Regenerar OpenAPI.

### T5.1
- [ ] Páginas de ingreso, recuperación, restablecimiento, MFA y cambio obligatorio.
- [ ] `AdminShell`, sidebar, header, navegación y breadcrumbs.
- [ ] Dashboard.
- [ ] Validación y `T5.1-validacion.md`.

### T5.2 — T5.10
- [ ] Implementar en orden, con validación por tarea.
- [ ] Documentar cada `T5.x-validacion.md`.

### Cierre
- [ ] `pnpm validate` o el subconjunto aplicable.
- [ ] Actualizar `TASKS.md` (Spec/Plan/Estado) y `fase-5-validacion.md`.

---

## 8. Riesgos y Mitigaciones

| Riesgo | Mitigación |
| :--- | :--- |
| No existe estado borrador real | “Retirar de publicación” usa borrado lógico; documentado. |
| Solo rol `admin` | Navegación por permisos; pruebas de permisos con roles de prueba en backend. |
| Falta de endpoints de restore/update | Se agregan de forma aditiva y con pruebas. |
| Asignación PQRSD sin candidatos | Nuevo endpoint `assignees`. |
| `mustChangePassword` persistente | Limpieza en cambio de contraseña + prueba de integración. |
| HTML sin sanitización fuerte | Se apoya en contratos y render del portal; se documenta como deuda. |
| Crecimiento del alcance | Cada tarea tiene validación y criterios cerrados. |

---

## 9. Verificación

### 9.1 Documentación
- [ ] Spec y plan enlazados desde `TASKS.md`.
- [ ] `T5.x-validacion.md` por tarea con evidencia de comandos y capturas cuando aplique.

### 9.2 Implementación
- [ ] `pnpm lint`
- [ ] `pnpm typecheck`
- [ ] `pnpm test`
- [ ] `pnpm test:a11y`
- [ ] `pnpm openapi:check`
- [ ] `pnpm test:e2e`

### 9.3 Evidencia
- [ ] Registrar en `TASKS.md` el estado “Hecha” por tarea.
- [ ] Documento `fase-5-validacion.md` al cierre.

---

## 10. Dudas Abiertas

- [ ] Confirmar si se acepta “Retirar de publicación” como borrado lógico o si se requiere un estado borrador con migración.
- [ ] Confirmar si la sanitización fuerte de HTML es requisito de aceptación o deuda posterior.
- [ ] Confirmar si se crearán roles operativos en producción para PQRSD (hoy solo `admin`).
