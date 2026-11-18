---
description: Genera un plan de implementación técnica a partir de una especificación en .specs/ o en Sitio Web.md.
agent: build
---

Usa la skill `plan-generator` para crear o actualizar un plan de implementación técnica.

Contexto:
- Constitución técnica: `.specs/constitution.md`.
- Especificación funcional: `$ARGUMENTS`.
- Si no se indica una especificación, usa `Sitio Web.md`.
- El plan debe guardarse en `.specs/[modulo]/NNN-[feature].plan.md`.
- Si el plan ya existe, actualízalo en lugar de crear un archivo duplicado.

Instrucciones:
1. Carga la skill `plan-generator`.
2. Lee la constitución y la especificación indicada.
3. Revisa el estado actual del repositorio para identificar qué existe y qué debe crearse.
4. Genera el plan con arquitectura técnica, contratos de datos, estrategia de componentes, matriz de trazabilidad y checklist atómico de tareas.
5. Mantén la trazabilidad con los requisitos funcionales de la especificación.
6. No implementes código de la funcionalidad; solo crea o actualiza el plan.
7. Al terminar, informa la ruta del plan generado y los supuestos o decisiones pendientes.
