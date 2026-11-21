import Image from 'next/image'

export function GovCoBar() {
  return (
    <div className="bg-gov-blue text-inverse">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2">
        <a
          href="https://www.gov.co"
          className="inline-flex items-center gap-2 rounded-sm focus-visible:focus-ring-inverse"
          rel="noopener noreferrer"
          target="_blank"
        >
          <Image
            src="/assets/govco/logo-govco.svg"
            alt="GOV.CO, Portal Único del Estado colombiano"
            width={120}
            height={28}
            priority
          />
        </a>
        <span className="font-body text-body font-semibold">Portal institucional</span>
      </div>
    </div>
  )
}
