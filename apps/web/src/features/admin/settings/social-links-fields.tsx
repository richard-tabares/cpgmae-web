import { TextField } from '@/components/ui'
import { SOCIAL_NETWORKS, type SocialLinksValue, type SocialNetworkId } from '@/lib/social-links'

export type SocialLinkErrors = Partial<Record<SocialNetworkId, string>>

export function SocialLinksFields({
  value,
  errors,
  onChange,
}: {
  value: SocialLinksValue
  errors: SocialLinkErrors
  onChange: (network: SocialNetworkId, url: string) => void
}) {
  return (
    <>
      {SOCIAL_NETWORKS.map(({ id, label }) => (
        <TextField
          key={id}
          name={`site.social.links.${id}`}
          label={label}
          type="url"
          placeholder="https://"
          value={value[id]}
          error={errors[id]}
          onChange={(event) => onChange(id, event.target.value)}
        />
      ))}
    </>
  )
}
