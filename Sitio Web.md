# Rediseño del sitio web CPGMAE

> Documento maestro de especificación y arquitectura.
> Entidad: Corporación Centro Provincial de Gestión Minero Agroempresarial del Alto Nordeste Antioqueño (CPGMAE).
> Versión: 1.1.
> Fecha: 17 de noviembre de 2026.
> Estado: vigente.

## Reglas de trabajo

- No crear especificaciones, planes ni documentos equivalentes sin orden explícita del usuario.
- Este documento es la fuente vigente de alcance y arquitectura.
- El despliegue, Dokploy, VPS, TLS, DNS, backups y monitoreo de infraestructura los gestiona la entidad.

## 1. Contexto

El sitio actual funciona sobre WordPress 6.9.4 con el tema CoverNews y un sistema PQR externo en PHP. La información institucional está dispersa entre los menús Institucional, Planes y Proyectos, Convenios y Transparencia, con contenido duplicado y documentos desactualizados. La última noticia publicada es de noviembre de 2021.

El rediseño debe conservar la estructura de menús acordada, consolidar la información pública en una fuente única, migrar todo el contenido existente y cumplir los estándares de la Resolución 1519 de 2020 del Ministerio de Tecnologías de la Información y las Comunicaciones.

CPGMAE es sujeto obligado de la Ley 1712 de 2014 en cuanto cumple función pública y administra recursos públicos. La aplicabilidad jurídica debe validarse con la oficina jurídica de la entidad antes del lanzamiento.

## 2. Diagnóstico del sitio actual

- Contenido desactualizado y sin gobernanza editorial.
- Menús redundantes y con información duplicada.
- Transparencia construida como una página con acordeones y enlaces a documentos antiguos.
- Documentos PDF y hojas de cálculo sin criterios de accesibilidad.
- Enlaces HTTP mezclados con HTTPS.
- PQR en un sistema PHP separado, sin integración con el portal.
- Sin buscador institucional, sin mapa del sitio y sin políticas en el pie de página.
- Enlaces de administración de WordPress y del chat expuestos en el footer.
- Página de Certificados vacía.
- Comentarios abiertos en páginas institucionales.
- Sin sección de datos abiertos integrada.

## 3. Objetivo general

Rediseñar el sitio web de CPGMAE como un portal público accesible, seguro, usable y conforme a la Resolución 1519 de 2020, con una arquitectura de información clara, contenido centralizado en Transparencia y un panel administrativo que permita sostener el cumplimiento en el tiempo.

## 4. Objetivos específicos

1. Cumplir los estándares AA de WCAG 2.1 y las directrices de accesibilidad de la Resolución 1519.
2. Consolidar la información pública obligatoria en el menú de Transparencia y acceso a la información pública.
3. Conservar los menús Institucional, Planes y Proyectos, Transparencia, Atención y Servicios, y Participa.
4. Implementar un módulo PQRSD propio con radicación, seguimiento, notificaciones y reportes.
5. Migrar todo el contenido y los documentos existentes sin eliminar información publicada.
6. Implementar un panel administrativo con publicación directa, versionado de documentos y auditoría.
7. Publicar datos abiertos y federarlos con datos.gov.co.
8. Preparar la entrega del sitio para que la entidad lo despliegue con medidas de seguridad, respaldo y continuidad.
9. Mejorar la experiencia de búsqueda, navegación y lectura en dispositivos móviles.
10. Establecer una gobernanza de contenidos con responsables, revisiones y alertas de actualización.

## 5. Alcance

### Incluye

- Rediseño completo de la interfaz pública.
- Portal responsive y accesible.
- Menús y arquitectura de información aprobados.
- Sección de Transparencia con las 10 secciones obligatorias.
- Módulo PQRSD y seguimiento en línea.
- Módulo de noticias y galería.
- Biblioteca de documentos con metadatos y versionado.
- Buscador institucional.
- Panel administrativo de contenidos.
- Migración de noticias, páginas, convenios, galerías y documentos.
- Remediación de documentos prioritarios.
- Datos abiertos y enlace a datos.gov.co.
- SEO técnico, sitemap XML, mapa del sitio HTML y redirecciones 301.
- Seguridad de la aplicación, preparación de artefactos de despliegue (Dockerfiles, variables de entorno, healthchecks y migraciones) y acompañamiento del despliegue inicial.
- Capacitación y documentación para el equipo que operará el sitio.

### No incluye

- Aplicación móvil nativa.
- Intranet o gestión documental interna.
- Módulo de certificados laborales o de retenciones. No es un requisito obligatorio de la Resolución 1519; si la entidad lo formaliza como trámite o servicio, se evalúa en una fase posterior.
- Mapa geográfico como sección del menú. Se elimina; el mapa del sitio se publica en el footer.
- Comentarios públicos en páginas institucionales.
- Pasarela de pagos.
- Chat en vivo. Se retira el enlace de administración del chat.
- Trámites no registrados formalmente por la entidad.
- Operación continua de Dokploy, VPS, DNS, TLS, backups, red privada y monitoreo de infraestructura; el desarrollo acompaña el despliegue inicial y la verificación en producción.

## 6. Stack tecnológico

### Arquitectura del repositorio

- Monorepo con pnpm workspaces y Turborepo.
- `apps/web`: frontend Next.js con App Router.
- `apps/api`: backend Node.js con Express 5.
- `packages/contracts`: esquemas Zod, DTOs y errores compartidos.
- `packages/api-client`: cliente HTTP tipado para el frontend.
- `packages/config`: configuración compartida de ESLint, TypeScript y Prettier.
- Frontend y backend se construyen y entregan por separado.

### Frontend

- Next.js con App Router y TypeScript en modo estricto.
- React.
- Tailwind CSS para el sistema de diseño.
- lucide-react para iconografía.
- Motion para animaciones sutiles y accesibles.
- Toasts propios accesibles para notificaciones.
- zustand para estado de interfaz en cliente.
- Zod para validación de formularios usando los contratos compartidos.
- Organización por features en `apps/web/src/features`.

### Backend

- Node.js con TypeScript en modo estricto.
- Express 5.
- Zod para validación de request, response y variables de entorno.
- Drizzle ORM y Drizzle Kit para acceso a datos y migraciones.
- PostgreSQL 16 o superior.
- Better Auth para autenticación, sesiones, roles y MFA.
- pg-boss para colas de correo y trabajos programados.
- Resend para correo transaccional; sin SMTP ni Nodemailer.
- pg como driver de PostgreSQL.
- helmet para cabeceras de seguridad.
- express-rate-limit para limitar intentos y solicitudes.
- multer para carga de archivos con límites de tamaño y tipo.
- Protección CSRF para mutaciones sensibles.
- pino para logs estructurados.
- Arquitectura en capas: rutas, controladores, servicios, repositorios y dominio.

