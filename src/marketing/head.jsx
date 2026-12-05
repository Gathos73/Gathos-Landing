import Head from 'next/head'
import { serialize } from '../content/metadata.js'

export default function MarketingHead({ meta, item }) {
  return <Head>
    <meta name="gathos-managed-head" content="next" key="head-owner" />
    <title>{meta.title}</title>
    <meta name="description" content={meta.description} key="description" />
    <meta name="robots" content={meta.robots} key="robots" />
    <link rel="canonical" href={meta.canonical} key="canonical" />
    <meta property="og:site_name" content="Gathos" />
    <meta property="og:locale" content="en_US" />
    {Object.entries({ title: meta.title, description: meta.description, image: meta.image, url: meta.canonical, type: meta.type }).map(([key, value]) => <meta key={`og:${key}`} property={`og:${key}`} content={value} />)}
    {Object.entries({ card: 'summary_large_image', title: meta.title, description: meta.description, image: meta.image }).map(([key, value]) => <meta key={`twitter:${key}`} name={`twitter:${key}`} content={value} />)}
    {meta.type === 'article' && item?.publishedAt && <meta property="article:published_time" content={item.publishedAt} />}
    {meta.type === 'article' && item?.updatedAt && <meta property="article:modified_time" content={item.updatedAt} />}
    <script id="gathos-server-jsonld" key="jsonld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialize(meta.schemas) }} />
  </Head>
}
