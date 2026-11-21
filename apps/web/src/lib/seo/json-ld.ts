import type { PublicSettings } from '@cpgmae/contracts/content'
import type { News } from '@cpgmae/contracts/content'
import { APP_DESCRIPTION, APP_NAME } from '@/lib/app-info'
import { readStringSetting } from '@/features/layout/api'
import { absoluteUrl } from './metadata'

type BreadcrumbItem = {
  name: string
  url: string
}

export function organizationJsonLd(settings: PublicSettings) {
  const name = readStringSetting(settings, 'site.name') ?? APP_NAME
  const email = readStringSetting(settings, 'site.contact.email')
  const phone = readStringSetting(settings, 'site.contact.phone')
  const address = readStringSetting(settings, 'site.contact.address')

  return {
    '@context': 'https://schema.org',
    '@type': 'GovernmentOrganization',
    name,
    description: APP_DESCRIPTION,
    url: absoluteUrl('/'),
    ...(email === undefined ? {} : { email }),
    ...(phone === undefined ? {} : { telephone: phone }),
    ...(address === undefined
      ? {}
      : {
          address: {
            '@type': 'PostalAddress',
            streetAddress: address,
            addressCountry: 'CO',
          },
        }),
  }
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: APP_NAME,
    url: absoluteUrl('/'),
    potentialAction: {
      '@type': 'SearchAction',
      target: `${absoluteUrl('/buscar')}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  }
}

export function newsArticleJsonLd(news: News, publisherName: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: news.title,
    description: news.excerpt ?? news.bodyText.slice(0, 200),
    datePublished: news.publishedAt,
    dateModified: news.updatedAt,
    mainEntityOfPage: absoluteUrl(news.url),
    author: news.author === null ? undefined : { '@type': 'Person', name: news.author },
    publisher: { '@type': 'Organization', name: publisherName },
    ...(news.coverMediaId === null
      ? {}
      : { image: [absoluteUrl(`/api/v1/media/${news.coverMediaId}`)] }),
  }
}
