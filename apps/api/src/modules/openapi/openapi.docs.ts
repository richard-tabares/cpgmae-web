export function createDocsContentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "worker-src 'none'",
  ].join('; ')
}

export function renderDocsHtml(nonce: string): string {
  return `<!doctype html>
<html lang="es" class="dark">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>CPGMAE API — Documentación</title>
    <style nonce="${nonce}">
      :root {
        color-scheme: dark;
        --docs-bg: #0b1220;
        --docs-surface: #111827;
        --docs-border: #263244;
        --docs-text: #e5e7eb;
        --docs-muted: #cbd5e1;
        --docs-accent: #5ee0a0;
        --docs-accent-strong: #34d399;
      }
      * { box-sizing: border-box; }
      html { background: var(--docs-bg); }
      body {
        margin: 0;
        background: var(--docs-bg);
        color: var(--docs-text);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      a { color: var(--docs-accent); }
      a:hover { color: var(--docs-accent-strong); }
      [hidden] { display: none !important; }
      .skip-link {
        position: absolute;
        left: 1rem;
        top: -4rem;
        z-index: 1000;
        padding: 0.75rem 1rem;
        border-radius: 0.5rem;
        background: var(--docs-accent);
        color: var(--docs-bg);
        font-weight: 700;
      }
      .skip-link:focus { top: 1rem; }
      .docs-header {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        align-items: center;
        justify-content: space-between;
        padding: 1rem clamp(1rem, 4vw, 2rem);
        border-bottom: 1px solid var(--docs-border);
        background: var(--docs-bg);
      }
      .docs-brand {
        display: grid;
        gap: 0.15rem;
        min-width: 0;
      }
      .docs-brand strong {
        font-size: 1rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .docs-brand span {
        color: var(--docs-muted);
        font-size: 0.875rem;
      }
      .docs-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        align-items: center;
      }
      .docs-actions a {
        display: inline-flex;
        align-items: center;
        min-height: 2.5rem;
        padding: 0.5rem 0.9rem;
        border: 1px solid var(--docs-border);
        border-radius: 0.5rem;
        color: var(--docs-text);
        font-size: 0.875rem;
        font-weight: 600;
        text-decoration: none;
      }
      .docs-actions a:hover,
      .docs-actions a:focus-visible {
        border-color: var(--docs-accent);
        color: var(--docs-accent);
      }
      .docs-actions .docs-download {
        border-color: var(--docs-accent);
        background: var(--docs-accent);
        color: #04150d;
      }
      .docs-actions .docs-download:hover,
      .docs-actions .docs-download:focus-visible {
        background: var(--docs-accent-strong);
        color: #04150d;
      }
      #docs-status {
        margin: 0;
        padding: clamp(2rem, 8vh, 5rem) 1rem;
      }
      .docs-status-card {
        width: min(42rem, 100%);
        margin: 0 auto;
        padding: 1.5rem;
        border: 1px solid var(--docs-border);
        border-radius: 0.75rem;
        background: var(--docs-surface);
      }
      .docs-status-card h1 {
        margin: 0 0 0.75rem;
        font-size: clamp(1.5rem, 4vw, 2rem);
        line-height: 1.2;
      }
      .docs-status-card p {
        margin: 0;
        color: var(--docs-muted);
        line-height: 1.6;
      }
      .docs-status-card .docs-detail { margin-top: 0.75rem; font-size: 0.875rem; }
      #redoc-container { min-height: 60vh; }
      :root:has(.redoc.dark) {
        --bg-color: #0b1220;
        --bg-color-hover: #172033;
        --bg-color-tonal: #111827;
        --bg-color-raised: #111827;
        --layer-color: #111827;
        --layer-color-hover: #172033;
        --border-color-primary: #263244;
        --border-color-secondary: #1f2937;
        --text-color-primary: #e5e7eb;
        --text-color-secondary: #cbd5e1;
        --text-color-description: #cbd5e1;
        --color-primary-base: #5ee0a0;
        --color-primary-hover: #34d399;
        --sidebar-bg-color: #0b1220;
        --sidebar-text-color: #cbd5e1;
        --sidebar-active-text-color: #5ee0a0;
        --code-block-bg-color: #111827;
        --heading-text-color: #f3f4f6;
      }
      @media (max-width: 480px) {
        .docs-header { align-items: flex-start; }
        .docs-actions { width: 100%; }
        .docs-actions a { flex: 1 1 auto; justify-content: center; }
      }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { scroll-behavior: auto !important; transition: none !important; }
      }
    </style>
  </head>
  <body>
    <a class="skip-link" href="#redoc-container">Saltar a la documentación</a>
    <header class="docs-header">
      <div class="docs-brand">
        <strong>CPGMAE API</strong>
        <span>Documentación del contrato OpenAPI</span>
      </div>
      <nav class="docs-actions" aria-label="Acciones del documento">
        <a href="/api/openapi.json">Ver JSON</a>
        <a class="docs-download" href="/api/openapi.json" download="openapi.json">Descargar OpenAPI</a>
      </nav>
    </header>
    <main id="contenido">
      <section id="docs-status" aria-live="polite" aria-busy="true">
        <div class="docs-status-card">
          <h1>Documentación de la API CPGMAE</h1>
          <p id="docs-status-message">Cargando documentación…</p>
          <p id="docs-status-detail" class="docs-detail" hidden></p>
          <p id="docs-error-link" class="docs-detail" hidden>
            Consulta el documento directamente en <a href="/api/openapi.json">/api/openapi.json</a>.
          </p>
        </div>
      </section>
      <div id="redoc-container" hidden></div>
    </main>
    <script nonce="${nonce}" defer src="/api/docs/assets/redoc-init.js"></script>
  </body>
</html>`
}

