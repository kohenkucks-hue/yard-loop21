export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
const LEADS_KEY = 'yard-loop-leads.json'

async function readLeads() {
  try {
    const token = process.env.BLOB_READ_WRITE_TOKEN
    if (!token) return []
    const listRes = await fetch(`https://blob.vercel-storage.com?prefix=${LEADS_KEY}`, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store'
    })
    if (!listRes.ok) return []
    const { blobs } = await listRes.json()
    if (!blobs?.length) return []
    const res = await fetch(blobs[0].downloadUrl || blobs[0].url, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store'
    })
    if (!res.ok) return []
    return await res.json()
  } catch { return [] }
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}))
  const lead = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    status: body.status || 'New',
    notes: body.notes || '',
    ...body
  }

  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json({ ok: true, lead, note: 'Blob not connected.' })
    }
    const { put } = await import('@vercel/blob')
    const leads = await readLeads()
    const blob = new Blob([JSON.stringify([lead, ...leads])], { type: 'application/json' })
    await put(LEADS_KEY, blob, { access: 'private', addRandomSuffix: false, allowOverwrite: true })

    // Fire email notification (non-blocking — don't fail the lead save if email fails)
    try {
      const host = req.headers.get('host') || 'localhost:3000'
      const proto = host.includes('localhost') ? 'http' : 'https'
      fetch(`${proto}://${host}/api/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
      }).catch(() => {})
    } catch {}

    return NextResponse.json({ ok: true, lead })
  } catch {
    return NextResponse.json({ ok: true, lead, note: 'Lead accepted, save failed.' })
  }
}