### Entrega para despliegue

- Dockerfiles para `apps/web` y `apps/api`.
- Docker Compose de referencia para la API, el worker y los volúmenes de datos.
- Variables de entorno documentadas en `.env.example`.
- Healthchecks de la API y del worker.
- Ruta esperada: `/` para el frontend y `/api` para la API en el mismo dominio.
- Volumen persistente para documentos e imágenes, configurable con `UPLOAD_DIR`.
- Migraciones con Drizzle Kit y comando documentado.
- GitHub Actions para lint, typecheck, pruebas y build.
- Resend para notificaciones de PQRSD.
- El despliegue inicial se acompaña; la operación continua, backups y monitoreo de infraestructura quedan a cargo de la entidad.

### Decisiones de implementación

- No se usa shadcn/ui. Los componentes se construyen con HTML semántico, Tailwind y patrones WAI-ARIA.
- El frontend no accede a PostgreSQL ni contiene reglas de negocio.
- La API es dueña de la base de datos, la autenticación, los archivos, las colas y las reglas de negocio.
- El frontend y la API comparten contratos Zod y tipos desde `packages/contracts`.
- Las páginas públicas se generan con SSG o ISR y se invalidan al publicar.
- Los Server Components y Server Actions del frontend actúan solo como capa de presentación o BFF; no implementan lógica de negocio.
- La API se expone en el mismo dominio, bajo la ruta `/api`, para mantener cookies first-party y evitar CORS.
- Better Auth se ejecuta en la API y atiende `/api/auth/*`.
- La búsqueda usa PostgreSQL full-text search y pg_trgm; no se incorpora un motor externo en la primera versión.
- El correo se envía mediante pg-boss y un worker de la API.
- Los archivos se almacenan fuera de la base de datos, en un volumen persistente provisto por la infraestructura.
- La aplicación asume HTTPS y mismo origen. El enrutamiento `/` y `/api` y la terminación TLS los configura la entidad.

## 7. Principios rectores

1. Cumplimiento normativo desde el diseño.
2. Accesibilidad como requisito, no como ajuste posterior.
3. Fuente única de información pública.
4. Lenguaje claro y contenido útil.
5. Seguridad y privacidad por defecto.
6. Simplicidad operativa para el equipo editor.
7. Trazabilidad de cambios y conservación documental.
8. Rendimiento y bajo consumo de datos en móviles.
9. Diseño institucional sobrio, sin patrones que distraigan.
10. Medición y mejora continua.

## 8. Marco normativo y cumplimiento de la Resolución 1519 de 2020

La Resolución 1519 de 2020 define los estándares y directrices para publicar la información de la Ley 1712 de 2014 y los requisitos de accesibilidad web, seguridad digital y datos abiertos. Sus plazos de implementación ya vencieron, por lo que el nuevo sitio debe nacer conforme.

### 8.1 Accesibilidad web (Anexo 1)

- Cumplir WCAG 2.1 nivel AA en todas las páginas, componentes y contenidos.
- Aplicar los principios perceptible, operable, comprensible y robusto.
- Texto alternativo en imágenes, gráficos, íconos informativos y diagramas.
- Contraste mínimo de 4.5:1 para texto normal y 3:1 para texto grande y componentes de interfaz.
- Navegación completa por teclado, foco visible y sin trampas de teclado.
- Estructura semántica con encabezados jerárquicos, landmarks, listas y tablas con encabezados.
- Enlace para saltar al contenido principal.
- Formularios con etiquetas, instrucciones, identificación de errores y ayuda contextual.
- Contenido temporizado, carruseles y animaciones controlables; prohibido el movimiento automático sin pausa.
- Subtítulos o texto oculto en el 100% de los videos nuevos.
- Trascripciones y audiodescripción cuando aplique.
- Contenido audiovisual con Lengua de Señas Colombiana en los casos institucionales que lo requieran.
- Mapa del sitio HTML enlazado desde el footer y sitemap XML para motores de búsqueda.
- Documentos Word, Excel, PDF y PowerPoint accesibles: PDF etiquetado, OCR, orden de lectura, texto alternativo, idioma, título y tablas con encabezados.
- Revisión manual con teclado, lector de pantalla y zoom al 200% y 400%.

### 8.2 Identidad visual y articulación con GOV.CO (Anexo 2)

- Barra superior GOV.CO en todas las páginas, con el logotipo que redirige a https://www.gov.co.
- Footer con imagen del Portal Único del Estado Colombiano y la marca país Colombia.
- Nombre de la entidad y dirección con departamento y municipio.
- Enlaces a redes sociales oficiales.
- Teléfono conmutador, línea gratuita o de servicio, línea anticorrupción si existe, canales físicos y electrónicos, correo de notificaciones judiciales, enlace al mapa del sitio y enlace a las políticas.
- Teléfonos con prefijo de país +57 e indicativo nacional.
- Políticas publicadas en el footer: términos y condiciones, privacidad y tratamiento de datos personales, y derechos de autor o autorización de uso.
- Paleta institucional compatible con los lineamientos gráficos de GOV.CO y con contraste validado.

### 8.3 Menús y publicación (Anexo 2)

- Tres menús destacados como mínimo: Transparencia y acceso a la información pública, Atención y Servicios a la Ciudadanía, y Participa.
- Se permiten menús adicionales: Institucional y Planes y Proyectos.
- Publicación cronológica del más reciente al más antiguo.
- Fecha de publicación visible en cada documento, noticia y página.
- Buscador en el sitio y en Transparencia.
- Formatos descargables, sin restricciones legales, procesables por máquina y con búsqueda interna.
- Fuente única en Transparencia; los demás menús redirigen a la misma URL.
- Normativa publicada con tipo, número, fecha de expedición, fecha de publicación, epígrafe, enlace, estado de vigencia y, para proyectos, plazo y canal de comentarios.
- Publicación inmediata de la información y actualización permanente.

### 8.4 Transparencia y acceso a la información pública (Anexo 2)

El menú debe contener como mínimo las siguientes diez secciones:

1. Información de la entidad.
2. Normatividad.
3. Contratación.
4. Planeación, Presupuesto e Informes.
5. Trámites.
6. Participa.
7. Datos abiertos.
8. Información específica para grupos de interés.
9. Obligación de reporte de información específica por parte de la entidad.
10. Información tributaria en entidades territoriales locales.

