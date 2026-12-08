import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import type { RequiredDataFromCollectionSlug } from 'payload'
import React, { cache } from 'react'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { RenderHero } from '@/heros/RenderHero'
import { PageTransition } from '@/components/PageTransition'
import { generateMeta, pathFor } from '@/utilities/generateMeta'
import { JsonLd } from '@/components/JsonLd'
import { homeStructuredData } from '@/utilities/structuredData'
import { getCachedGlobal } from '@/utilities/getGlobals'
import type { Footer } from '@/payload-types'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { PageBackground } from '@/components/PageBackground'
import { data } from '@/data'
import { getDisplayMediaUrl } from '@/utilities/getMediaUrl'
import { IS_STATIC_EXPORT } from '@/utilities/buildTarget'
import { isDraftEnabled } from '@/utilities/draft'

/**
 * The export prerenders every published page; the server build prerenders
 * none. Returning [] there keeps `next build` off the database — the routes
 * render on demand instead, which is what the layout's force-dynamic says.
 */
export async function generateStaticParams() {
  if (!IS_STATIC_EXPORT) return []

  const pages = await data.find({
    collection: 'pages',
    draft: false,
    limit: 1000,
    pagination: false,
    select: { slug: true },
  })

  return (
    pages.docs?.filter((doc) => doc.slug !== 'home').map(({ slug }) => ({ slug })) ?? []
  )
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) {

  const draft = await isDraftEnabled()
  const { slug = 'home' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const url = '/' + decodedSlug
  const page: RequiredDataFromCollectionSlug<'pages'> | null = await queryPageBySlug({
    slug: decodedSlug,
  })

  if (!page) {
    return <PayloadRedirects url={url} />
  }

  const { hero, layout, background } = page
  const bgMedia = background?.image
  const bgUrl =
    typeof bgMedia === 'object' && bgMedia !== null
      ? getDisplayMediaUrl(bgMedia)
      : null

  // Organization + WebSite structured data belongs on the home page only.
  const structuredData =
    decodedSlug === 'home'
      ? homeStructuredData({
          description: page.meta?.description,
          socialLinks: ((await getCachedGlobal('footer', 1)()) as Footer | null)?.socialLinks,
        })
      : null

  return (
    // Keyed by slug: one page to another is a page leaving and a page arriving.
    <PageTransition key={decodedSlug}>
    <article className="pt-16 pb-24">
      <PageClient />
      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}
      {structuredData && <JsonLd data={structuredData} />}

      {bgUrl && <PageBackground url={bgUrl} opacity={background?.opacity ?? 10} />}

      <RenderHero hero={hero} />
      {/* The hero is a positioned layer (`relative z-0`) and its image may
          spill past its bottom edge (the circle shape scales it 150%). Unless
          the blocks are a layer above it, that overflow paints over the first
          section's text and photos. */}
      <div className="relative z-10">
        <RenderBlocks blocks={layout} />
      </div>
    </article>
    </PageTransition>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = 'home' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const page = await queryPageBySlug({
    slug: decodedSlug,
  })

  return generateMeta({ doc: page, path: pathFor('pages', decodedSlug) })
}

const queryPageBySlug = cache(async ({ slug }: { slug: string }) => {
  const draft = await isDraftEnabled()

  const result = await data.find({
    collection: 'pages',
    draft,
    limit: 1,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
