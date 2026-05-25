import { unstable_noStore as noStore } from 'next/cache'
import { defaultContent } from '../defaultContent'

export async function getContent() {
  noStore()
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) return defaultContent
    
    // Use the content API route as proxy - always dynamic, never cached
    // This avoids @vercel/blob's internal fetch caching issues in Next.js 14
    // Force no-store using direct fetch - bypasses SDK caching
    const listRes = await fetch(
      `https://blob.vercel-storage.com?prefix=yard-loop-cms.json`,
      {
        headers: { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` },
        cache: 'no-store',
      }
    )
    
    if (!listRes.ok) return defaultContent
    const listData = await listRes.json()
    const blobs = listData.blobs || []
    if (!blobs.length) return defaultContent
    
    // Fetch the actual content with no-store
    const contentRes = await fetch(blobs[0].downloadUrl || blobs[0].url, {
      headers: { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` },
      cache: 'no-store',
    })
    
    if (!contentRes.ok) return defaultContent
    const saved = await contentRes.json()
    return { ...defaultContent, ...saved }
  } catch {
    return defaultContent
  }
}

export function isVisible(c, key) {
  const pages = c?.pages || {}
  return pages[key]?.state !== 'hidden' && pages[key]?.enabled !== false
}

export function publicPages(c) {
  const labels = { services:'Services', howItWorks:'How It Works', pricing:'Pricing', estimate:'Estimator', gallery:'Gallery', legal:'Legal', packages:'Packages', referrals:'Referrals', customer:'Customer Portal', contractor:'Contractor Portal' }
  const hrefs = { services:'/services', howItWorks:'/how-it-works', pricing:'/pricing', estimate:'/estimate', gallery:'/gallery', legal:'/legal', packages:'/packages', referrals:'/referrals', customer:'/customer', contractor:'/contractor' }
  return Object.keys(labels).filter(k => isVisible(c,k) && (c.pages?.[k]?.showInNav !== false)).map(k => ({ key:k, label: labels[k], href: hrefs[k] }))
}

export function styleVars(c) {
  const b = c.brand || defaultContent.brand
  return { '--navy':b.primary, '--green':b.green, '--lime':b.lime, '--gold':b.gold, '--cream':b.cream, '--ink':b.ink, '--fontHeading': b.headingFont || 'Outfit', '--fontBody': b.bodyFont || 'DM Sans' }
}