La entidad no es municipio ni distrito, por lo que la sección 10 se publica con la justificación jurídica de no aplicación.

### 8.5 Atención y Servicios a la Ciudadanía y PQRSD (Anexo 2, numeral 2.4.3)

- Publicar canales de atención, horarios, sede física y agenda de citas.
- Publicar trámites, otros procedimientos administrativos y consultas de acceso a información pública aplicables.
- Formulario PQRSD con tipologías: petición, queja o reclamo, solicitud de información, denuncia, y sugerencia o propuesta.
- Sección de ayuda con ejemplos para distinguir las tipologías.
- Campos mínimos: tipo de PQRSD, nombre o razón social, posibilidad de denuncia anónima, tipo y número de documento, canal de respuesta, dirección, correo electrónico, teléfono, objeto, adjuntos y aviso de aceptación de condiciones.
- Acuse de recibo inmediato con fecha y hora; radicación dentro de las 24 horas hábiles siguientes.
- Validación accesible de campos en cliente y servidor.
- Mecanismo antispam accesible.
- Seguimiento en línea con número de radicado y código de consulta.
- Mensaje de falla del sistema con motivo y opción de reintento.
- Integración con el sistema interno de PQRSD de la entidad.
- Formulario disponible en dispositivos móviles.
- Publicación de procedimientos, plazos y mecanismos de consulta.
- Condiciones para quejas anónimas conforme a la normativa.
- Tratamiento de datos personales conforme a la Ley 1581 de 2012.

### 8.6 Participa (Anexo 2, numeral 2.4.4)

- Mecanismos de participación ciudadana.
- Rendición de cuentas.
- Consultas, foros y audiencias.
- Informes de respuesta a las solicitudes e inquietudes presentadas.
- Enlace al sistema PQRSD.

### 8.7 Noticias (Anexo 2, numeral 2.4.5)

- Sección de noticias en la página principal con las publicaciones más relevantes.
- Lenguaje claro, accesibilidad y usabilidad.
- Archivo de noticias en /noticias.
- Categorías, etiquetas, fecha, autor y documentos adjuntos.
- RSS y metadatos estructurados.

### 8.8 Datos abiertos (Anexo 4)

- Sección de datos abiertos en el portal.
- Publicación de datasets en formatos abiertos: CSV, JSON, XML, RDF, RSS u ODF.
- Licencia de uso abierta.
- Registro de activos de información.
- Índice de información clasificada y reservada.
- Esquema de publicación de información.
- Programa de gestión documental.
- Tablas de retención documental.
- Costos de reproducción de información pública.
- Federación o enlace con datos.gov.co.
- Automatización de publicaciones cuando sea viable.

### 8.9 Seguridad digital (Anexo 3)

- Sistema de gestión de seguridad de la información alineado con MSPI, ISO 27000 o NIST.
- Reporte de incidentes graves al CSIRT-Gobierno o ColCERT según corresponda.
- Controles de seguridad en todo el ciclo de vida del software.
- Autenticación, roles, privilegios y separación de funciones.
- Requisitos de seguridad al proveedor de hosting.
- Hardening de los contenedores; el hardening del host lo gestiona la entidad.
- Eliminación de credenciales y configuraciones por defecto.
- Deshabilitación de métodos HTTP peligrosos.
- Validación y sanitización de entradas, parámetros, cookies y cabeceras.
- Protección CSRF cuando aplique.
- Cookies con Secure, HttpOnly y SameSite.
- Monitoreo de archivos, vulnerabilidades, tráfico y listas negras.
- Contraseñas fuertes, MFA y renovación periódica.
- Actualización permanente de dependencias, frameworks y sistema operativo.
- Protección contra fuerza bruta con rate limiting y captcha accesible.
- Rutas administrativas ocultas y restringidas.
- Permisos de solo lectura para archivos que no deban modificarse.
- Copias de respaldo y pruebas de restauración.
- Trazas y logs de auditoría.
- HTTPS, TLS y cabeceras de seguridad: CSP, X-Content-Type-Options, X-Frame-Options, Strict-Transport-Security, Referrer-Policy y Permissions-Policy.
- Mensajes de error genéricos y accesibles.
- Protección contra XSS, SQL injection y denegación de servicio.
- Validación de formularios en cliente y servidor.
- Plan de continuidad, DRP y BCP.
- Validación y almacenamiento seguro de archivos cargados en la aplicación.
- Control de escalamiento de privilegios.
- Análisis estático de código, validadores HTML y CSS, y cumplimiento W3C.
- Control de versiones con Git e integración continua; el despliegue lo gestiona la entidad.

Los controles de infraestructura del Anexo 3 (hardening del host, TLS, backups, red privada, monitoreo y panel de Dokploy) son responsabilidad de la entidad. El desarrollo implementa los controles de aplicación, documenta los supuestos de entrega y acompaña el despliegue inicial.

### 8.10 Gestión documental y archivo (Artículo 5)

- No eliminar información publicada.
- Versionar documentos y conservar el histórico.
- Mantener metadatos de publicación, actualización y vigencia.
- Aplicar Tablas de Retención Documental.
- Garantizar conservación, migración y consulta futura.
- Publicar el Programa de Gestión Documental y los instrumentos asociados.

### 8.11 Checklist de aceptación normativa

| Requisito | Implementación | Evidencia |
| :--- | :--- | :--- |
| WCAG 2.1 AA | Sistema de diseño accesible y auditoría manual | Informe de auditoría y pruebas con lector de pantalla |
| Barra GOV.CO | Componente global en todas las rutas | Captura y prueba E2E |
| Footer GOV.CO | Componente global con datos y políticas | Captura y prueba E2E |
| Políticas del footer | Páginas de términos, privacidad y derechos de autor | URLs publicadas |
| Tres menús destacados | Menús de Transparencia, Atención y Participa | Navegación validada |
| Transparencia con 10 secciones | Rutas y colecciones por sección | Checklist de contenido |
| Fuente única | URLs canónicas y redirecciones internas | Matriz de contenidos |
| Orden cronológico y fechas | Campos de publicación y orden descendente | Pruebas de listados |
| Buscador | Búsqueda full-text y filtros | Prueba funcional |
| Formatos abiertos | Documentos con formatos permitidos y metadatos | Inventario documental |
| Normatividad | Módulo con metadatos y estado de vigencia | Listado de normas |
| Contratación y convenios | Módulo y enlaces a SECOP I y II | Páginas publicadas |
| Planeación y presupuesto | Módulo de planes, presupuesto e informes | Páginas publicadas |
| PQRSD | Formulario, acuse, radicación y seguimiento | Prueba fin a fin |
| Participa | Mecanismos e informes | Páginas publicadas |
| Noticias en la home | Bloque de noticias | Página principal |
| Datos abiertos | Sección y enlace a datos.gov.co | Página y datasets |
| Grupos de interés | Páginas para niñez y mujeres | Páginas publicadas |
| Información tributaria | Justificación de no aplicación | Página publicada |
| Documentos accesibles | Proceso de remediación y checklist | Informe de documentos |
| Mapa del sitio | Página HTML y sitemap XML | URLs publicadas |
| Seguridad | Cabeceras, logs y controles de aplicación; TLS, backups y monitoreo a cargo de la entidad | Informe técnico |
| Archivo y retención | Versionado y no eliminación | Política y pruebas |
| Lenguaje claro | Guía editorial y revisión | Muestras de contenido |

