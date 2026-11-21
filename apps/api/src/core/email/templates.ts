export type EmailTemplateData = {
  'pqrsd.received': {
    requesterName?: string
    radicado: string
    consultCode: string
    dueAt: string
    consultUrl: string
  }
  'pqrsd.response': {
    requesterName?: string
    radicado: string
    statusUrl: string
  }
  'pqrsd.extension': {
    requesterName?: string
    radicado: string
    dueAt: string
    statusUrl: string
  }
  'pqrsd.overdue': {
    radicado: string
    type: string
    dueAt: string
    assignedTo?: string
  }
  'user.reset_password': {
    name: string
    url: string
    expiresInMinutes: number
  }
  'user.verify_email': {
    name: string
    url: string
  }
  'system.alert': {
    message: string
  }
}

export type EmailTemplateName = keyof EmailTemplateData

export type EmailTemplatePayload = {
  [K in EmailTemplateName]: { template: K; data: EmailTemplateData[K] }
}[EmailTemplateName]

export type RenderedEmail = {
  subject: string
  text: string
  html: string
}

export function renderEmail(payload: EmailTemplatePayload): RenderedEmail {
  switch (payload.template) {
    case 'pqrsd.received':
      return renderPqrsdReceived(payload.data)
    case 'pqrsd.response':
      return renderPqrsdResponse(payload.data)
    case 'pqrsd.extension':
      return renderPqrsdExtension(payload.data)
    case 'pqrsd.overdue':
      return renderPqrsdOverdue(payload.data)
    case 'user.reset_password':
      return renderResetPassword(payload.data)
    case 'user.verify_email':
      return renderVerifyEmail(payload.data)
    case 'system.alert':
      return renderSystemAlert(payload.data)
  }
}

function renderPqrsdReceived(data: EmailTemplateData['pqrsd.received']): RenderedEmail {
  const greeting = data.requesterName ? `Hola ${data.requesterName},` : 'Hola,'
  const subject = `Radicado PQRSD ${data.radicado}`
  const text = [
    greeting,
    '',
    `Tu solicitud fue radicada con el número ${data.radicado}.`,
    `Código de consulta: ${data.consultCode}`,
    `Fecha límite de respuesta: ${data.dueAt}`,
    '',
    `Puedes consultar el estado en ${data.consultUrl}`,
    '',
    'Conserva el radicado y el código de consulta para hacer seguimiento.',
    'CPGMAE',
  ].join('\n')

  return {
    subject,
    text,
    html: layout(
      subject,
      `<p>${escapeHtml(greeting)}</p>
       <p>Tu solicitud fue radicada con el número <strong>${escapeHtml(data.radicado)}</strong>.</p>
       <p><strong>Código de consulta:</strong> ${escapeHtml(data.consultCode)}</p>
       <p><strong>Fecha límite de respuesta:</strong> ${escapeHtml(data.dueAt)}</p>
       <p><a href="${escapeHtml(data.consultUrl)}">Consultar el estado de la solicitud</a></p>
       <p>Conserva el radicado y el código de consulta para hacer seguimiento.</p>`,
    ),
  }
}

function renderPqrsdResponse(data: EmailTemplateData['pqrsd.response']): RenderedEmail {
  const greeting = data.requesterName ? `Hola ${data.requesterName},` : 'Hola,'
  const subject = `Respuesta a tu PQRSD ${data.radicado}`
  const text = [
    greeting,
    '',
    `Tu solicitud ${data.radicado} tiene una respuesta disponible.`,
    `Puedes consultarla en ${data.statusUrl}`,
    '',
    'CPGMAE',
  ].join('\n')

  return {
    subject,
    text,
    html: layout(
      subject,
      `<p>${escapeHtml(greeting)}</p>
       <p>Tu solicitud <strong>${escapeHtml(data.radicado)}</strong> tiene una respuesta disponible.</p>
       <p><a href="${escapeHtml(data.statusUrl)}">Consultar la respuesta</a></p>`,
    ),
  }
}