export const DOCS_INIT_SCRIPT = String.raw`
(() => {
  const SPEC_URL = '/api/openapi.json'
  const status = document.getElementById('docs-status')
  const message = document.getElementById('docs-status-message')
  const detail = document.getElementById('docs-status-detail')
  const errorLink = document.getElementById('docs-error-link')
  const container = document.getElementById('redoc-container')

  const setText = (element, value) => {
    if (element) element.textContent = value
  }

  const showError = (reason) => {
    if (!status || !container) return
    status.hidden = false
    status.setAttribute('aria-busy', 'false')
    container.hidden = true
    setText(message, 'No se pudo cargar la documentación.')
    setText(detail, reason)
    if (detail) detail.hidden = false
    if (errorLink) errorLink.hidden = false
  }

  const showEmpty = () => {
    if (!status || !container) return
    status.hidden = false
    status.setAttribute('aria-busy', 'false')
    container.hidden = true
    setText(message, 'El documento no contiene operaciones.')
    if (detail) detail.hidden = true
    if (errorLink) errorLink.hidden = true
  }

  const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

  const init = async () => {
    try {
      const response = await fetch(SPEC_URL, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
      if (!response.ok) {
        showError('El servidor respondió con estado ' + response.status + '.')
        return
      }

      const spec = await response.json()
      if (!isRecord(spec) || typeof spec.openapi !== 'string' || !isRecord(spec.paths)) {
        showError('El documento no tiene una estructura OpenAPI válida.')
        return
      }
      if (Object.keys(spec.paths).length === 0) {
        showEmpty()
        return
      }

      const { init: renderRedoc } = await import('./redoc.standalone.js')
      renderRedoc(
        spec,
        {
          disableTelemetry: true,
          hideDownloadButtons: true,
          hideLogo: true,
          expandResponses: '200,201',
          jsonSamplesExpandLevel: 2,
        },
        container,
      )

      status.hidden = true
      container.hidden = false
    } catch (error) {
      const reason =
        error instanceof Error && error.message.length > 0
          ? error.message
          : 'No fue posible inicializar el visor.'
      showError(reason)
    }
  }

  init()
})()
`