## 9. Arquitectura de información y menús

### 9.1 Menú principal

1. Institucional.
2. Planes y Proyectos.
3. Transparencia.
4. Atención y Servicios.
5. Participa.

El logotipo funciona como enlace a Inicio. Noticias se enlaza desde la página principal y el footer.

### 9.2 Árbol de navegación

```text
Inicio (/)
Institucional
  Quiénes Somos
  Misión y Visión
  Objetivos específicos
  Estructura Orgánica (enlace canónico a Transparencia)
  MIPG
  Galería
    Publicaciones
      Cartillas
      Presentaciones
      Plegables
    Fotografías
      Álbumes por convenio, feria, foro y taller
Planes y Proyectos
  Planes de Acción
  Presupuesto
  Informes de Gestión
  Nuestros Proyectos
  Informes de Rendición de Cuentas
Transparencia
  1. Información de la entidad
     Misión, visión, funciones y deberes
     Estructura orgánica y organigrama
     Mapas y cartas descriptivas de procesos
     Directorio institucional
     Directorio de servidores públicos y contratistas
     Servicio al público, normas, formularios y protocolos
     Procedimientos para la toma de decisiones
     Decisiones y políticas que afectan al público
     Mecanismos de supervisión y vigilancia
     Mecanismo PQRSD
     Calendario de actividades
  2. Normatividad
     Normas
     Proyectos de norma para comentarios
     Enlace a SUIN-Juriscol
     Buscador de normas
  3. Contratación
     Plan Anual de Adquisiciones
     Información contractual y enlaces a SECOP I y II
     Ejecución de contratos
     Manual de contratación
     Cuantías de contratación
     Formatos y pliegos tipo
     Convenios 2007-2014
     Convenios 2015-2018
  4. Planeación, Presupuesto e Informes
     Presupuesto general y ejecución presupuestal
     Planes de acción
     Proyectos de inversión
     Informes de gestión, evaluación y auditoría
     Informes de control interno
     Plan Anticorrupción y de Atención al Ciudadano
     Informes de rendición de cuentas
     Informes de empalme
     Defensa jurídica
     Informes trimestrales de PQRSD y acceso a la información
  5. Trámites
     Trámites aplicables y estado
     Enlace al SUIT y al Portal Único del Estado
  6. Participa
     Enlace a la sección Participa
  7. Datos abiertos
     Instrumentos de gestión de información
     Registro de Activos de Información
     Índice de Información Clasificada y Reservada
     Esquema de Publicación de Información
     Programa de Gestión Documental
     Tablas de Retención Documental
     Costos de reproducción
     Datasets y enlace a datos.gov.co
  8. Información específica para grupos de interés
     Niños, niñas y adolescentes
     Mujeres
     Otros grupos caracterizados
  9. Obligación de reporte de información específica
  10. Información tributaria
     Justificación de no aplicación
Atención y Servicios
  Atención al Ciudadano
  Canales de atención
  PQRSD
  Seguimiento PQRSD
  Agenda de citas
  Preguntas frecuentes
  Portafolio de Servicios
  Trámites y servicios aplicables
Participa
  Rendición de cuentas
  PQRSD
  Mecanismos de participación
  Consultas y foros
  Informes de participación
Noticias (/noticias)
  Detalle de noticia
  Categorías
  RSS
Mapa del sitio (/mapa-del-sitio)
Políticas
  Términos y condiciones
  Privacidad y tratamiento de datos
  Derechos de autor
  Accesibilidad
```

### 9.3 Regla de fuente única

- La información obligatoria se aloja en Transparencia.
- Institucional y Planes y Proyectos son accesos directos a las URLs canónicas de Transparencia.
- Convenios se elimina como menú principal y su contenido se publica en Transparencia > Contratación.
- Galería se conserva dentro de Institucional.
- El mapa geográfico se elimina.
- Certificados se omite.
- No se duplica contenido entre menús. Cada registro tiene una única URL canónica y un identificador de sección.
- El nombre oficial “Atención y Servicios a la Ciudadanía” se usa en el título de la sección y en el `aria-label`; la etiqueta visible puede abreviarse como “Atención y Servicios”.
- El nombre oficial “Transparencia y acceso a la información pública” se usa en el título de la sección y en el `aria-label`; la etiqueta visible puede abreviarse como “Transparencia”.

### 9.4 Página principal

- Barra superior GOV.CO.
- Encabezado con logo, nombre de la entidad, buscador y menú principal.
- Acceso destacado a PQRSD.
- Mensaje institucional y accesos rápidos: Transparencia, PQRSD, Datos abiertos, Rendición de cuentas, Portafolio, Canales de atención.
- Últimas noticias.
- Proyectos y convenios destacados.
- Servicios y trámites aplicables.
- Datos abiertos destacados.
- Calendario de actividades.
- Footer completo.
- Sin carrusel automático ni ticker de noticias.

### 9.5 Footer

- Logo GOV.CO y marca Colombia.
- Nombre de la entidad.
- Dirección: Carrera 48 # 49-35, primer piso, código postal 052810, Segovia, Antioquia.
- Teléfonos: +57 (4) 831 4787 y +57 300 847 9922.
- Correo de contacto: contactenos@centroprovincialnordeste.com.co.
- Correo de notificaciones judiciales: notificacionjudicial@centroprovincialnordeste.com.co.
- Horario de atención.
- Redes sociales oficiales.
- Línea anticorrupción o línea gratuita, si existe.
- Enlaces: mapa del sitio, términos y condiciones, privacidad, derechos de autor, accesibilidad, PQRSD, Transparencia, Datos abiertos, GOV.CO.
- Copyright.