function renderPqrsdExtension(data: EmailTemplateData['pqrsd.extension']): RenderedEmail {
  const greeting = data.requesterName ? `Hola ${data.requesterName},` : 'Hola,'
  const subject = `Prórroga de plazo PQRSD ${data.radicado}`
  const text = [
    greeting,
    '',
    `El plazo de respuesta de tu solicitud ${data.radicado} fue ampliado.`,
    `Nueva fecha límite: ${data.dueAt}`,
    `Puedes consultar el estado en ${data.statusUrl}`,
    '',
    'CPGMAE',
  ].join('\n')

  return {
    subject,
    text,
    html: layout(
      subject,
      `<p>${escapeHtml(greeting)}</p>
       <p>El plazo de respuesta de tu solicitud <strong>${escapeHtml(data.radicado)}</strong> fue ampliado.</p>
       <p><strong>Nueva fecha límite:</strong> ${escapeHtml(data.dueAt)}</p>
       <p><a href="${escapeHtml(data.statusUrl)}">Consultar el estado</a></p>`,
    ),
  }
}

function renderPqrsdOverdue(data: EmailTemplateData['pqrsd.overdue']): RenderedEmail {
  const subject = `PQRSD vencida ${data.radicado}`
  const assigned = data.assignedTo ? `Responsable: ${data.assignedTo}` : 'Sin responsable asignado.'
  const text = [
    `La PQRSD ${data.radicado} superó su plazo de respuesta.`,
    `Tipo: ${data.type}`,
    `Fecha límite: ${data.dueAt}`,
    assigned,
    '',
    'Revisa la bandeja administrativa para responder o cerrar la solicitud.',
    'CPGMAE',
  ].join('\n')

  return {
    subject,
    text,
    html: layout(
      subject,
      `<p>La PQRSD <strong>${escapeHtml(data.radicado)}</strong> superó su plazo de respuesta.</p>
       <p><strong>Tipo:</strong> ${escapeHtml(data.type)}<br />
       <strong>Fecha límite:</strong> ${escapeHtml(data.dueAt)}<br />
       ${escapeHtml(assigned)}</p>
       <p>Revisa la bandeja administrativa para responder o cerrar la solicitud.</p>`,
    ),
  }
}

function renderResetPassword(data: EmailTemplateData['user.reset_password']): RenderedEmail {
  const subject = 'Restablece tu contraseña de CPGMAE'
  const text = [
    `Hola ${data.name},`,
    '',
    'Recibimos una solicitud para restablecer tu contraseña.',
    `Abre este enlace antes de ${data.expiresInMinutes} minutos: ${data.url}`,
    '',
    'Si no solicitaste el cambio, ignora este mensaje.',
    'CPGMAE',
  ].join('\n')

  return {
    subject,
    text,
    html: layout(
      subject,
      `<p>Hola ${escapeHtml(data.name)},</p>
       <p>Recibimos una solicitud para restablecer tu contraseña.</p>
       <p><a href="${escapeHtml(data.url)}">Restablecer contraseña</a></p>
       <p>El enlace vence en ${data.expiresInMinutes} minutos. Si no solicitaste el cambio, ignora este mensaje.</p>`,
    ),
  }
}

function renderVerifyEmail(data: EmailTemplateData['user.verify_email']): RenderedEmail {
  const subject = 'Verifica tu correo de CPGMAE'
  const text = [
    `Hola ${data.name},`,
    '',
    'Confirma tu correo con este enlace:',
    data.url,
    '',
    'CPGMAE',
  ].join('\n')

  return {
    subject,
    text,
    html: layout(
      subject,
      `<p>Hola ${escapeHtml(data.name)},</p>
       <p>Confirma tu correo con el siguiente enlace.</p>
       <p><a href="${escapeHtml(data.url)}">Verificar correo</a></p>`,
    ),
  }
}

function renderSystemAlert(data: EmailTemplateData['system.alert']): RenderedEmail {
  const subject = 'Alerta del sistema CPGMAE'
  return {
    subject,
    text: `${data.message}\n\nCPGMAE`,
    html: layout(subject, `<p>${escapeHtml(data.message)}</p>`),
  }
}

function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="es">
  <head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
  <body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6; max-width: 640px; margin: 0 auto; padding: 24px;">
    ${body}
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
    <p style="font-size: 14px; color: #4b5563;">CPGMAE</p>
  </body>
</html>`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
