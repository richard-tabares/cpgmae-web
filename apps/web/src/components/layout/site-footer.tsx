import Image from 'next/image'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react'
import type { PublicSettings } from '@cpgmae/contracts/content'
import { Icon } from '@/components/ui/icon'
import { APP_NAME } from '@/lib/app-info'
import { readStringArraySetting, readStringSetting } from '@/features/layout/api'
import type { NavItem } from '@/lib/navigation'
import { POLICY_LINKS, TRANSPARENCY_SECTION_LINKS } from '@/lib/navigation'
import { socialLinkEntries } from '@/lib/social-links'

function ContactLine({ icon, children }: { icon: typeof Mail; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 font-body text-body">
      <Icon icon={icon} decorative size="sm" className="mt-1 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export function SiteFooter({ items, settings }: { items: NavItem[]; settings: PublicSettings }) {
  const siteName = readStringSetting(settings, 'site.name') ?? APP_NAME
  const email = readStringSetting(settings, 'site.contact.email')
  const judicialEmail = readStringSetting(settings, 'site.contact.judicialEmail')
  const phone = readStringSetting(settings, 'site.contact.phone')
  const phoneSecondary = readStringSetting(settings, 'site.contact.phoneSecondary')
  const address = readStringSetting(settings, 'site.contact.address')
  const schedule = readStringSetting(settings, 'site.contact.schedule')
  const corruptionLine = readStringSetting(settings, 'site.contact.corruptionLine')
  const socialLinks = readStringArraySetting(settings, 'site.social.links')
  const socialEntries = socialLinkEntries(socialLinks)
  const footerText = readStringSetting(settings, 'site.footer.text')
  const footerLinks = items.length > 0 ? items : POLICY_LINKS

  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-2 lg:grid-cols-4">
        <section aria-labelledby="footer-entidad" className="flex flex-col gap-3">
          <h2 id="footer-entidad" className="font-heading text-h3 font-bold text-foreground">
            {siteName}
          </h2>
          <span className="inline-flex w-fit items-center justify-center rounded-md bg-neutral-0 p-1">
            <Image
              src="/assets/marca-colombia/logo-marca-pais.png"
              alt="Marca Colombia"
              width={120}
              height={60}
              className="h-auto w-28"
            />
          </span>
          {address === undefined ? null : <ContactLine icon={MapPin}>{address}</ContactLine>}
          {phone === undefined ? null : <ContactLine icon={Phone}>{phone}</ContactLine>}
          {phoneSecondary === undefined ? null : (
            <ContactLine icon={Phone}>{phoneSecondary}</ContactLine>
          )}
          {email === undefined ? null : <ContactLine icon={Mail}>{email}</ContactLine>}
          {judicialEmail === undefined ? null : (
            <ContactLine icon={Mail}>Notificaciones judiciales: {judicialEmail}</ContactLine>
          )}
          {schedule === undefined ? null : <ContactLine icon={Phone}>{schedule}</ContactLine>}
          {corruptionLine === undefined ? null : (
            <ContactLine icon={Phone}>Línea anticorrupción: {corruptionLine}</ContactLine>
          )}
        </section>

        <nav aria-label="Enlaces de interés" className="flex flex-col gap-2">
          <h2 className="font-heading text-h3 font-bold text-foreground">Enlaces</h2>
          <Link href="/mapa-del-sitio" className="font-body text-body text-link hover:underline">
            Mapa del sitio
          </Link>
          <Link href="/transparencia" className="font-body text-body text-link hover:underline">
            Transparencia
          </Link>
          <Link href="/datos-abiertos" className="font-body text-body text-link hover:underline">
            Datos abiertos
          </Link>
          <Link href="/pqrsd" className="font-body text-body text-link hover:underline">
            PQRSD
          </Link>
          <a
            href="https://www.gov.co"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-body text-body text-link hover:underline"
          >
            GOV.CO
            <Icon icon={ExternalLink} decorative size="sm" />
          </a>
        </nav>

        <nav aria-label="Políticas del sitio" className="flex flex-col gap-2">
          <h2 className="font-heading text-h3 font-bold text-foreground">Políticas</h2>
          {POLICY_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-body text-body text-link hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-h3 font-bold text-foreground">Secciones</h2>
          <ul className="flex flex-col gap-1">
            {footerLinks.slice(0, 8).map((link) => (
              <li key={`${link.href}-${link.label}`}>
                <Link href={link.href} className="font-body text-body text-link hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          {socialEntries.length === 0 ? null : (
            <ul className="flex flex-wrap gap-2" aria-label="Redes sociales oficiales">
              {socialEntries.map(({ url, label, accessibleName }) => (
                <li key={url}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={accessibleName === label ? undefined : accessibleName}
                    className="inline-flex min-h-11 items-center gap-1 font-body text-body text-link hover:underline"
                  >
                    {label}
                    <Icon icon={ExternalLink} decorative size="sm" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {footerText === undefined ? null : (
            <p className="font-body text-body text-muted">{footerText}</p>
          )}
        </div>
      </div>

      <div className="border-t border-border">
        <ul className="mx-auto flex max-w-7xl flex-wrap gap-x-4 gap-y-1 px-4 py-6">
          {TRANSPARENCY_SECTION_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="font-body text-body text-muted hover:underline">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="bg-gov-blue text-inverse">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 md:flex-row md:items-center md:justify-between">
            <a
              href="https://www.gov.co"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 focus-visible:focus-ring-inverse"
            >
              <Image
                src="/assets/govco/logo-govco-horizontal.png"
                alt="GOV.CO, Portal Único del Estado colombiano"
                width={180}
                height={55}
                className="h-8 w-auto"
              />
            </a>
            <p className="font-body text-body text-inverse">
              © {new Date().getFullYear()} {siteName}. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
