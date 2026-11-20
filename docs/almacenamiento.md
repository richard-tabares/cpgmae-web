# Almacenamiento de uploads

Documento de referencia para el almacenamiento de documentos, imágenes y medios del portal. Complementa la constitución técnica y la spec T1.8.

## 1. Propósito

Los archivos que cargue el administrador se guardan fuera de PostgreSQL y fuera del directorio público del frontend. La API es dueña del almacenamiento y T3.3 implementa la carga, validación, checksum, miniaturas y descargas. T1.8 solo prepara la ruta raíz, los permisos y la exclusión de Git.

## 2. Desarrollo

En development y test, `UPLOAD_DIR` usa `./var/uploads` por defecto. La ruta relativa se resuelve contra la raíz del repositorio, no contra el directorio de trabajo de `apps/api`.

```bash
pnpm storage:init
```

El comando:

- Carga `.env` si existe.
- Crea `var/uploads` si falta.
- Ajusta la carpeta local a `0750`.
- Informa la ruta absoluta resultante.
- Es idempotente.

La carpeta `var/uploads` conserva `.gitkeep`; su contenido real está ignorado en Git. La API también crea y valida la carpeta al arrancar, y falla con un mensaje accionable si la ruta es inválida o no escribible.

## 3. Producción

- `UPLOAD_DIR` es obligatorio y debe ser una ruta absoluta al volumen persistente provisto por la entidad.
- T8.1 montará el volumen en la API y en el worker con la misma ruta.
- Las rutas externas existentes conservan los permisos definidos por la entidad.
- La API valida que la carpeta sea un directorio y que el proceso pueda escribir y atravesarla.
- El respaldo, la rotación y el tamaño del volumen son responsabilidad de la entidad.
- Los archivos no se sirven directamente desde Next.js ni desde `apps/web/public`.

## 4. Estructura interna

T1.8 solo prepara la raíz de `UPLOAD_DIR`. T3.3 definirá las subcarpetas para documentos, imágenes, temporales y organización por fecha. Cualquier subcarpeta debe vivir dentro de `UPLOAD_DIR`.

## 5. Reglas de seguridad

- Los binarios no se almacenan en PostgreSQL.
- La ruta no puede estar dentro de `apps/web/public` ni de `web-legacy`.
- La ruta no puede ser la raíz del repositorio ni la raíz del sistema de archivos.
- La creación usa modo `0750`.
- No se incluyen secretos, credenciales ni archivos de usuarios en el repositorio.
- Las descargas controladas y la autorización pertenecen a T3.3.

## 6. Verificación

| Comando                                       | Uso                                           |
| :-------------------------------------------- | :-------------------------------------------- |
| `pnpm storage:init`                           | Crea y valida la carpeta local.               |
| `stat -c '%a' var/uploads`                    | Confirma permisos `750`.                      |
| `git check-ignore -v var/uploads/ejemplo.txt` | Confirma que el contenido real está ignorado. |
| `git check-ignore -v var/uploads/.gitkeep`    | Confirma que `.gitkeep` no está ignorado.     |
| `pnpm typecheck`                              | Valida tipos del helper y del entorno.        |
| `pnpm test`                                   | Ejecuta las pruebas de almacenamiento.        |
| `pnpm build`                                  | Compila la API con la nueva configuración.    |
| `pnpm validate`                               | Ejecuta la validación completa del workspace. |

## 7. Relación con otras tareas

| Tarea | Responsabilidad                                                                   |
| :---- | :-------------------------------------------------------------------------------- |
| T1.8  | `UPLOAD_DIR`, carpeta local, permisos, `.gitignore` y validación de arranque.     |
| T3.3  | Multer, MIME, extensión, tamaño, firma binaria, checksum, miniaturas y descargas. |
| T8.1  | Volumen persistente de producción montado en API y worker.                        |
| T8.2  | Variables, healthchecks y documentación de despliegue.                            |