## 10. Funciones y requisitos funcionales

| ID | Requisito | Prioridad |
| :--- | :--- | :--- |
| RF-01 | Navegación principal y menús desplegables accesibles | Alta |
| RF-02 | Página principal con noticias, accesos rápidos y destacados | Alta |
| RF-03 | Transparencia con las 10 secciones obligatorias | Alta |
| RF-04 | Buscador institucional con filtros por tipo, sección, fecha y categoría | Alta |
| RF-05 | Módulo de normatividad con metadatos y estado de vigencia | Alta |
| RF-06 | Módulo de contratación y convenios con enlaces a SECOP | Alta |
| RF-07 | Módulo de planeación, presupuesto e informes | Alta |
| RF-08 | Biblioteca de documentos con metadatos, versiones y descargas | Alta |
| RF-09 | Módulo de noticias con categorías, etiquetas y RSS | Alta |
| RF-10 | Galería de publicaciones y álbumes fotográficos | Media |
| RF-11 | Formulario PQRSD con validación, acuse y adjuntos | Alta |
| RF-12 | Seguimiento de PQRSD con radicado y código de consulta | Alta |
| RF-13 | Mecanismos de participación y rendición de cuentas | Alta |
| RF-14 | Datos abiertos y enlace a datos.gov.co | Alta |
| RF-15 | Panel administrativo de contenidos | Alta |
| RF-16 | Roles, permisos, MFA y auditoría | Alta |
| RF-17 | Migración de contenido y redirecciones 301 | Alta |
| RF-18 | SEO técnico, sitemap XML, RSS y JSON-LD | Media |
| RF-19 | Accesibilidad WCAG 2.1 AA y documentos accesibles | Alta |
| RF-20 | Seguridad, cabeceras, rate limiting y logs | Alta |
| RF-21 | Preparación para despliegue: contenedores, variables, healthchecks y migraciones | Alta |
| RF-22 | Configuración de footer, contacto, políticas y redes | Media |
| RF-23 | Reportes de cumplimiento y vencimientos | Media |
| RF-24 | Agenda de citas y canales de atención | Media |
| RF-25 | Notificaciones por correo para PQRSD y alertas internas | Alta |

## 11. Secciones y páginas

### 11.1 Públicas

- Inicio.
- Institucional: Quiénes Somos, Misión y Visión, Objetivos específicos, Estructura Orgánica, MIPG.
- Galería: publicaciones y fotografías.
- Planes y Proyectos: planes de acción, presupuesto, informes de gestión, proyectos y rendición de cuentas.
- Transparencia: las 10 secciones y sus subsecciones.
- Atención y Servicios: atención al ciudadano, canales, PQRSD, seguimiento, citas, preguntas frecuentes, portafolio y trámites.
- Participa: rendición de cuentas, mecanismos, consultas, foros e informes.
- Noticias: listado, detalle, categorías y RSS.
- Datos abiertos.
- Mapa del sitio.
- Políticas: términos, privacidad, derechos de autor y accesibilidad.
- Búsqueda.
- Páginas de error 404 y 500.

### 11.2 Administrativas

- Inicio del panel.
- Contenidos.
- Noticias.
- Documentos.
- Medios.
- Galerías.
- Menús.
- Normatividad.
- Contratación y convenios.
- Planeación y presupuesto.
- Proyectos.
- Datos abiertos.
- PQRSD.
- Participación.
- Usuarios y roles.
- Auditoría.
- Configuración.
- Redirecciones.
- Reportes de cumplimiento.

## 12. Panel administrativo de contenidos

### 12.1 Módulos

El panel administrativo es una aplicación frontend dentro de `apps/web` y consume la API de `apps/api`. La autorización real se valida en la API; el panel solo oculta acciones no permitidas.

- Dashboard con indicadores de cumplimiento, documentos faltantes, PQRSD por vencer y enlaces rotos.
- Gestión de páginas con publicación directa y borrado lógico.
- Gestión de noticias con programación, categorías, etiquetas y adjuntos.
- Gestión de documentos con metadatos, sección canónica, versionado y checklist de accesibilidad.
- Biblioteca de medios con texto alternativo obligatorio, pie de foto y crédito.
- Gestión de galerías y álbumes.
- Gestión de menús con URLs canónicas y validación de duplicidad.
- Gestión de normatividad con tipo, número, fechas, epígrafe, estado y enlace.
- Gestión de contratación, convenios, proyectos, planes e informes.
- Gestión de datos abiertos y datasets.
- Bandeja PQRSD.
- Gestión de mecanismos de participación.
- Usuarios, roles y permisos.
- Auditoría de cambios.
- Configuración de contacto, redes, footer y políticas.
- Redirecciones.
- Reportes.

### 12.2 Publicación de contenido

1. El administrador crea el contenido.
2. El administrador lo publica directamente.
3. Toda actualización conserva el registro mediante borrado lógico.
4. No existe flujo de revisión por aprobación ni estados editoriales.

### 12.3 Roles

- Administrador único con permiso global `system:all`.
- No se crean roles adicionales por ahora.

### 12.4 Validaciones del panel

- Texto alternativo obligatorio en imágenes.
- Título y descripción obligatorios en documentos.
- Sección de Transparencia obligatoria para documentos públicos.
- Fecha de publicación obligatoria.
- Verificación de PDF accesible antes de publicar.
- Advertencia si un documento supera el tamaño recomendado.
- Advertencia si un enlace es HTTP.
- Advertencia si falta la fuente o el autor.
- Bloqueo de publicación si el contenido obligatorio de una sección está incompleto.

### 12.5 Dashboard de cumplimiento

- Estado de las 10 secciones de Transparencia.
- Requisitos sin evidencia.
- Documentos próximos a vencer o desactualizados.
- PQRSD fuera de plazo.
- Enlaces rotos.
- Documentos sin metadatos o sin accesibilidad.
- Publicaciones recientes.
- Alertas de mantenimiento.

## 13. Modelo de datos

La base de datos es propiedad exclusiva de `apps/api`. El frontend no tiene credenciales de PostgreSQL ni acceso directo a las tablas. Las migraciones se ejecutan desde la API con Drizzle Kit.

### 13.1 Autenticación y seguridad

