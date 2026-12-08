import type { Footer, Media, Post } from '@/payload-types'

import { getPublicMediaUrl } from './getMediaUrl'
import { getSiteURL } from './getURL'
import { SITE_NAME, SITE_OG_IMAGE } from './siteMetadata'

/**
 * schema.org structured data (JSON-LD) for search engines.
 *
 * The home page carries the Organization and WebSite nodes — the knowledge
 * panel, logo and site name Google shows come from there — and each post
 * carries a BlogPosting that points back at the Organization by @id rather
 * than repeating it.
 */

/**
 * Who the organisation is. The legal name, tax ID, email and street address are
 * as in the privacy policy (clause 1.1); the rest comes from the JSON-LD of the
 * previous site (alacrity.ro, src/app/json-ld.json).
 */
export const ORGANIZATION = {
  legalName: 'Asociația Alacrity Education',
  alternateName: 'Alacrity',
  /** Used when the home page has no SEO description in the CMS. */
  description:
    "We are building Romania's first open-source education lab. From AirBox to environmental innovation, Alacrity empowers students and educators through hands-on, high-impact STEAM learning.",
  taxID: '51180585',
  email: 'contact@alacrity.ro',
  telephone: '+40-736-382-448',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Calea Victoriei 142-148, Sc. D, Et. 5, Ap. 24',
    addressLocality: 'București',
    addressRegion: 'Sector 1',
    postalCode: '010095',
    addressCountry: 'RO',
  },
  /** The same spot as the pin on the contact page's map. */
  geo: { latitude: 44.445478, longitude: 26.093621 },
  openingHours: {
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    opens: '09:00',
    closes: '18:00',
  },
  knowsAbout: [
    'education',
    'digital fundraising',
    'treasure hunt events',
    'open-source laboratory',
    'STEAM education',
    'air quality monitoring',
  ],
  /** Languages the team answers in. */
  availableLanguage: ['en', 'ro', 'ru'],
  /** Grants received. `wikidata` identifies the funder, where it has an item. */
  grants: [
    { name: 'Microsoft grant', funder: 'Microsoft', wikidata: 'Q2283' },
    { name: 'Google grant', funder: 'Google', wikidata: 'Q95' },
    { name: 'ING Hubs grant', funder: 'ING Hubs' },
  ],
  /** public/logo.png */
  logo: { path: '/logo.png', width: 366, height: 334 },
  /**
   * The organisation's Wikidata item, whose official website (P856) is
   * alacrity.education. Linking both ways lets search engines tie the site to
   * the entity. It is not a social profile, so it lives here rather than in
   * the footer's links in the CMS.
   */
  wikidata: 'Q139969027',
} as const

const wikidataUrl = (item: string) => `https://www.wikidata.org/wiki/${item}`
const wikidataPage = wikidataUrl(ORGANIZATION.wikidata)
const wikidataEntity = `http://www.wikidata.org/entity/${ORGANIZATION.wikidata}`

const organizationId = () => `${getSiteURL()}/#organization`
const websiteId = () => `${getSiteURL()}/#website`

export const homeStructuredData = (args: {
  description?: string | null
  socialLinks?: Footer['socialLinks']
}) => {
  const site = getSiteURL()
  const sameAs = [
    ...new Set([
      wikidataPage,
      wikidataEntity,
      ...(args.socialLinks ?? []).map((l) => l?.url).filter((u): u is string => Boolean(u)),
    ]),
  ]

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        // NGO is schema.org's Organization subtype for non-governmental
        // organisations; Google reads any Organization subtype.
        '@type': 'NGO',
        '@id': organizationId(),
        name: SITE_NAME,
        legalName: ORGANIZATION.legalName,
        alternateName: ORGANIZATION.alternateName,
        url: `${site}/`,
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${site}/` },
        logo: {
          '@type': 'ImageObject',
          url: site + ORGANIZATION.logo.path,
          width: ORGANIZATION.logo.width,
          height: ORGANIZATION.logo.height,
        },
        image: site + SITE_OG_IMAGE,
        description: args.description || ORGANIZATION.description,
        email: ORGANIZATION.email,
        telephone: ORGANIZATION.telephone,
        address: ORGANIZATION.address,
        location: {
          '@type': 'Place',
          address: ORGANIZATION.address,
          geo: { '@type': 'GeoCoordinates', ...ORGANIZATION.geo },
          openingHoursSpecification: {
            '@type': 'OpeningHoursSpecification',
            ...ORGANIZATION.openingHours,
          },
        },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'general',
            telephone: ORGANIZATION.telephone,
            email: ORGANIZATION.email,
            availableLanguage: ORGANIZATION.availableLanguage,
          },
        ],
        areaServed: { '@type': 'Place', name: 'Worldwide' },
        knowsAbout: ORGANIZATION.knowsAbout,
        taxID: ORGANIZATION.taxID,
        identifier: {
          '@type': 'PropertyValue',
          propertyID: 'Wikidata',
          value: ORGANIZATION.wikidata,
          url: wikidataPage,
        },
        sameAs,
        funding: ORGANIZATION.grants.map((grant) => ({
          '@type': 'MonetaryGrant',
          name: grant.name,
          funder: {
            '@type': 'Organization',
            name: grant.funder,
            ...('wikidata' in grant ? { sameAs: wikidataUrl(grant.wikidata) } : {}),
          },
        })),
      },
      {
        '@type': 'WebSite',
        '@id': websiteId(),
        url: `${site}/`,
        name: SITE_NAME,
        inLanguage: 'en',
        publisher: { '@id': organizationId() },
      },
    ],
  }
}

export const postStructuredData = (post: Post, path: string) => {
  const site = getSiteURL()
  const url = site + path

  const imageDoc = [post.meta?.image, post.heroImage].find(
    (i): i is Media => typeof i === 'object' && i !== null,
  )
  // The social-card size first: it is what the export already bundles for
  // og:image, and Google wants an image at least 1200px wide.
  const image = imageDoc ? getPublicMediaUrl(imageDoc.sizes?.og?.url || imageDoc.url) : undefined

  const authors = (post.populatedAuthors ?? [])
    .map((a) => a?.name)
    .filter((n): n is string => Boolean(n))
    .map((name) => ({ '@type': 'Person', name }))

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    mainEntityOfPage: url,
    url,
    headline: post.title,
    ...(post.meta?.description ? { description: post.meta.description } : {}),
    ...(image ? { image } : {}),
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    author: authors.length ? authors : { '@id': organizationId() },
    publisher: { '@id': organizationId() },
    inLanguage: 'en',
    isPartOf: { '@id': websiteId() },
  }
}
