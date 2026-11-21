import { describe, expect, it } from 'vitest'
import { richTextToPlainText, sanitizeRichText } from './sanitize.js'

describe('saneamiento de contenido', () => {
  it('elimina scripts, estilos, iframes, formularios y eventos', () => {
    const html = sanitizeRichText(
      '<p onclick="alert(1)">Hola</p><script>alert(1)</script><style>x{}</style><iframe src="https://example.test"></iframe><form><input></form><object></object><embed>',
    )
    expect(html).toBe('<p>Hola</p>')
  })

  it('elimina URLs javascript, data y protocol-relative', () => {
    const html = sanitizeRichText(
      '<a href="javascript:alert(1)">x</a><a href="data:text/html,hi">d</a><img src="//example.test/foto.png"><img src="data:image/png;base64,abc">',
    )
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('data:')
    expect(html).not.toContain('//example.test')
  })

  it('conserva etiquetas, tablas, código y atributos permitidos', () => {
    const html = sanitizeRichText(
      '<figure><img src="https://example.test/foto.png" alt="Foto" loading="lazy"><figcaption>Pie</figcaption></figure><table><caption>T</caption><thead><tr><th scope="col">H</th></tr></thead><tbody><tr><td colspan="2">D</td></tr></tbody></table><pre><code>x</code></pre><hr>',
    )
    expect(html).toContain('<figure>')
    expect(html).toContain('alt="Foto"')
    expect(html).toContain('loading="lazy"')
    expect(html).toContain('scope="col"')
    expect(html).toContain('colspan="2"')
    expect(html).toContain('<caption>T</caption>')
    expect(html).toContain('<pre><code>x</code></pre>')
    expect(html).toContain('<hr />')
  })

  it('agrega rel noopener noreferrer a enlaces', () => {
    const html = sanitizeRichText(
      '<a href="https://example.test" target="_blank">Enlace</a><a href="mailto:info@example.test">Correo</a>',
    )
    expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(2)
    expect(html).toContain('mailto:info@example.test')
  })

  it('es idempotente para HTML limpio', () => {
    const clean = '<p>Hola <strong>mundo</strong></p>'
    expect(sanitizeRichText(sanitizeRichText(clean))).toBe(clean)
  })

  it('convierte HTML a texto y decodifica entidades', () => {
    expect(richTextToPlainText('<p>Hola&nbsp;&amp; bienvenidos</p><p>Línea</p>')).toBe(
      'Hola & bienvenidos Línea',
    )
  })
})
