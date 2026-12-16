import Image from 'next/image'

export function GovCoBar() {
  return (
    <div className="bg-gov-blue text-inverse">
      <div className="mx-auto flex h-8 max-w-7xl items-center gap-4 px-4">
        <a
          href="https://www.gov.co"
          className="inline-flex items-center gap-2 rounded-sm focus-visible:focus-ring-inverse"
          rel="noopener noreferrer"
          target="_blank"
        >
          <Image
            src="/assets/govco/logo-govco-horizontal.png"
            alt="GOV.CO, Portal Único del Estado colombiano"
            width={180}
            height={55}
            className="h-5 w-auto"
            priority
          />
        </a>
      </div>
    </div>
  )
}