- `users`: usuarios administrativos.
- `sessions`: sesiones de Better Auth.
- `accounts`: credenciales y proveedores.
- `roles`: roles del sistema.
- `permissions`: permisos atómicos.
- `user_roles`: asignación de roles.
- `audit_log`: eventos de seguridad y cambios.
- `login_attempts`: intentos de acceso y rate limiting.

### 13.2 Contenido

- `pages`: páginas institucionales y de transparencia.
- `news`: noticias.
- `news_categories`: categorías.
- `news_tags`: etiquetas.
- `media`: imágenes y archivos multimedia.
- `documents`: documentos públicos.
- `document_versions`: versiones de documentos.
- `galleries`: álbumes.
- `gallery_items`: elementos de álbumes.
- `menus`: menús.
- `menu_items`: elementos de menú.
- `redirects`: redirecciones 301.
- `settings`: configuración global.
- `events`: calendario de actividades.
- `faqs`: preguntas frecuentes.

### 13.3 Información misional

- `norms`: normatividad.
- `norm_comments`: proyectos normativos y comentarios.
- `contracts`: contratos y convenios.
- `contract_documents`: documentos contractuales.
- `projects`: proyectos.
- `plans`: planes de acción.
- `reports`: informes de gestión y rendición de cuentas.
- `budgets`: presupuesto y ejecución.
- `transparency_sections`: catálogo de las 10 secciones.
- `transparency_items`: relación entre contenidos y secciones.
- `datasets`: datos abiertos.
- `dataset_resources`: archivos y enlaces de datasets.

### 13.4 PQRSD

- `pqrsd_requests`: solicitudes.
- `pqrsd_messages`: conversación y respuestas.
- `pqrsd_attachments`: adjuntos.
- `pqrsd_status_history`: cambios de estado.
- `pqrsd_assignments`: asignaciones a responsables.
- `pqrsd_reports`: reportes trimestrales.

### 13.5 Reglas de datos

- Toda tabla de contenido y auxiliar tiene `created_at`, `updated_at` y `deleted_at`.
- No se eliminan físicamente documentos ni noticias publicadas; se marca el borrado lógico.
- Las URLs canónicas son únicas a nivel global entre tipos de contenido y redirecciones.
- Los documentos tienen checksum para detectar duplicados.
- Los datos personales de PQRSD se almacenan con acceso restringido.
- Los logs de auditoría son inmutables.
- Las migraciones se versionan con Drizzle Kit.

## 14. Arquitectura técnica

### 14.1 Estructura del monorepo

```text
cpgmae/
  apps/
    web/
      src/app/(public)/
      src/app/(admin)/gestion/
      src/app/bff/revalidate/route.ts
      src/features/
      src/components/
      src/lib/
      Dockerfile
    api/
      src/app.ts
      src/server.ts
      src/container.ts
      src/config/
      src/core/
        errors/
        http/
        security/
        validation/
      src/db/
        client.ts
        schema/
        migrations/
      src/modules/
        auth/
        users/
        content/
        transparency/
        documents/
        news/
        pqrsd/
        search/
        admin/
      src/jobs/
      src/middleware/
      Dockerfile
      docker-compose.yml
  packages/
    contracts/
      src/common/
      src/auth/
      src/content/
      src/transparency/
      src/pqrsd/
    api-client/
      src/client.ts
      src/endpoints/
    config/
  pnpm-workspace.yaml
  turbo.json
  package.json
```

### 14.2 Frontend por features

- `apps/web/src/features/[dominio]/components`.
- `apps/web/src/features/[dominio]/hooks`.
- `apps/web/src/features/[dominio]/api` usando `packages/api-client`.
- `apps/web/src/components/ui` para componentes compartidos.
- `apps/web/src/lib/auth` para sesión y guardas de rutas.
- `apps/web/src/lib/api` para configuración del cliente y URL interna.
- No existe `src/db` ni Drizzle en el frontend.
- No se crean rutas Next.js bajo `/api`; esa ruta pertenece al backend.
- La API invoca `/bff/revalidate` en el frontend cuando publica o actualiza contenido.

### 14.3 Backend en capas

Cada módulo de `apps/api/src/modules` se organiza así:

- `[modulo].routes.ts`: define el Router de Express y los middlewares.
- `[modulo].controller.ts`: adapta HTTP, valida y delega en el servicio.
- `[modulo].service.ts`: casos de uso y reglas de negocio.
- `[modulo].repository.ts`: acceso a datos con Drizzle.
- `[modulo].schemas.ts`: esquemas Zod de request y response.
- `[modulo].mapper.ts`: conversión entre entidades y DTOs.
- `[modulo].errors.ts`: errores de dominio.

Capas:

1. Interface: rutas, controladores, middlewares y validación.
2. Application: servicios y casos de uso.
3. Domain: tipos, errores e interfaces de repositorio.
4. Infrastructure: Drizzle, almacenamiento, correo y pg-boss.

La inyección de dependencias se resuelve manualmente en `src/container.ts`. Los controladores no acceden a Drizzle y los repositorios no contienen reglas de negocio.

### 14.4 Flujo de datos y autenticación

- El contrato de entrega asume que `dominio.com/` se enruta al frontend y `dominio.com/api` al backend.
- La API se monta internamente en `/api`; no se hace strip path.
- Better Auth se ejecuta en la API y atiende `/api/auth/*`.
- La cookie de sesión es first-party: Secure, HttpOnly, SameSite=Lax y path `/`.
- El navegador consume `/api`; los Server Components usan la URL interna del servicio `api` o la URL pública como respaldo.
- El panel `/gestion` valida sesión en servidor, pero la API valida rol y permisos en cada endpoint.
- Las mutaciones usan Server Actions o `packages/api-client`; el frontend no implementa reglas de negocio.
- Los endpoints se versionan en `/api/v1`; Better Auth y salud quedan fuera del versionado.
- La API publica OpenAPI para documentar los contratos.

### 14.5 API y contratos compartidos

- `packages/contracts` contiene esquemas Zod, DTOs, enums, códigos de error y tipos de paginación.
- `packages/api-client` contiene el cliente tipado, el manejo de errores y la configuración de credenciales.
- La API valida request y response con los mismos esquemas que usa el frontend.
- Formato de error uniforme: código, mensaje, detalles y requestId.
- Paginación uniforme: página, tamaño, total y cursor cuando aplique.
- Fechas en ISO 8601 y zona horaria de Colombia en la presentación.
- OpenAPI se genera desde los esquemas o desde anotaciones de las rutas.

### 14.6 Búsqueda

