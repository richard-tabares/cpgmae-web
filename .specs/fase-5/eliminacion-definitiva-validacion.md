# Validación — Eliminación definitiva de contenido retirado

**Fecha:** 15/12/2026

## 1. Alcance

Se mantiene el retiro como borrado lógico con restauración y se agrega una acción separada **Eliminar definitivamente** para contenido raíz previamente retirado:

- Páginas, noticias, documentos, medios, menús, redirecciones, eventos, FAQ, galerías, normas, contratos, planes, presupuestos, informes, proyectos y datasets.

La purga:

- Requiere `system:all` en API y UI.
- Rechaza registros activos con `409`.
- Exige escribir el título, nombre o identificador visible exacto.
- Es irreversible y conserva el evento de auditoría.
- No aplica a roles, permisos, configuración ni asociaciones que ya son hard delete.

## 2. Comportamiento por recurso

- **Páginas y noticias:** elimina la fila, libera `url_registry` y retira redirecciones activas que apunten a la URL purgada. Los triggers de búsqueda eliminan `search_documents`.
- **Documentos:** elimina versiones, asociaciones de Transparencia y URL; conserva los archivos en Medios.
- **Medios:** bloquea si existe cualquier referencia; borra original y miniaturas 320/768/1280.
- **Menús:** bloquea ítems activos; los ítems retirados se eliminan por cascada.
- **Redirecciones:** elimina la fila y su entrada en `url_registry`.
- **Eventos, FAQ y galerías:** limpia búsqueda/URL y asociaciones; galerías eliminan ítems por cascada.
- **Normas:** bloquea si tiene comentarios normativos; limpia Transparencia y URL.
- **Contratos, planes, presupuestos, informes, proyectos y datasets:** eliminan hijos por cascada, limpian Transparencia/URL y conservan medios.

## 3. Endpoints

```text
DELETE /api/v1/admin/{recurso}/:id/permanent
```

La operación está documentada en OpenAPI para los 16 recursos y protegida por el middleware de permiso `system:all`.

## 4. UI

- Componente reutilizable `PermanentDeleteAction`.
- Solo aparece en filas retiradas y para usuarios con `system:all`.
- El botón final permanece deshabilitado hasta escribir el texto exacto.
- Muestra consecuencias específicas, error del servicio y refresca la vista tras completar.

## 5. Evidencia automática

```bash
pnpm openapi:generate
pnpm openapi:check
pnpm --filter @cpgmae/api lint
pnpm --filter @cpgmae/api typecheck
pnpm --filter @cpgmae/web lint
pnpm --filter @cpgmae/web typecheck
pnpm --filter @cpgmae/web test
```

Resultados:

- OpenAPI actualizado y verificado; 16 operaciones `/permanent`.
- Web: 84 archivos, 236 pruebas aprobadas.
- API focalizada: 47 pruebas aprobadas en páginas, documentos, medios, normas y menús.
- Lint y typecheck sin errores en API y web.

Pruebas añadidas:
- `apps/web/src/features/admin/permanent-delete-action.test.tsx`
- Pruebas de servicio para purga en páginas, documentos, medios, normas y menús.

## 6. Observaciones

- La suite completa de API conserva fallos previos en pruebas de autenticación con fechas fijas de noviembre de 2026, ajenos a este cambio.
- El borrado de archivos físicos ocurre después del borrado de la fila; un fallo de sistema de archivos no restaura el registro.
- Las referencias a medios incrustadas en HTML no son detectables mediante claves foráneas.
- La validación manual con PostgreSQL y portal en ejecución queda pendiente si no está disponible Docker.
