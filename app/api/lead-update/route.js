export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
const DEFAULT_PASSWORD = 'Kohenmichael2!'
function getPassword(){ return process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD }
const LEADS_KEY = 'yard-loop-leads.json'

async function readLeads(){
  try {
    const token = process.env.BLOB_READ_WRITE_TOKEN
    if(!token) return []
    const listRes = await fetch(`https://blob.vercel-storage.com?prefix=${LEADS_KEY}`, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store'
    })
    if(!listRes.ok) return []
    const { blobs } = await listRes.json()
    if(!blobs?.length) return []
    const res = await fetch(blobs[0].downloadUrl || blobs[0].url, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store'
    })
    if(!res.ok) return []
    return await res.json()
  } catch { return [] }
}

export async function POST(req){
  const pass = req.headers.get('x-admin-password')
  if(pass !== getPassword()) return NextResponse.json({ error:'Wrong password.' },{ status:401 })
  const { id, patch } = await req.json()
  const leads = await readLeads()
  const updated = leads.map(l => l.id===id ? {...l,...patch} : l)
  const { put } = await import('@vercel/blob')
  const blob = new Blob([JSON.stringify(updated)], { type:'application/json' })
  await put(LEADS_KEY, blob, { access:'private', addRandomSuffix:false, allowOverwrite:true })
  return NextResponse.json({ ok:true })
}