- `tsvector` para contenido en español.
- `pg_trgm` para coincidencias aproximadas.
- Índices por tipo de contenido, sección, fecha y categoría.
- Resultados agrupados por noticias, páginas, documentos, normas, convenios y proyectos.
- Filtros accesibles y URL compartible.
- Endpoint `/api/v1/search` con paginación y facetas.

### 14.7 Archivos

- Validación de MIME, extensión, tamaño y firma binaria.
- Almacenamiento en volumen persistente provisto por la infraestructura, configurable con `UPLOAD_DIR`.
- Nombres de archivo seguros y checksum.
- Miniaturas de imágenes con Sharp.
- Descarga con cabeceras de caché y control de acceso.
- Documentos con página de detalle y metadatos.
- El respaldo y la rotación del volumen son responsabilidad de la entidad.

### 14.8 Correo y jobs

- Resend para correo transaccional.
- pg-boss sobre PostgreSQL para cola, reintentos y programación.
- Worker separado con la misma imagen de la API.
- Notificaciones de acuse, radicación, respuesta y alertas internas.
- Plantillas accesibles en texto y HTML.
- Registro de envíos y alertas por fallos reiterados.

### 14.9 Observabilidad

- Logs estructurados con pino.
- Request ID por solicitud.
- Healthchecks de API y worker.
- Métricas básicas de errores disponibles para la infraestructura.
- El monitoreo de disponibilidad, TLS y backups lo gestiona la entidad.

### 14.10 Contrato de entrega para despliegue

| Artefacto | Contenido |
| :--- | :--- |
| `apps/web/Dockerfile` | Build standalone de Next.js. |
| `apps/api/Dockerfile` | API Express, migraciones y worker. |
| `apps/api/docker-compose.yml` | API, worker y volúmenes de referencia. |
| `.env.example` | Variables de entorno de API y web, sin secretos. |
| `README.md` | Comandos de build, migración, healthchecks y arranque local. |

- Rutas esperadas: `/` para el frontend y `/api` para la API en el mismo dominio.
- La API escucha en el puerto definido por `PORT`.
- Los uploads se montan en `UPLOAD_DIR`.
- Los healthchecks se publican en `/api/health` para la API y en la ruta que defina el frontend.
- Las migraciones se ejecutan con el comando documentado antes de iniciar la API.
- El desarrollo acompaña la configuración inicial de Dokploy, TLS y DNS; la operación continua, backups, red privada y monitoreo quedan a cargo de la entidad.
- No se incluyen credenciales ni configuración de infraestructura en el repositorio.

### 14.11 Separación de responsabilidades

| Componente | Responsabilidad | No debe hacer |
| :--- | :--- | :--- |
| `apps/web` | Interfaz pública, panel administrativo, accesibilidad, SEO, BFF de revalidación | Acceder a PostgreSQL, implementar reglas de negocio o emitir autorizaciones |
| `apps/api` | Reglas de negocio, acceso a datos, autenticación, archivos, correo y jobs | Renderizar HTML del portal o contener componentes de interfaz |
| `packages/contracts` | Esquemas Zod, DTOs, enums y errores compartidos | Contener lógica de negocio o acceso a datos |
| `packages/api-client` | Cliente HTTP tipado y normalización de errores | Implementar reglas de negocio o validaciones de dominio |
| Infraestructura de la entidad | Dokploy, TLS, DNS, backups, red privada y monitoreo | Sustituir la autorización o la lógica de la aplicación |

## 15. Diseño, accesibilidad y contenido

### 15.1 Dirección visual

- Institucional, sobria y contemporánea.
- Base neutra con acento institucional extraído del logo y validado por contraste.
- Barra GOV.CO con su azul oficial.
- Tipografía sans serif accesible, autoalojada con next/font.
- Espaciado generoso, jerarquía clara y lectura cómoda.
- Tarjetas de contenido con fecha, tipo y metadatos.
- Sin gradientes decorativos, parallax ni animaciones llamativas.

### 15.2 Componentes

- Botones, enlaces, campos, selects, checkboxes, radios y áreas de texto.
- Alertas, banners, badges, breadcrumbs, paginación y tabs.
- Acordeones y menús desplegables accesibles.
- Tablas con encabezados y captions.
- Diálogos nativos accesibles.
- Toasts propios accesibles y región aria-live.
- Tarjetas de noticias, documentos, proyectos y datasets.
- Estados vacíos, de carga y de error.

### 15.3 Movimiento

- Motion solo para transiciones sutiles.
- Respetar `prefers-reduced-motion`.
- Sin contenido que parpadee o se mueva automáticamente.
- Sin carruseles automáticos.

### 15.4 Contenido

- Lenguaje claro y directo.
- Títulos descriptivos.
- Fechas en formato legible.
- Metadatos de documentos.
- Guía editorial y glosario.
- Revisión de enlaces y ortografía.
- Formatos accesibles.

## 16. Seguridad y privacidad

- HTTPS obligatorio; la entidad configura TLS y HSTS en la infraestructura.
- CSP con nonce en el frontend y cabeceras de seguridad en la API.
- Cookies de sesión Secure, HttpOnly, SameSite=Lax y path `/`.
- Better Auth en la API con MFA para administradores.
- RBAC y mínimo privilegio; autorización en cada endpoint.
- Rate limiting en login, búsqueda, PQRSD y API con express-rate-limit.
- CSRF en mutaciones sensibles; validación de origen y token.
- Validación Zod en frontend y backend con contratos compartidos.
- Consultas parametrizadas con Drizzle en la API.
- Sanitización de contenido enriquecido antes de almacenarlo y al renderizarlo.
- Validación de archivos antes de publicarlos.
- Logs de auditoría inmutables en la API.
- Datos personales de PQRSD con acceso restringido.
- Consentimiento informado y política de privacidad.
- Cookies no esenciales solo con consentimiento.
- Análisis de dependencias, contenedores e imágenes.
- SAST, DAST y revisión de cabeceras antes del lanzamiento.
- Mensajes de error genéricos con requestId; sin trazas internas en producción.
- Rutas administrativas ocultas y restringidas por rol e IP cuando sea posible.
- Secretos por variables de entorno; nunca en el repositorio.
- La API y la base de datos se despliegan en una red privada definida por la entidad.
- El hardening del host, los backups, la red privada y el monitoreo los gestiona la entidad.

## 17. Migración de contenido

1. Inventario de URLs, páginas, noticias, medios y documentos.
2. Extracción mediante WP REST API y crawl del sitio actual.
3. Clasificación por sección canónica de Transparencia.
4. Limpieza de contenido duplicado y enlaces obsoletos.
5. Migración de noticias, páginas, convenios, galerías y documentos.
6. Remediación de documentos prioritarios: OCR, PDF etiquetado, tablas accesibles y texto alternativo.
7. Creación de redirecciones 301.
8. Validación de enlaces, fechas y metadatos.
9. Migración del histórico PQRSD si existe exportación; en caso contrario, conservación del sistema anterior como archivo de consulta.
10. Aprobación de contenido por los responsables de cada sección.

Los scripts de migración viven en `apps/api/scripts`, se entregan documentados y no se incluyen en el bundle del frontend. La entidad define el entorno de ejecución y el respaldo previo.

## 18. Fases y cronograma

| Fase | Estado | Entregables |
| :--- | :--- | :--- |
| 0. Preparación | Completada | Inventario, diagnóstico, alcance e identidad visual |
| 1. Entorno y fundaciones | En curso | Monorepo, contratos, diseño, PostgreSQL, pruebas, dependencias y bootstrap técnico |
| 2. Base de datos | Pendiente | Esquema completo, migraciones, índices, catálogos y seeds |
| 3. API / Backend | Pendiente | Endpoints de negocio, archivos, búsqueda, PQRSD, jobs, seguridad y OpenAPI |
| 4. Portal público | Pendiente | Frontend por features, menús, Transparencia, búsqueda, noticias y PQRSD |
| 5. Panel administrativo | Pendiente | CMS, medios, módulos misionales, usuarios, PQRSD y reportes |
| 6. Migración | Pendiente | Extracción, importación, remediación documental, redirecciones y corte |
| 7. QA y cumplimiento | Pendiente | Accesibilidad, seguridad, rendimiento y checklist de la Resolución 1519 |
| 8. Despliegue y entrega | Pendiente | Dockerfiles, variables, runbook, despliegue inicial, verificación y capacitación |

La secuencia y el detalle operativo están en `TASKS.md`. La duración se estima al cerrar cada fase.

## 19. Criterios de aceptación

- El sitio cumple WCAG 2.1 AA y no presenta hallazgos críticos o graves en la auditoría.
- Las 10 secciones de Transparencia están publicadas, completas y con fuente única.
- La barra GOV.CO y el footer cumplen los requisitos de la Resolución 1519.
- El formulario PQRSD permite radicar, acusar, notificar y hacer seguimiento.
- Todos los documentos obligatorios tienen metadatos y versión accesible.
- El buscador encuentra páginas, noticias, documentos, normas y proyectos.
- Las URLs antiguas redirigen con 301 y no hay enlaces públicos rotos.
- El sitio funciona en móvil, tablet y escritorio.
- Las cabeceras de seguridad de la aplicación están configuradas; HTTPS lo configura la entidad.
- Los artefactos de entrega (Dockerfiles, variables de entorno, healthchecks y migraciones) están listos y documentados.
- El despliegue inicial se ejecuta con acompañamiento del desarrollo y smoke tests de verificación en producción.
- El panel administrativo permite operar el sitio sin intervención técnica.
- Frontend y backend se construyen y entregan por separado desde el monorepo.
- La API respeta la arquitectura en capas y no expone reglas de negocio en el frontend.
- Los contratos Zod compartidos validan request y response en frontend y backend.
- La sesión funciona con cookies first-party bajo el mismo dominio y la API valida permisos en cada endpoint.
- El contrato de rutas `/` y `/api` está documentado para la entidad.
- La entidad aprueba el contenido y firma el checklist de cumplimiento.

## 20. Riesgos y supuestos

| Riesgo | Impacto | Mitigación |
| :--- | :--- | :--- |
| Volumen y estado de documentos antiguos | Alto | Priorizar por obligación legal, uso y vigencia; plan de remediación por lotes |
| Falta de responsables de contenido | Alto | Designar editores por sección y calendario de revisión |
| Interpretación jurídica de la aplicación de la 1519 | Medio | Revisión de la oficina jurídica y checklist firmado |
| Contenido histórico sin fuente digital | Medio | Recuperar de archivos físicos y digitalizar con OCR |
| Histórico PQRSD sin exportación | Medio | Mantener sistema anterior en modo consulta y migrar lo disponible |
| Alcance creciente | Medio | Control de cambios y fases cerradas |
| Ataques o incidentes de seguridad | Alto | Controles de aplicación, rate limiting, validación y coordinación con la infraestructura |
| Incumplimiento por contenido desactualizado | Alto | Dashboard de vencimientos y alertas automáticas |
| Desalineación de contratos entre frontend y backend | Alto | `packages/contracts` como fuente única y pruebas de contrato en CI |
| Dependencia de la API para renderizar el portal | Medio | Caché ISR, revalidación por webhook y estados de error accesibles |
| Diferencias entre el entorno local y el de la entidad | Medio | Contrato de entrega, `.env.example`, healthchecks y smoke tests |
| Crecimiento del volumen de archivos | Medio | Límites de carga y compresión de imágenes; la entidad gestiona respaldo y rotación |

Supuestos:

- La entidad designa un líder funcional y responsables de contenido.
- Existe acceso al WordPress actual, a los archivos y a la base de datos del sistema PQR.
- La oficina jurídica valida la aplicación de la Resolución 1519.
- Se cuenta con logo vectorial y lineamientos de marca.
- Se usa Express 5 como framework de la API.
- Se usa un volumen persistente para archivos, sin MinIO.
- Se usa PostgreSQL y pg-boss, sin Redis en la primera versión.
- La entidad provee y opera el entorno de despliegue, dominio, TLS, backups y monitoreo; el desarrollo acompaña el despliegue inicial y la verificación en producción.

## 21. Pendientes de la entidad

- Redes sociales oficiales y línea anticorrupción o línea gratuita, si existen.
- Exportación o acceso al histórico de PQRSD.
- Inventario y propietario de documentos por sección.
- Confirmación de trámites formales registrados. Si no existen, la sección Trámites se publica informando esa situación y enlazando al SUIT.
- Logo vectorial y manual de marca.
- Repositorio Git y ramas de trabajo.
- Variables de entorno requeridas para el entorno de la entidad.
- Definición del responsable de infraestructura que recibirá los artefactos de entrega.
- Aprobación de políticas de términos, privacidad y derechos de autor.
- Definición de la dependencia responsable de cada sección de Transparencia.
- Calendario de revisión y actualización de contenidos.
- Confirmación de la versión de Express y del nombre del paquete de la API.
